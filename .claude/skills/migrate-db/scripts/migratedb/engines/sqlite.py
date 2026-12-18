import datetime as dt
import decimal
import os
import re
import sqlite3

from .. import values as V
from ..conn import check_local_path
from ..values import ct
from .base import Engine

ACT = {"NO ACTION": "NO ACTION", "RESTRICT": "RESTRICT", "CASCADE": "CASCADE", "SET NULL": "SET NULL", "SET DEFAULT": "SET DEFAULT"}


class SQLite(Engine):
    name = "sqlite"
    sqlglot_dialect = "sqlite"
    ident_case = "preserve"
    max_ident = 128
    paramstyle = "qmark"
    supports_sequences = False
    supports_alter_constraints = False

    def connect(self):
        path = check_local_path(self.info.path)
        if self.info.role == "source" and not os.path.exists(path):
            from ..util import Fatal
            raise Fatal(f"SQLite file not found: {path}")
        self.path = path
        if self.info.role == "source":
            self.conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        else:
            os.makedirs(os.path.dirname(os.path.abspath(path)) or ".", exist_ok=True)
            self.conn = sqlite3.connect(path)
        self.schema = ""
        self.version = sqlite3.sqlite_version
        self.major = int(self.version.split(".")[0])

    def qt(self, table, schema=None):
        return self.q(table)

    def server_info(self):
        return {"version": self.version, "file": self.info.path, "case_insensitive": False}

    def list_tables(self):
        return [r[0] for r in self.query("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY 1")]

    def can_create(self):
        try:
            self.run('CREATE TABLE "migratedb_probe" (id INTEGER)')
            self.run('DROP TABLE "migratedb_probe"')
            return True, None
        except Exception as e:
            return False, str(e)

    # ------------------------------------------------------------ introspection
    def _canonical(self, decl):
        d = (decl or "").strip().upper()
        m = re.match(r"^([A-Z0-9_ ]+?)\s*(?:\(\s*(\d+)\s*(?:,\s*(\d+)\s*)?\))?$", d)
        base = m.group(1).strip() if m else d
        a1 = int(m.group(2)) if m and m.group(2) else None
        a2 = int(m.group(3)) if m and m.group(3) else None
        if base in ("BOOLEAN", "BOOL"):
            return ct("bool")
        if base in ("TINYINT", "SMALLINT", "INT2"):
            return ct("int16")
        if base in ("MEDIUMINT",):
            return ct("int32")
        if base in ("INT", "INTEGER", "BIGINT", "INT8", "UNSIGNED BIG INT") or "INT" in base:
            return ct("int64")
        if base in ("UUID", "GUID", "UNIQUEIDENTIFIER"):
            return ct("uuid")
        if base in ("JSON", "JSONB"):
            return ct("json")
        if any(x in base for x in ("CHAR", "CLOB", "TEXT")):
            if a1 and "CLOB" not in base and "TEXT" not in base:
                return ct("string", length=a1, fixed=base in ("CHAR", "CHARACTER", "NCHAR"), unicode=True)
            return ct("text")
        if base == "" or "BLOB" in base:
            return ct("blob") if base else ct("other", native="(none)")
        if any(x in base for x in ("REAL", "FLOA", "DOUB")):
            return ct("float64")
        if base in ("DECIMAL", "NUMERIC", "NUMBER", "MONEY"):
            if a1:
                return ct("decimal", precision=a1, scale=a2 or 0)
            return ct("decimal", precision=None)
        if base == "DATE":
            return ct("date")
        if base in ("DATETIME", "TIMESTAMP"):
            return ct("timestamp", precision=6)
        if base in ("TIMESTAMPTZ", "TIMESTAMP WITH TIME ZONE"):
            return ct("timestamptz", precision=6)
        if base == "TIME":
            return ct("time", precision=6)
        return ct("decimal", precision=None)  # NUMERIC affinity

    def introspect(self):
        model = {"tables": [], "views": [], "routines": [], "triggers": [], "sequences": []}
        for tname, sql in self.query("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY 1"):
            t = {"name": tname, "comment": None, "columns": [], "primary_key": None, "unique": [], "checks": [], "indexes": [],
                 "foreign_keys": [], "notes": []}
            info = self.query(f"PRAGMA table_xinfo({self.q(tname)})")
            pk_cols = sorted([r for r in info if r[5]], key=lambda r: r[5])
            autoinc = bool(re.search(r"\bAUTOINCREMENT\b", sql or "", re.I))
            for cid, name, decl, notnull, dflt, pk, hidden in info:
                c = self._canonical(decl)
                col = {"name": name, "native_type": decl or "", "type": c, "nullable": not notnull and not pk}
                if c["kind"] == "other":
                    col["note"] = "no declared type: values are copied as text; check typeof() distribution"
                if hidden in (2, 3):
                    col["computed"] = "(generated column)"
                if dflt is not None:
                    col["default"] = V.parse_default(dflt, "sqlite", c["kind"])
                if len(pk_cols) == 1 and pk and (decl or "").strip().upper() == "INTEGER":
                    col["identity"] = {"start": 1, "increment": 1}
                    col["nullable"] = False
                    if not autoinc:
                        col["note"] = "INTEGER PRIMARY KEY (rowid alias) -> identity"
                t["columns"].append(col)
            if pk_cols:
                t["primary_key"] = {"name": f"pk_{tname}", "columns": [r[1] for r in pk_cols]}
            fks = {}
            for fid, seq, rtable, frm, to, upd, dele, match in self.query(f"PRAGMA foreign_key_list({self.q(tname)})"):
                d = fks.setdefault(fid, {"name": f"fk_{tname}_{fid}", "columns": [], "ref_schema": None, "ref_table": rtable, "ref_columns": [],
                                         "on_delete": ACT.get(dele, "NO ACTION"), "on_update": ACT.get(upd, "NO ACTION")})
                d["columns"].append(frm)
                d["ref_columns"].append(to)
            for d in fks.values():
                if any(c is None for c in d["ref_columns"]):
                    rpk = [r[1] for r in sorted(self.query(f"PRAGMA table_info({self.q(d['ref_table'])})"), key=lambda r: r[5]) if r[5]]
                    d["ref_columns"] = rpk
                t["foreign_keys"].append(d)
            for seq, iname, uniq, origin, partial in self.query(f"PRAGMA index_list({self.q(tname)})"):
                if origin == "pk":
                    continue
                cols = [(r[2], bool(r[3])) for r in self.query(f"PRAGMA index_xinfo({self.q(iname)})") if r[5]]
                if partial or any(c is None for c, _ in cols):
                    t["notes"].append(f"index {iname} skipped (partial/expression index)")
                    continue
                if origin == "u":
                    t["unique"].append({"name": f"uq_{tname}_{seq}", "columns": [c for c, _ in cols]})
                else:
                    t["indexes"].append({"name": iname, "unique": bool(uniq), "columns": [{"name": c, "desc": d} for c, d in cols]})
            t["checks"] = self._checks(sql, tname, t["notes"])
            model["tables"].append(t)
        for name, sql in self.query("SELECT name, sql FROM sqlite_master WHERE type='view' ORDER BY 1"):
            body = re.sub(r"^\s*CREATE\s+(TEMP\w*\s+)?VIEW\s+(IF\s+NOT\s+EXISTS\s+)?(\"[^\"]+\"|\S+)(\s*\([^)]*\))?\s+AS\s+", "", sql or "", count=1, flags=re.I | re.S)
            model["views"].append({"name": name, "sql": body.strip().rstrip(";")})
        for name, tname, sql in self.query("SELECT name, tbl_name, sql FROM sqlite_master WHERE type='trigger' ORDER BY 1"):
            model["triggers"].append({"name": name, "table": tname, "source": sql})
        return model

    def _checks(self, sql, tname, notes):
        if not sql or "CHECK" not in sql.upper():
            return []
        try:
            import sqlglot
            from sqlglot import exp
            tree = sqlglot.parse_one(sql, read="sqlite")
            out = []
            for i, node in enumerate(tree.find_all(exp.CheckColumnConstraint)):
                out.append({"name": f"ck_{tname}_{i + 1}", "expression": node.this.sql(dialect="sqlite")})
            return out
        except Exception as e:
            notes.append(f"CHECK constraints could not be parsed ({e}); add them by hand")
            return []

    # ------------------------------------------------------------ types (target)
    def render_type(self, c):
        k = c["kind"]
        if k == "bool":
            return "BOOLEAN", c, None
        if k in ("int16", "int32", "int64"):
            if c.get("unsigned") and k == "int64":
                return "NUMERIC(20,0)", ct("decimal", precision=20, scale=0), "unsigned bigint stored as NUMERIC (may lose precision above 2^63)"
            return "INTEGER", ct({"int16": "int32", "int32": "int64"}.get(k, "int64")) if c.get("unsigned") else c, None
        if k == "decimal":
            p, s = c.get("precision"), c.get("scale") or 0
            note = "SQLite stores decimals as REAL (15 significant digits) unless written as TEXT; values are stored as TEXT here to keep precision"
            return (f"NUMERIC({p},{s})" if p else "NUMERIC"), c, note if (p or 99) > 15 else None
        if k == "float32":
            return "REAL", c, None
        if k == "float64":
            return "REAL", c, None
        if k == "string":
            n = c.get("length")
            if n is None:
                return "TEXT", ct("text"), None
            return (f"CHAR({n})" if c.get("fixed") else f"VARCHAR({n})"), c, None
        if k == "text":
            return "TEXT", c, None
        if k in ("binary", "blob"):
            return "BLOB", c, None
        if k == "date":
            return "DATE", c, None
        if k == "time":
            return "TIME", c, None
        if k == "timestamp":
            return "TIMESTAMP", c, None
        if k == "timestamptz":
            return "TIMESTAMPTZ", c, "stored as ISO-8601 text in UTC (+00:00)"
        if k == "interval":
            return "TEXT", ct("string", length=64), None
        if k == "uuid":
            return "UUID", c, "uuid stored as text"
        if k == "json":
            return "JSON", c, None
        if k == "xml":
            return "TEXT", c, None
        if k == "enum":
            return "TEXT", c, "enum -> TEXT + CHECK constraint"
        return "TEXT", ct("text"), None

    def bool_literal(self, v):
        return "1" if v else "0"

    def wrap_default(self, s, c):
        if "(" in s and not s.startswith("("):
            return f"({s})"
        return s

    def uuid_sql(self):
        return None

    def column_def(self, col, tm):
        if tm.get("_pk_inline") and col["target"] == tm.get("_identity_col"):
            return f"{self.q(col['target'])} INTEGER PRIMARY KEY"
        return super().column_def(col, tm)

    def identity_clause(self, col):
        return ""

    def extra_table_lines(self, tm):
        lines = []
        for u in tm.get("unique", []):
            lines.append(f"CONSTRAINT {self.q(u['name'])} UNIQUE ({self.cols(u['columns'])})")
        for ck in tm.get("checks", []):
            if ck.get("status") != "skip" and ck.get("expression"):
                lines.append(f"CONSTRAINT {self.q(ck['name'])} CHECK ({ck['expression']})")
        for fk in tm.get("foreign_keys", []):
            lines.append(f"CONSTRAINT {self.q(fk['name'])} FOREIGN KEY ({self.cols(fk['columns'])}) REFERENCES {self.q(fk['ref_table'])} "
                         f"({self.cols(fk['ref_columns'])}){self.fk_actions(fk)}")
        return lines

    def add_unique(self, tm, u):
        return []

    def add_check(self, tm, ck):
        return []

    def add_fk(self, tm, fk):
        return []

    def comment_table(self, tm, text):
        return []

    def comment_column(self, tm, col, text):
        return []

    def reset_identity(self, tm, col, next_value):
        return []

    def write_fix(self, c):
        k = c["kind"]
        if k == "bool":
            return lambda v: 1 if v else 0
        if k == "decimal":
            return lambda v: str(v) if v != v.to_integral_value() or abs(v) > 2 ** 62 else int(v)
        if k == "date":
            return lambda v: v.isoformat()
        if k == "time":
            return lambda v: v.isoformat()
        if k == "timestamp":
            return lambda v: v.isoformat(sep=" ")
        if k == "timestamptz":
            return lambda v: v.astimezone(dt.timezone.utc).isoformat(sep=" ")
        return None

    def read_fix(self, c):
        k = c["kind"]
        if k == "decimal":
            return lambda v: decimal.Decimal(str(v)) if isinstance(v, (float, str)) else v
        return None

    def truncate(self, table):
        self.run(f"DELETE FROM {self.qt(table)}")

    def begin_load(self, tm):
        self.execute("PRAGMA foreign_keys=OFF")

    def probe_integer(self, table, col, schema=None):
        qc = self.q(col)
        r = self.query_one(f"SELECT SUM(CASE WHEN CAST({qc} AS INTEGER) <> {qc} THEN 1 ELSE 0 END), MAX(ABS({qc})) FROM {self.qt(table)}")
        return int(r[0] or 0), (decimal.Decimal(str(r[1])) if r[1] is not None else None)

    def probe_typeof(self, table, col):
        return {t: n for t, n in self.query(f"SELECT typeof({self.q(col)}), COUNT(*) FROM {self.qt(table)} GROUP BY 1")}
