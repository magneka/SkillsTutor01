import datetime as dt
import re

from .. import values as V
from ..values import ct
from .base import Engine, need

DEL = {"A": "NO ACTION", "R": "RESTRICT", "C": "CASCADE", "N": "SET NULL"}


class DB2(Engine):
    name = "db2"
    sqlglot_dialect = ""  # sqlglot has no Db2 dialect: generic ANSI is used and results are marked for review
    ident_case = "upper"
    max_ident = 128
    key_string_max = 255
    paramstyle = "qmark"
    unique_allows_multiple_nulls = False

    def connect(self):
        need("ibm_db", "ibm_db")
        import ibm_db_dbi
        i = self.info
        extra = "".join(f"{k}={v};" for k, v in i.params.items() if k != "password_env")
        dsn = f"DATABASE={i.database};HOSTNAME={i.host};PORT={i.port};PROTOCOL=TCPIP;UID={i.user};PWD={i.password};CONNECTTIMEOUT=15;{extra}"
        self.conn = ibm_db_dbi.connect(dsn, "", "")
        self.conn.set_autocommit(False)
        self.schema = self.schema or i.user.upper()
        try:
            self.version = self.conn.server_info()[1]
        except Exception:
            self.version = "?"
        m = re.match(r"(\d+)", str(self.version))
        self.major = int(m.group(1)) if m else 11

    def server_info(self):
        r = self.query_one("SELECT VALUE FROM SYSIBMADM.DBCFG WHERE NAME='codeset'")
        return {"version": self.version, "codeset": r[0] if r else "?", "case_insensitive": False}

    def list_tables(self):
        return [r[0] for r in self.query("SELECT TABNAME FROM SYSCAT.TABLES WHERE TABSCHEMA=? AND TYPE='T' ORDER BY 1", (self.schema,))]

    def ensure_schema_sql(self):
        return []  # Db2 creates the schema implicitly on first CREATE TABLE (needs IMPLICIT_SCHEMA authority)

    def can_create(self):
        t = self.qt("MIGRATEDB_PROBE")
        try:
            self.run(f"CREATE TABLE {t} (ID INTEGER)")
            self.run(f"DROP TABLE {t}")
            return True, None
        except Exception as e:
            self.rollback()
            return False, str(e).strip().splitlines()[0][:300]

    # ------------------------------------------------------------ introspection
    def _canonical(self, tname, length, scale, codepage):
        t = tname.upper().strip()
        if t == "SMALLINT":
            return ct("int16"), None, None
        if t == "INTEGER":
            return ct("int32"), None, None
        if t == "BIGINT":
            return ct("int64"), None, None
        if t in ("DECIMAL", "NUMERIC"):
            return ct("decimal", precision=length, scale=scale), None, None
        if t == "DECFLOAT":
            return ct("decimal", precision=None), None, "DECFLOAT -> unbounded decimal"
        if t == "REAL":
            return ct("float32"), None, None
        if t in ("DOUBLE", "FLOAT"):
            return ct("float64"), None, None
        if t in ("CHARACTER", "CHAR", "GRAPHIC"):
            if codepage == 0:
                return ct("binary", length=length, fixed=True), None, None
            return ct("string", length=length, fixed=True, unicode=True), None, None
        if t in ("VARCHAR", "VARGRAPHIC", "LONG VARCHAR"):
            if codepage == 0:
                return ct("binary", length=length), None, None
            return ct("string", length=length, unicode=True), None, None
        if t in ("CLOB", "DBCLOB"):
            return ct("text"), None, None
        if t == "BLOB":
            return ct("blob"), None, None
        if t == "BINARY":
            return ct("binary", length=length, fixed=True), None, None
        if t == "VARBINARY":
            return ct("binary", length=length), None, None
        if t == "DATE":
            return ct("date"), None, None
        if t == "TIME":
            return ct("time", precision=0), None, None
        if t == "TIMESTAMP":
            return ct("timestamp", precision=min(scale, 6)), None, ("timestamp(>6): digits beyond microseconds dropped" if scale > 6 else None)
        if t == "BOOLEAN":
            return ct("bool"), None, None
        if t == "XML":
            return ct("xml"), "XMLSERIALIZE({c} AS CLOB(2G))", None
        return ct("other", native=t), "CAST({c} AS VARCHAR(4000))", f"type {t} copied as text"

    def introspect(self):
        s = (self.schema,)
        model = {"tables": [], "views": [], "routines": [], "triggers": [], "sequences": []}
        tables = {}
        for name, comment in self.query("SELECT TABNAME, REMARKS FROM SYSCAT.TABLES WHERE TABSCHEMA=? AND TYPE='T' ORDER BY 1", s):
            tables[name] = {"name": name, "comment": comment, "columns": [], "primary_key": None, "unique": [], "checks": [],
                            "indexes": [], "foreign_keys": [], "notes": []}
        idattr = {(t, c): {"start": int(st), "increment": int(inc)} for t, c, st, inc in self.query(
            "SELECT TABNAME, COLNAME, START, INCREMENT FROM SYSCAT.COLIDENTATTRIBUTES WHERE TABSCHEMA=?", s)}
        for row in self.query("""SELECT TABNAME, COLNAME, TYPENAME, LENGTH, SCALE, NULLS, DEFAULT, IDENTITY, GENERATED, TEXT, REMARKS, CODEPAGE
                FROM SYSCAT.COLUMNS WHERE TABSCHEMA=? ORDER BY TABNAME, COLNO""", s):
            tname, cname, typ, length, scale, nulls, dflt, ident, gen, text, comment, codepage = row
            if tname not in tables:
                continue
            c, read_expr, note = self._canonical(typ, int(length), int(scale), int(codepage or 0))
            native = typ.strip() + (f"({length},{scale})" if typ.strip() in ("DECIMAL", "NUMERIC") else f"({length})" if typ.strip() in ("CHARACTER", "VARCHAR", "GRAPHIC", "VARGRAPHIC", "BINARY", "VARBINARY") else "")
            col = {"name": cname, "native_type": native, "type": c, "nullable": nulls == "Y", "comment": comment}
            if read_expr:
                col["read_expr"] = read_expr
            if note:
                col["note"] = note
            if ident == "Y":
                col["identity"] = idattr.get((tname, cname), {"start": 1, "increment": 1})
            elif gen in ("A", "D") and text:
                col["computed"] = re.sub(r"^\s*AS\s*", "", text.strip(), flags=re.I)
            elif dflt is not None:
                col["default"] = V.parse_default(dflt, "db2", c["kind"])
            tables[tname]["columns"].append(col)
        keys = {}
        for tname, cname, ctype, col in self.query("""SELECT tc.TABNAME, tc.CONSTNAME, tc.TYPE, k.COLNAME FROM SYSCAT.TABCONST tc
                JOIN SYSCAT.KEYCOLUSE k ON k.TABSCHEMA=tc.TABSCHEMA AND k.TABNAME=tc.TABNAME AND k.CONSTNAME=tc.CONSTNAME
                WHERE tc.TABSCHEMA=? AND tc.TYPE IN ('P','U','F') ORDER BY tc.TABNAME, tc.CONSTNAME, k.COLSEQ""", s):
            keys.setdefault((tname, cname, ctype), []).append(col)
        for (tname, cname, ctype), cols in keys.items():
            if tname in tables and ctype == "P":
                tables[tname]["primary_key"] = {"name": cname, "columns": cols}
            elif tname in tables and ctype == "U":
                tables[tname]["unique"].append({"name": cname, "columns": cols})
        refkeys = {}
        for rs, rt, rk in {(r[0], r[1], r[2]) for r in self.query("SELECT REFTABSCHEMA, REFTABNAME, REFKEYNAME FROM SYSCAT.REFERENCES WHERE TABSCHEMA=?", s)}:
            refkeys[(rs, rt, rk)] = [r[0] for r in self.query(
                "SELECT COLNAME FROM SYSCAT.KEYCOLUSE WHERE TABSCHEMA=? AND TABNAME=? AND CONSTNAME=? ORDER BY COLSEQ", (rs, rt, rk))]
        for tname, cname, rschema, rtable, rkey, delrule, updrule in self.query(
                "SELECT TABNAME, CONSTNAME, REFTABSCHEMA, REFTABNAME, REFKEYNAME, DELETERULE, UPDATERULE FROM SYSCAT.REFERENCES WHERE TABSCHEMA=? ORDER BY 1,2", s):
            if tname not in tables:
                continue
            tables[tname]["foreign_keys"].append({"name": cname, "columns": keys.get((tname, cname, "F"), []), "ref_schema": rschema,
                                                  "ref_table": rtable, "ref_columns": refkeys.get((rschema, rtable, rkey), []),
                                                  "on_delete": DEL.get(delrule, "NO ACTION"), "on_update": DEL.get(updrule, "NO ACTION")})
        for tname, cname, text in self.query("SELECT TABNAME, CONSTNAME, TEXT FROM SYSCAT.CHECKS WHERE TABSCHEMA=? AND TYPE='C' ORDER BY 1,2", s):
            if tname in tables:
                tables[tname]["checks"].append({"name": cname, "expression": (text or "").strip()})
        idx = {}
        for tname, iname, uniq, itype, col, order in self.query("""SELECT i.TABNAME, i.INDNAME, i.UNIQUERULE, i.INDEXTYPE, c.COLNAME, c.COLORDER
                FROM SYSCAT.INDEXES i JOIN SYSCAT.INDEXCOLUSE c ON c.INDSCHEMA=i.INDSCHEMA AND c.INDNAME=i.INDNAME
                WHERE i.TABSCHEMA=? AND i.UNIQUERULE <> 'P'
                  AND NOT EXISTS (SELECT 1 FROM SYSCAT.CONSTDEP d WHERE d.BSCHEMA=i.INDSCHEMA AND d.BNAME=i.INDNAME AND d.BTYPE='I')
                ORDER BY i.TABNAME, i.INDNAME, c.COLSEQ""", s):
            if tname not in tables:
                continue
            d = idx.setdefault((tname, iname), {"name": iname, "unique": uniq == "U", "columns": [], "type": itype.strip()})
            if order != "I":
                d["columns"].append({"name": col, "desc": order == "D"})
        for (tname, iname), d in idx.items():
            itype = d.pop("type")
            if itype not in ("REG", "CLUS"):
                tables[tname]["notes"].append(f"index {iname} skipped ({itype} index)")
                continue
            tables[tname]["indexes"].append(d)
        model["tables"] = list(tables.values())
        for name, text in self.query("SELECT v.VIEWNAME, v.TEXT FROM SYSCAT.VIEWS v WHERE v.VIEWSCHEMA=? ORDER BY 1", s):
            body = re.sub(r"^\s*CREATE\s+(OR\s+REPLACE\s+)?VIEW\s+[^\s(]+(\s*\([^)]*\))?\s+AS\s+", "", text or "", count=1, flags=re.I | re.S)
            model["views"].append({"name": name, "sql": body.strip().rstrip(";")})
        for name, rtype, text, lang, origin in self.query(
                "SELECT ROUTINENAME, ROUTINETYPE, TEXT, LANGUAGE, ORIGIN FROM SYSCAT.ROUTINES WHERE ROUTINESCHEMA=? ORDER BY 1", s):
            if origin != "Q" or not text:
                model.setdefault("notes", []).append(f"routine {name}: external/{lang} routine not migrated")
                continue
            model["routines"].append({"name": name, "kind": "procedure" if rtype == "P" else "function", "source": text, "language": "sqlpl"})
        for tname, name, text in self.query("SELECT TABNAME, TRIGNAME, TEXT FROM SYSCAT.TRIGGERS WHERE TRIGSCHEMA=? ORDER BY 1,2", s):
            model["triggers"].append({"name": name, "table": tname, "source": text})
        for name, start, inc, nxt in self.query(
                "SELECT SEQNAME, START, INCREMENT, NEXTCACHEFIRSTVALUE FROM SYSCAT.SEQUENCES WHERE SEQSCHEMA=? AND SEQTYPE='S' AND ORIGIN='U'", s):
            model["sequences"].append({"name": name, "start": int(start), "increment": int(inc), "current": int(nxt) - int(inc) if nxt is not None else None})
        return model

    # ------------------------------------------------------------ types (target)
    def render_type(self, c):
        k = c["kind"]
        if k == "bool":
            return "BOOLEAN", c, None
        if k in ("int16", "int32", "int64"):
            if c.get("unsigned"):
                up = {"int16": "int32", "int32": "int64"}.get(k)
                if up:
                    return {"int32": "INTEGER", "int64": "BIGINT"}[up], ct(up), None
                return "DECIMAL(20,0)", ct("decimal", precision=20, scale=0), "unsigned bigint stored as DECIMAL(20,0)"
            return {"int16": "SMALLINT", "int32": "INTEGER", "int64": "BIGINT"}[k], c, None
        if k == "decimal":
            p, s = c.get("precision"), c.get("scale") or 0
            if p is None or p > 31:
                return "DECFLOAT(34)", ct("decimal"), ("unbounded numeric -> DECFLOAT(34)" if p is None else f"decimal({p},{s}) exceeds 31 digits -> DECFLOAT(34)")
            return f"DECIMAL({p},{s})", c, None
        if k == "float32":
            return "REAL", c, None
        if k == "float64":
            return "DOUBLE", c, None
        if k == "string":
            n = c.get("length")
            if n is None or n * 4 > 32672:
                return "CLOB(1G)", ct("text"), None
            if c.get("fixed") and n <= 63:
                return f"CHAR({n} CODEUNITS32)", c, None
            return f"VARCHAR({n} CODEUNITS32)", c, None
        if k == "text":
            return "CLOB(1G)", c, None
        if k == "binary":
            n = c.get("length")
            if n is not None and c.get("fixed") and n <= 255:
                return f"BINARY({n})", c, None
            if n is not None and n <= 32672:
                return f"VARBINARY({n})", c, None
            return "BLOB(1G)", ct("blob"), None
        if k == "blob":
            return "BLOB(1G)", c, None
        if k == "date":
            return "DATE", c, None
        if k == "time":
            note = "Db2 TIME has no fractional seconds" if c.get("precision") else None
            return "TIME", ct("time", precision=0), note
        if k == "timestamp":
            p = min(c.get("precision", 6), 12)
            return f"TIMESTAMP({p})", c, None
        if k == "timestamptz":
            p = min(c.get("precision", 6), 12)
            return f"TIMESTAMP({p})", c, "time zone not stored: values converted to UTC"
        if k == "interval":
            return "VARCHAR(64)", ct("string", length=64), "interval stored as text"
        if k == "uuid":
            return "CHAR(36)", c, "uuid stored as CHAR(36) text"
        if k == "json":
            return "CLOB(1G)", c, "json stored as CLOB"
        if k == "xml":
            return "CLOB(1G)", c, "xml stored as CLOB"
        if k == "enum":
            n = max([len(v) for v in c.get("values") or []] + [1])
            return f"VARCHAR({n} CODEUNITS32)", c, "enum -> VARCHAR + CHECK constraint"
        return "CLOB(1G)", ct("text"), f"{c.get('native')} has no equivalent; stored as text"

    def now_sql(self, c):
        return "CURRENT TIMESTAMP"

    def today_sql(self):
        return "CURRENT DATE"

    def identity_clause(self, col):
        idn = col.get("identity") or {}
        return f" GENERATED BY DEFAULT AS IDENTITY (START WITH {idn.get('start', 1)}, INCREMENT BY {idn.get('increment', 1)})"

    def column_def(self, col, tm):
        s = f"{self.q(col['target'])} {col['target_type']}"
        if not col["nullable"]:
            s += " NOT NULL"
        if col.get("identity") and tm.get("_identity_col") == col["target"]:
            return s + self.identity_clause(col)
        if col.get("default_sql") is not None:
            s += f" DEFAULT {col['default_sql']}"
        return s

    def unique_index_nullable(self, tm, u):
        return [f"CREATE UNIQUE INDEX {self.q(u['name'])} ON {self.qt(tm['target'])} ({self.cols(u['columns'])}) EXCLUDE NULL KEYS"]

    def fk_actions(self, fk):
        s = ""
        if fk.get("on_delete") in ("CASCADE", "SET NULL", "RESTRICT"):
            s += f" ON DELETE {fk['on_delete']}"
        if fk.get("on_update") == "RESTRICT":
            s += " ON UPDATE RESTRICT"
        return s

    def fk_action_supported(self, which, action):
        if which == "on_update" and action not in (None, "NO ACTION", "RESTRICT"):
            return "NO ACTION"
        if which == "on_delete" and action == "SET DEFAULT":
            return "NO ACTION"
        return None

    def reset_identity(self, tm, col, next_value):
        return [f"ALTER TABLE {self.qt(tm['target'])} ALTER COLUMN {self.q(col)} RESTART WITH {next_value}"]

    def select_expr(self, qc, c):
        return qc

    def write_fix(self, c):
        k = c["kind"]
        if k == "timestamptz":
            return lambda v: v.astimezone(dt.timezone.utc).replace(tzinfo=None)
        if k == "time":
            def rt(v):  # round half-up to whole seconds (Db2 TIME has none), same as the validator
                if v.microsecond >= 500000 and (v.hour, v.minute, v.second) != (23, 59, 59):
                    return (dt.datetime.combine(dt.date(2000, 1, 1), v.replace(microsecond=0)) + dt.timedelta(seconds=1)).time()
                return v.replace(microsecond=0)
            return rt
        if k == "decimal":
            return lambda v: format(v, "f")
        if k == "bool":
            return lambda v: bool(v)
        return None

    def read_fix(self, c):
        if c["kind"] in ("string", "enum") and c.get("fixed"):
            return lambda v: v.rstrip(" ") if isinstance(v, str) else v
        return None

    def truncate(self, table):
        self.commit()
        try:
            self.run(f"TRUNCATE TABLE {self.qt(table)} IMMEDIATE")
        except Exception:
            self.rollback()
            self.run(f"DELETE FROM {self.qt(table)}")

    def length_fn(self, qc):
        return f"CHARACTER_LENGTH({qc} USING CODEUNITS32)"

    def probe_integer(self, table, col, schema=None):
        qc = self.q(col)
        r = self.query_one(f"SELECT SUM(CASE WHEN {qc} <> TRUNC({qc}, 0) THEN 1 ELSE 0 END), MAX(ABS({qc})) FROM {self.qt(table, schema)}")
        return int(r[0] or 0), r[1]
