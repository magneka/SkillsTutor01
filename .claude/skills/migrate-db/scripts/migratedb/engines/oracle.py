import datetime as dt
import re

from .. import values as V
from ..values import ct
from .base import Engine, need


class Oracle(Engine):
    name = "oracle"
    sqlglot_dialect = "oracle"
    ident_case = "upper"
    max_ident = 128
    key_string_max = 1000
    paramstyle = "numeric"

    def connect(self):
        oracledb = need("oracledb", "oracledb")
        oracledb.defaults.fetch_lobs = False
        oracledb.defaults.fetch_decimals = True
        i = self.info
        self.oracledb = oracledb
        self.conn = oracledb.connect(user=i.user, password=i.password, dsn=f"{i.host}:{i.port}/{i.database}", tcp_connect_timeout=15)
        self.schema = self.schema or i.user.upper()
        self.version = self.conn.version
        self.major = int(self.version.split(".")[0])
        if self.major < 12 or (self.major == 12 and int(self.version.split(".")[1]) < 2):
            self.max_ident = 30
        self.execute("ALTER SESSION SET TIME_ZONE = 'UTC'")
        self.execute("ALTER SESSION SET NLS_NUMERIC_CHARACTERS = '.,'")

    def server_info(self):
        cs = self.query_one("SELECT value FROM nls_database_parameters WHERE parameter='NLS_CHARACTERSET'")[0]
        mss = self.query_one("SELECT value FROM v$parameter WHERE name='max_string_size'") if self._can("v$parameter") else None
        info = {"version": self.version, "charset": cs, "case_insensitive": False}
        if mss:
            info["max_string_size"] = mss[0]
        if cs not in ("AL32UTF8", "UTF8"):
            info["warning"] = f"database character set is {cs}, not AL32UTF8: characters outside it will be lost"
        return info

    def _can(self, view):
        try:
            self.query(f"SELECT 1 FROM {view} WHERE ROWNUM = 1")
            return True
        except Exception:
            return False

    def list_tables(self):
        return [r[0] for r in self.query("SELECT table_name FROM all_tables WHERE owner=:1 ORDER BY 1", (self.schema,))]

    def can_create(self):
        t = self.qt("MIGRATEDB_PROBE")
        try:
            self.run(f"CREATE TABLE {t} (id NUMBER(10))")
            self.run(f"DROP TABLE {t} PURGE")
            return True, None
        except Exception as e:
            return False, str(e).strip().splitlines()[0][:300]

    # ------------------------------------------------------------ introspection
    def _canonical(self, dtype, dlen, clen, prec, scale):
        d = dtype.upper()
        if d == "NUMBER":
            if prec is None and scale is None:
                return ct("decimal", precision=None, scale=None), None, "NUMBER without precision"
            if (scale or 0) == 0:
                if prec is None:
                    return ct("decimal", precision=38, scale=0), None, "INTEGER (NUMBER(*,0))"
                ik = V.int_kind_for_precision(prec)
                return (ct(ik), None, None) if ik else (ct("decimal", precision=prec, scale=0), None, None)
            return ct("decimal", precision=prec or 38, scale=scale), None, None
        if d == "FLOAT":
            return ct("float64"), None, None
        if d == "BINARY_FLOAT":
            return ct("float32"), None, None
        if d == "BINARY_DOUBLE":
            return ct("float64"), None, None
        if d in ("VARCHAR2", "NVARCHAR2", "VARCHAR"):
            return ct("string", length=clen or dlen, unicode=True), None, None
        if d in ("CHAR", "NCHAR"):
            return ct("string", length=clen or dlen, fixed=True, unicode=True), None, None
        if d in ("CLOB", "NCLOB", "LONG"):
            return ct("text"), None, None
        if d == "RAW":
            return ct("binary", length=dlen), None, ("RAW(16) is often a GUID; override type to uuid if so" if dlen == 16 else None)
        if d in ("BLOB", "LONG RAW"):
            return ct("blob"), None, None
        if d == "DATE":
            return ct("timestamp", precision=0), None, "Oracle DATE includes time of day -> timestamp(0)"
        m = re.match(r"TIMESTAMP\((\d)\)( WITH( LOCAL)? TIME ZONE)?", d)
        if m:
            p = int(m.group(1))
            if m.group(2):
                return ct("timestamptz", precision=min(p, 6)), "SYS_EXTRACT_UTC({c})", None
            return ct("timestamp", precision=min(p, 6)), None, None
        if d.startswith("INTERVAL"):
            return ct("interval"), "TO_CHAR({c})", None
        if d == "XMLTYPE":
            return ct("xml"), "XMLSERIALIZE(CONTENT {c} AS CLOB)", None
        if d == "JSON":
            return ct("json"), "JSON_SERIALIZE({c} RETURNING CLOB)", None
        if d == "BOOLEAN":
            return ct("bool"), None, None
        if d in ("ROWID", "UROWID"):
            return ct("string", length=4000), "ROWIDTOCHAR({c})", None
        return ct("other", native=d), "NULL", f"type {d} cannot be read portably; column will be NULL - override or skip it"

    def introspect(self):
        s = (self.schema,)
        model = {"tables": [], "views": [], "routines": [], "triggers": [], "sequences": []}
        tables = {}
        for name, comment in self.query("""SELECT t.table_name, c.comments FROM all_tables t
                LEFT JOIN all_tab_comments c ON c.owner=t.owner AND c.table_name=t.table_name
                WHERE t.owner=:1 AND t.nested='NO' AND t.secondary='N' AND t.temporary='N' AND t.table_name NOT LIKE 'BIN$%'
                  AND t.table_name NOT LIKE 'DR$%' AND t.table_name NOT LIKE 'MLOG$%' AND t.table_name NOT LIKE 'RUPD$%'
                  AND NOT EXISTS (SELECT 1 FROM all_mviews m WHERE m.owner=t.owner AND m.mview_name=t.table_name)
                ORDER BY 1""", s):
            tables[name] = {"name": name, "comment": comment, "columns": [], "primary_key": None, "unique": [], "checks": [],
                            "indexes": [], "foreign_keys": [], "notes": []}
        idopts = {}
        try:
            for tname, cname, opts in self.query("SELECT table_name, column_name, identity_options FROM all_tab_identity_cols WHERE owner=:1", s):
                st = re.search(r"START WITH: (-?\d+)", opts or "")
                inc = re.search(r"INCREMENT BY: (-?\d+)", opts or "")
                idopts[(tname, cname)] = {"start": int(st.group(1)) if st else 1, "increment": int(inc.group(1)) if inc else 1}
        except Exception:
            pass
        for row in self.query("""SELECT c.table_name, c.column_name, c.data_type, c.data_length, c.char_length, c.data_precision, c.data_scale,
                c.nullable, c.data_default, c.identity_column, c.virtual_column, cc.comments
                FROM all_tab_cols c LEFT JOIN all_col_comments cc ON cc.owner=c.owner AND cc.table_name=c.table_name AND cc.column_name=c.column_name
                WHERE c.owner=:1 AND c.hidden_column='NO' ORDER BY c.table_name, c.column_id""", s):
            tname, cname, dtype, dlen, clen, prec, scale, nullable, dflt, ident, virtual, comment = row
            if tname not in tables:
                continue
            c, read_expr, note = self._canonical(dtype, int(dlen or 0), int(clen or 0), int(prec) if prec is not None else None,
                                                 int(scale) if scale is not None else None)
            native = dtype + (f"({prec},{scale})" if dtype == "NUMBER" and prec is not None else f"({clen})" if dtype in ("VARCHAR2", "NVARCHAR2", "CHAR", "NCHAR") else f"({dlen})" if dtype == "RAW" else "")
            col = {"name": cname, "native_type": native, "type": c, "nullable": nullable == "Y", "comment": comment}
            if read_expr:
                col["read_expr"] = read_expr
            if note:
                col["note"] = note
            if virtual == "YES":
                col["computed"] = (dflt or "").strip()
            elif ident == "YES":
                col["identity"] = idopts.get((tname, cname), {"start": 1, "increment": 1})
            elif dflt is not None and dflt.strip():
                col["default"] = V.parse_default(dflt.strip(), "oracle", c["kind"])
            tables[tname]["columns"].append(col)
        cons = {}
        for tname, cname, ctype, col, rowner, rcons, delrule, cond, generated in self.query("""
                SELECT c.table_name, c.constraint_name, c.constraint_type, cc.column_name, c.r_owner, c.r_constraint_name, c.delete_rule,
                       c.search_condition_vc, c.generated
                FROM all_constraints c LEFT JOIN all_cons_columns cc ON cc.owner=c.owner AND cc.constraint_name=c.constraint_name AND cc.table_name=c.table_name
                WHERE c.owner=:1 AND c.constraint_type IN ('P','U','R','C') AND c.table_name NOT LIKE 'BIN$%'
                ORDER BY c.table_name, c.constraint_name, cc.position""", s):
            d = cons.setdefault(cname, {"table": tname, "type": ctype, "columns": [], "r_owner": rowner, "r_cons": rcons,
                                        "delete": delrule, "cond": cond, "generated": generated})
            if col and col not in d["columns"]:
                d["columns"].append(col)
        refcols = {}
        rowners = {d["r_owner"] for d in cons.values() if d["type"] == "R"}
        for ro in rowners:
            for cname, tname, col in self.query("""SELECT c.constraint_name, c.table_name, cc.column_name FROM all_constraints c
                    JOIN all_cons_columns cc ON cc.owner=c.owner AND cc.constraint_name=c.constraint_name
                    WHERE c.owner=:1 AND c.constraint_type IN ('P','U') ORDER BY c.constraint_name, cc.position""", (ro,)):
                refcols.setdefault((ro, cname), {"table": tname, "columns": []})["columns"].append(col)
        for cname, d in cons.items():
            t = tables.get(d["table"])
            if not t:
                continue
            if d["type"] == "P":
                t["primary_key"] = {"name": cname, "columns": d["columns"]}
            elif d["type"] == "U":
                t["unique"].append({"name": cname, "columns": d["columns"]})
            elif d["type"] == "R":
                ref = refcols.get((d["r_owner"], d["r_cons"]))
                if not ref:
                    t["notes"].append(f"foreign key {cname}: referenced constraint {d['r_owner']}.{d['r_cons']} not readable")
                    continue
                t["foreign_keys"].append({"name": cname, "columns": d["columns"], "ref_schema": d["r_owner"], "ref_table": ref["table"],
                                          "ref_columns": ref["columns"], "on_delete": d["delete"] or "NO ACTION", "on_update": "NO ACTION"})
            elif d["type"] == "C":
                cond = (d["cond"] or "").strip()
                if re.match(r'^"[^"]+" IS NOT NULL$', cond):
                    continue
                t["checks"].append({"name": cname, "expression": cond})
        idx = {}
        for tname, iname, uniq, itype, col, desc in self.query("""SELECT i.table_name, i.index_name, i.uniqueness, i.index_type, ic.column_name, ic.descend
                FROM all_indexes i JOIN all_ind_columns ic ON ic.index_owner=i.owner AND ic.index_name=i.index_name
                WHERE i.table_owner=:1 AND i.owner=:1
                  AND NOT EXISTS (SELECT 1 FROM all_constraints c WHERE c.owner=i.owner AND c.index_name=i.index_name AND c.constraint_type IN ('P','U'))
                ORDER BY i.table_name, i.index_name, ic.column_position""", (self.schema, self.schema)):
            if tname not in tables:
                continue
            d = idx.setdefault((tname, iname), {"name": iname, "unique": uniq == "UNIQUE", "columns": [], "type": itype})
            d["columns"].append({"name": col, "desc": desc == "DESC"})
        for (tname, iname), d in idx.items():
            itype = d.pop("type")
            if itype not in ("NORMAL", "BITMAP", "NORMAL/REV") or any(c["name"].startswith("SYS_NC") for c in d["columns"]):
                tables[tname]["notes"].append(f"index {iname} skipped ({itype} index)")
                continue
            tables[tname]["indexes"].append(d)
        model["tables"] = list(tables.values())
        for name, text in self.query("SELECT view_name, text FROM all_views WHERE owner=:1 ORDER BY 1", s):
            model["views"].append({"name": name, "sql": (text or "").strip().rstrip(";")})
        src = {}
        for name, typ, line in self.query("""SELECT name, type, text FROM all_source WHERE owner=:1
                AND type IN ('PROCEDURE','FUNCTION','PACKAGE','PACKAGE BODY','TRIGGER','TYPE','TYPE BODY') ORDER BY name, type, line""", s):
            src.setdefault((name, typ), []).append(line)
        trig_tables = {n: t for n, t in self.query("SELECT trigger_name, table_name FROM all_triggers WHERE owner=:1", s)}
        for (name, typ), lines in sorted(src.items()):
            code = "CREATE OR REPLACE " + "".join(lines).strip()
            if typ == "TRIGGER":
                model["triggers"].append({"name": name, "table": trig_tables.get(name), "source": code})
            else:
                model["routines"].append({"name": name, "kind": typ.lower(), "source": code, "language": "plsql"})
        for name, start, inc, last in self.query("""SELECT sequence_name, min_value, increment_by, last_number FROM all_sequences
                WHERE sequence_owner=:1 AND sequence_name NOT LIKE 'ISEQ$$%' ORDER BY 1""", s):
            model["sequences"].append({"name": name, "start": int(start), "increment": int(inc), "current": int(last) if last is not None else None})
        return model

    # ------------------------------------------------------------ types (target)
    def render_type(self, c):
        k = c["kind"]
        if k == "bool":
            if self.major >= 23:
                return "BOOLEAN", c, None
            return "NUMBER(1)", c, "boolean stored as NUMBER(1) (0/1) with a CHECK constraint"
        if k in ("int16", "int32", "int64"):
            digits = {"int16": 5, "int32": 10, "int64": 19}[k]
            if c.get("unsigned"):
                digits = {"int16": 5, "int32": 10, "int64": 20}[k]
            return f"NUMBER({digits})", (ct("decimal", precision=20, scale=0) if c.get("unsigned") and k == "int64" else ct(k)), None
        if k == "decimal":
            p, s = c.get("precision"), c.get("scale") or 0
            if p is None:
                return "NUMBER", c, None
            if p > 38:
                return "NUMBER", ct("decimal"), f"decimal({p},{s}) exceeds 38 digits -> unconstrained NUMBER"
            return f"NUMBER({p},{s})", c, None
        if k == "float32":
            return "BINARY_FLOAT", c, None
        if k == "float64":
            return "BINARY_DOUBLE", c, None
        if k == "string":
            n = c.get("length")
            if n is None or n > 4000:
                return "CLOB", ct("text"), None
            note = (f"VARCHAR2({n} CHAR) is still limited to 4000 bytes unless MAX_STRING_SIZE=EXTENDED; "
                    "values with many multi-byte characters may fail (ORA-12899)") if n * 4 > 4000 else None
            if c.get("fixed") and n <= 2000:
                return f"CHAR({n} CHAR)", c, ("CHAR is limited to 2000 bytes" if n * 4 > 2000 else None)
            return f"VARCHAR2({n} CHAR)", c, note
        if k == "text":
            return "CLOB", c, None
        if k == "binary":
            n = c.get("length")
            if n is not None and n <= 2000:
                return f"RAW({n})", c, None
            return "BLOB", ct("blob"), None
        if k == "blob":
            return "BLOB", c, None
        if k == "date":
            return "DATE", c, "Oracle DATE also has a time part (always 00:00:00 here)"
        if k == "time":
            return "VARCHAR2(15)", c, "Oracle has no TIME type: stored as text 'HH:MM:SS.ffffff'"
        if k == "timestamp":
            p = min(c.get("precision", 6), 9)
            return f"TIMESTAMP({p})", c, None
        if k == "timestamptz":
            p = min(c.get("precision", 6), 9)
            return f"TIMESTAMP({p}) WITH TIME ZONE", c, None
        if k == "interval":
            return "VARCHAR2(64 CHAR)", ct("string", length=64), "interval stored as text"
        if k == "uuid":
            return "CHAR(36)", c, "uuid stored as CHAR(36) text"
        if k == "json":
            if self.major >= 21:
                return "JSON", c, None
            return "CLOB", c, "json stored as CLOB"
        if k == "xml":
            return "CLOB", c, "xml stored as CLOB"
        if k == "enum":
            n = max([len(v) for v in c.get("values") or []] + [1])
            return f"VARCHAR2({n} CHAR)", c, "enum -> VARCHAR2 + CHECK constraint"
        return "CLOB", ct("text"), f"{c.get('native')} has no equivalent; stored as text"

    def bool_literal(self, v):
        if self.major >= 23:
            return "TRUE" if v else "FALSE"
        return "1" if v else "0"

    def typed_literal(self, s, c):
        k = c["kind"]
        if k == "date":
            return f"DATE {s}" if re.match(r"^'\d{4}-\d{2}-\d{2}'$", s) else f"TO_DATE({s}, 'YYYY-MM-DD HH24:MI:SS')"
        if k in ("timestamp", "timestamptz"):
            return f"TIMESTAMP {s}" if re.match(r"^'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?'$", s) else f"TO_TIMESTAMP({s}, 'YYYY-MM-DD HH24:MI:SS.FF')"
        return s

    def now_sql(self, c):
        return "SYSTIMESTAMP" if c["kind"] == "timestamptz" else "LOCALTIMESTAMP"

    def today_sql(self):
        return "TRUNC(SYSDATE)"

    def uuid_sql(self):
        return "LOWER(REGEXP_REPLACE(RAWTOHEX(SYS_GUID()), '(.{8})(.{4})(.{4})(.{4})(.{12})', '\\1-\\2-\\3-\\4-\\5'))"

    def identity_clause(self, col):
        idn = col.get("identity") or {}
        return f" GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH {idn.get('start', 1)} INCREMENT BY {idn.get('increment', 1)})"

    def column_def(self, col, tm):
        s = f"{self.q(col['target'])} {col['target_type']}"
        if col.get("identity") and tm.get("_identity_col") == col["target"]:
            return s + self.identity_clause(col)
        if col.get("default_sql") is not None:
            s += f" DEFAULT {col['default_sql']}"
        if not col["nullable"]:
            s += " NOT NULL"
        return s

    def fk_actions(self, fk):
        d = fk.get("on_delete")
        return f" ON DELETE {d}" if d in ("CASCADE", "SET NULL") else ""

    def fk_action_supported(self, which, action):
        if which == "on_update" and action not in (None, "NO ACTION", "RESTRICT"):
            return "NO ACTION"
        if which == "on_delete" and action in ("SET DEFAULT",):
            return "NO ACTION"
        return None

    def drop_table(self, name):
        return [f"DROP TABLE {self.qt(name)} CASCADE CONSTRAINTS PURGE"]

    def reset_identity(self, tm, col, next_value):
        return [f"ALTER TABLE {self.qt(tm['target'])} MODIFY {self.q(col)} GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH {next_value})"]

    def select_expr(self, qc, c):
        k = c["kind"]
        if k == "timestamptz":
            return f"SYS_EXTRACT_UTC({qc})"
        if k == "json" and self.major >= 21:
            return f"JSON_SERIALIZE({qc} RETURNING CLOB)"
        return qc

    def read_fix(self, c):
        k = c["kind"]
        if k in ("string", "enum") and c.get("fixed"):
            return lambda v: v.rstrip(" ") if isinstance(v, str) else v
        if k == "date":
            return lambda v: v.date() if isinstance(v, dt.datetime) else v
        return None

    def write_fix(self, c):
        k = c["kind"]
        if k == "bool" and self.major < 23:
            return lambda v: 1 if v else 0
        if k == "time":
            return lambda v: v.isoformat(timespec="microseconds")
        if k == "timestamptz":
            return lambda v: v.astimezone(dt.timezone.utc).replace(tzinfo=None)
        if k == "date":
            return lambda v: dt.datetime(v.year, v.month, v.day)
        return None

    def insert_rows(self, table, colnames, rows, cts):
        cur = self.conn.cursor()
        try:
            sizes = []
            for c in cts:
                if c["kind"] in ("text", "xml") or (c["kind"] == "json" and self.major < 21):
                    sizes.append(self.oracledb.DB_TYPE_CLOB)
                elif c["kind"] == "blob":
                    sizes.append(self.oracledb.DB_TYPE_BLOB)
                elif c["kind"] == "json":
                    sizes.append(self.oracledb.DB_TYPE_JSON)
                elif c["kind"] in ("timestamp", "timestamptz"):
                    sizes.append(self.oracledb.DB_TYPE_TIMESTAMP)  # default datetime binding is DATE (drops fractions)
                else:
                    sizes.append(None)
            if any(sizes):
                cur.setinputsizes(*sizes)
            if any(c["kind"] == "json" for c in cts) and self.major >= 21:
                import json as _json
                idx = [i for i, c in enumerate(cts) if c["kind"] == "json"]
                rows = [tuple((_json.loads(v) if i in idx and isinstance(v, str) else v) for i, v in enumerate(r)) for r in rows]
            cur.executemany(self.insert_sql(table, colnames), rows)
        finally:
            cur.close()
        self.commit()

    def probe_integer(self, table, col, schema=None):
        qc = self.q(col)
        r = self.query_one(f"SELECT SUM(CASE WHEN {qc} <> TRUNC({qc}) THEN 1 ELSE 0 END), MAX(ABS({qc})) FROM {self.qt(table, schema)}")
        return int(r[0] or 0), r[1]

    def probe_case_duplicates(self, table, cols, schema=None):
        return super().probe_case_duplicates(table, cols, schema)
