import datetime as dt
import re

from .. import values as V
from ..values import ct
from .base import Engine, iso_dt, need


def _s(v):
    return v.decode("utf-8") if isinstance(v, (bytes, bytearray)) else v


class MySQL(Engine):
    name = "mysql"
    sqlglot_dialect = "mysql"
    ident_case = "preserve"
    max_ident = 64
    key_string_max = 768
    paramstyle = "format"
    supports_sequences = False
    case_insensitive_default = True
    is_maria = False

    def connect(self):
        pymysql = need("pymysql", "PyMySQL")
        i = self.info
        self.conn = pymysql.connect(host=i.host, port=i.port, user=i.user, password=i.password, database=i.database or None,
                                    charset="utf8mb4", connect_timeout=15, autocommit=False, local_infile=False)
        self.version = self.query_one("SELECT VERSION()")[0]
        self.is_maria = "mariadb" in self.version.lower()
        self.major = int(re.match(r"\d+", self.version).group(0))
        self.schema = self.schema or i.database or self.query_one("SELECT DATABASE()")[0] or ""
        self.execute("SET time_zone = '+00:00'")
        self.execute("SET SESSION net_write_timeout = 3600, net_read_timeout = 3600")  # source streams while the target writes
        self.execute("SET SESSION sql_mode = 'STRICT_ALL_TABLES,NO_AUTO_VALUE_ON_ZERO,NO_ENGINE_SUBSTITUTION'")
        self.commit()

    def q(self, name):
        return "`" + str(name).replace("`", "``") + "`"

    def server_info(self):
        cs, coll = self.query_one("SELECT DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=%s", (self.schema,)) or ("?", "?")
        return {"version": self.version, "charset": cs, "collation": coll, "case_insensitive": not str(coll).endswith(("_bin", "_cs"))}

    def list_tables(self):
        return [_s(r[0]) for r in self.query("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=%s AND TABLE_TYPE='BASE TABLE' ORDER BY 1", (self.schema,))]

    def ensure_schema_sql(self):
        return []

    # ------------------------------------------------------------ introspection
    def _canonical(self, dtype, ctype, clen, nprec, nscale, dprec):
        d, c = dtype.lower(), ctype.lower()
        uns = "unsigned" in c
        if d == "tinyint":
            if re.match(r"tinyint\(1\)", c) and not uns:
                return ct("bool"), None, None
            return ct("int16"), None, None
        if d in ("smallint", "year"):
            return ct("int32" if uns else "int16"), None, None
        if d in ("mediumint",):
            return ct("int32"), None, None
        if d in ("int", "integer"):
            return ct("int32", unsigned=uns), None, None
        if d == "bigint":
            return ct("int64", unsigned=uns), None, None
        if d in ("decimal", "numeric"):
            return ct("decimal", precision=nprec, scale=nscale or 0), None, None
        if d == "float":
            return ct("float32"), None, None
        if d in ("double", "real"):
            return ct("float64"), None, None
        if d == "bit":
            n = int(re.search(r"\((\d+)\)", c).group(1)) if "(" in c else 1
            if n == 1:
                return ct("bool"), None, None
            return ct("int64"), "CAST({c} AS UNSIGNED)", f"bit({n}) copied as integer"
        if d == "char":
            return ct("string", length=clen, fixed=True, unicode=True), None, None
        if d == "varchar":
            return ct("string", length=clen, unicode=True), None, None
        if d in ("tinytext", "text", "mediumtext", "longtext"):
            return ct("text"), None, None
        if d == "binary":
            return ct("binary", length=clen, fixed=True), None, None
        if d == "varbinary":
            return ct("binary", length=clen), None, None
        if d in ("tinyblob", "blob", "mediumblob", "longblob"):
            return ct("blob"), None, None
        if d == "date":
            return ct("date"), None, None
        if d == "time":
            return ct("time", precision=dprec or 0), None, None
        if d == "datetime":
            return ct("timestamp", precision=dprec or 0), None, None
        if d == "timestamp":
            return ct("timestamptz", precision=dprec or 0), None, "MySQL TIMESTAMP is stored in UTC; read as UTC"
        if d == "json":
            return ct("json"), None, None
        if d == "enum":
            vals = [v.replace("''", "'") for v in re.findall(r"'((?:[^']|'')*)'", ctype)]
            return ct("enum", values=vals), None, None
        if d == "set":
            vals = re.findall(r"'((?:[^']|'')*)'", ctype)
            return ct("string", length=max(1, sum(len(v) + 1 for v in vals))), None, f"SET({','.join(vals)}) copied as comma-separated text"
        if d in ("geometry", "point", "linestring", "polygon", "multipoint", "multilinestring", "multipolygon", "geometrycollection"):
            return ct("other", native=d), "ST_AsText({c})", f"spatial type {d} copied as WKT text"
        return ct("other", native=ctype), None, f"type {ctype} has no portable equivalent; copied as text"

    def introspect(self):
        s = (self.schema,)
        model = {"tables": [], "views": [], "routines": [], "triggers": [], "sequences": []}
        tables = {}
        for name, comment in self.query("SELECT TABLE_NAME, TABLE_COMMENT FROM information_schema.TABLES WHERE TABLE_SCHEMA=%s AND TABLE_TYPE='BASE TABLE' ORDER BY 1", s):
            name = _s(name)
            tables[name] = {"name": name, "comment": _s(comment) or None, "columns": [], "primary_key": None, "unique": [],
                            "checks": [], "indexes": [], "foreign_keys": [], "notes": []}
        checks = []
        try:
            if self.is_maria:  # MariaDB check names are unique per table only; CHECK_CONSTRAINTS has TABLE_NAME
                checks = self.query("""SELECT TABLE_NAME, CONSTRAINT_NAME, CHECK_CLAUSE FROM information_schema.CHECK_CONSTRAINTS
                    WHERE CONSTRAINT_SCHEMA=%s ORDER BY 1,2""", s)
            else:
                checks = self.query("""SELECT tc.TABLE_NAME, cc.CONSTRAINT_NAME, cc.CHECK_CLAUSE FROM information_schema.CHECK_CONSTRAINTS cc
                    JOIN information_schema.TABLE_CONSTRAINTS tc ON tc.CONSTRAINT_SCHEMA=cc.CONSTRAINT_SCHEMA AND tc.CONSTRAINT_NAME=cc.CONSTRAINT_NAME AND tc.CONSTRAINT_TYPE='CHECK'
                    WHERE cc.CONSTRAINT_SCHEMA=%s ORDER BY 1,2""", s)
        except Exception:
            self.rollback()
        json_cols = set()
        for tname, cname, clause in checks:
            tname, cname, clause = _s(tname), _s(cname), _s(clause)
            m = re.match(r"^\(?\s*json_valid\(`([^`]+)`\)\s*\)?$", clause.strip(), re.I)
            if m:
                json_cols.add((tname, m.group(1)))
                continue
            if tname in tables:
                expr = re.sub(r"_utf8mb[34]\\?'", "'", clause).replace("\\'", "''")
                tables[tname]["checks"].append({"name": cname, "expression": expr})
        for row in self.query("""SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE,
                DATETIME_PRECISION, IS_NULLABLE, COLUMN_DEFAULT, EXTRA, COLUMN_COMMENT, GENERATION_EXPRESSION
                FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=%s ORDER BY TABLE_NAME, ORDINAL_POSITION""", s):
            tname, cname, dtype, ctype, clen, nprec, nscale, dprec, nullable, dflt, extra, comment, genexpr = [_s(x) for x in row]
            if tname not in tables:
                continue
            if (tname, cname) in json_cols:
                c, read_expr, note = ct("json"), None, None
            else:
                c, read_expr, note = self._canonical(dtype, ctype, int(clen) if clen is not None else None,
                                                     int(nprec) if nprec is not None else None,
                                                     int(nscale) if nscale is not None else None,
                                                     int(dprec) if dprec is not None else None)
            col = {"name": cname, "native_type": ctype, "type": c, "nullable": nullable == "YES", "comment": comment or None}
            if read_expr:
                col["read_expr"] = read_expr
            if note:
                col["note"] = note
            extra = extra or ""
            if genexpr:
                col["computed"] = genexpr
            elif dflt is not None:
                col["default"] = V.parse_default(dflt, "mariadb" if self.is_maria else "mysql", c["kind"], extra)
            if "auto_increment" in extra.lower():
                col["identity"] = {"start": 1, "increment": 1}
            if "on update" in extra.lower():
                col["note"] = ((col.get("note") or "") + "; " if col.get("note") else "") + f"'{extra}' is MySQL-specific and is not migrated"
            tables[tname]["columns"].append(col)
        cons = {}
        for tname, cname, ctype, col, rtschema, rtable, rcol in self.query("""
                SELECT tc.TABLE_NAME, tc.CONSTRAINT_NAME, tc.CONSTRAINT_TYPE, k.COLUMN_NAME, k.REFERENCED_TABLE_SCHEMA, k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME
                FROM information_schema.TABLE_CONSTRAINTS tc JOIN information_schema.KEY_COLUMN_USAGE k
                  ON k.CONSTRAINT_SCHEMA=tc.CONSTRAINT_SCHEMA AND k.CONSTRAINT_NAME=tc.CONSTRAINT_NAME AND k.TABLE_NAME=tc.TABLE_NAME
                WHERE tc.TABLE_SCHEMA=%s AND tc.CONSTRAINT_TYPE IN ('PRIMARY KEY','UNIQUE','FOREIGN KEY')
                ORDER BY tc.TABLE_NAME, tc.CONSTRAINT_NAME, k.ORDINAL_POSITION""", s):
            tname, cname, ctype, col, rtschema, rtable, rcol = [_s(x) for x in (tname, cname, ctype, col, rtschema, rtable, rcol)]
            key = (tname, cname, ctype)
            d = cons.setdefault(key, {"columns": [], "ref_columns": [], "ref_table": rtable, "ref_schema": rtschema})
            d["columns"].append(col)
            if rcol:
                d["ref_columns"].append(rcol)
        rules = {(_s(t), _s(n)): (_s(u), _s(d)) for t, n, u, d in self.query(
            "SELECT TABLE_NAME, CONSTRAINT_NAME, UPDATE_RULE, DELETE_RULE FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=%s", s)}
        unique_names = set()
        for (tname, cname, ctype), d in cons.items():
            t = tables.get(tname)
            if not t:
                continue
            if ctype == "PRIMARY KEY":
                t["primary_key"] = {"name": "pk_" + tname, "columns": d["columns"]}
            elif ctype == "UNIQUE":
                t["unique"].append({"name": cname, "columns": d["columns"]})
                unique_names.add((tname, cname))
            else:
                upd, dele = rules.get((tname, cname), ("NO ACTION", "NO ACTION"))
                t["foreign_keys"].append({"name": cname, "columns": d["columns"], "ref_schema": d["ref_schema"], "ref_table": d["ref_table"],
                                          "ref_columns": d["ref_columns"], "on_delete": dele, "on_update": upd})
        has_expr = bool(self.query_one("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='information_schema' AND TABLE_NAME='STATISTICS' AND COLUMN_NAME='EXPRESSION'")[0])
        idx = {}
        for row in self.query(f"""SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, COLUMN_NAME, SUB_PART, COLLATION, INDEX_TYPE, {'EXPRESSION' if has_expr else 'NULL'}
                FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=%s ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX""", s):
            tname, iname, nonuniq, col, subpart, coll, itype, expr = [_s(x) for x in row]
            if tname not in tables or iname == "PRIMARY" or (tname, iname) in unique_names:
                continue
            d = idx.setdefault((tname, iname), {"name": iname, "unique": str(nonuniq) == "0", "columns": [], "bad": None})
            if itype in ("FULLTEXT", "SPATIAL"):
                d["bad"] = f"{itype} index"
            elif col is None or expr:
                d["bad"] = "functional index"
            else:
                if subpart:
                    tables[tname]["notes"].append(f"index {iname}: prefix length on {col} dropped (full column indexed)")
                d["columns"].append({"name": col, "desc": coll == "D"})
        for (tname, iname), d in idx.items():
            if d.pop("bad") is not None:
                tables[tname]["notes"].append(f"index {iname} skipped (FULLTEXT/SPATIAL/functional index)")
                continue
            tables[tname]["indexes"].append(d)
        model["tables"] = list(tables.values())
        for name, body in self.query("SELECT TABLE_NAME, VIEW_DEFINITION FROM information_schema.VIEWS WHERE TABLE_SCHEMA=%s ORDER BY 1", s):
            model["views"].append({"name": _s(name), "sql": _s(body)})
        for name, rtype in self.query("SELECT ROUTINE_NAME, ROUTINE_TYPE FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=%s ORDER BY 1", s):
            name, rtype = _s(name), _s(rtype)
            try:
                row = self.query_one(f"SHOW CREATE {rtype} {self.q(self.schema)}.{self.q(name)}")
                src = _s(row[2]) if row and row[2] else None
            except Exception:
                src = None
            if src:
                src = re.sub(r"DEFINER\s*=\s*\S+\s+", "", src, count=1)
            model["routines"].append({"name": name, "kind": rtype.lower(), "source": src or "-- source not readable (needs SHOW_ROUTINE privilege)", "language": "sql"})
        for name, tname in self.query("SELECT TRIGGER_NAME, EVENT_OBJECT_TABLE FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=%s ORDER BY 1", s):
            name, tname = _s(name), _s(tname)
            row = self.query_one(f"SHOW CREATE TRIGGER {self.q(self.schema)}.{self.q(name)}")
            src = re.sub(r"DEFINER\s*=\s*\S+\s+", "", _s(row[2]), count=1) if row else ""
            model["triggers"].append({"name": name, "table": tname, "source": src})
        return model

    # ------------------------------------------------------------ types (target)
    def render_type(self, c):
        k = c["kind"]
        uns = " unsigned" if c.get("unsigned") else ""
        if k == "bool":
            return "tinyint(1)", c, None
        if k == "int16":
            return "smallint" + uns, c, None
        if k == "int32":
            return "int" + uns, c, None
        if k == "int64":
            return "bigint" + uns, c, None
        if k == "decimal":
            p, s = c.get("precision"), c.get("scale") or 0
            if p is None:
                return "decimal(65,30)", ct("decimal", precision=65, scale=30), "unbounded numeric -> decimal(65,30)"
            if p > 65 or s > 30:
                return f"decimal(65,{min(s, 30)})", ct("decimal", precision=65, scale=min(s, 30)), f"decimal({p},{s}) exceeds MySQL limits"
            return f"decimal({p},{s})", c, None
        if k == "float32":
            return "float", c, None
        if k == "float64":
            return "double", c, None
        if k == "string":
            n = c.get("length")
            if n is None or n > 16383:
                return "longtext", ct("text"), None
            if c.get("fixed") and n <= 255:
                return f"char({n})", c, None
            return f"varchar({n})", c, None
        if k == "text":
            return "longtext", c, None
        if k == "binary":
            n = c.get("length")
            if n is not None and c.get("fixed") and n <= 255:
                return f"binary({n})", c, None
            if n is not None and n <= 65535:
                return f"varbinary({n})", c, None
            return "longblob", ct("blob"), None
        if k == "blob":
            return "longblob", c, None
        if k == "date":
            return "date", c, None
        if k == "time":
            p = min(c.get("precision", 6), 6)
            return f"time({p})", ct("time", precision=p), None
        if k in ("timestamp", "timestamptz"):
            p = min(c.get("precision", 6), 6)
            note = "time zone not stored: values converted to UTC" if k == "timestamptz" else None
            return f"datetime({p})", ct(k, precision=p), note
        if k == "interval":
            return "varchar(64)", ct("string", length=64), "interval stored as text"
        if k == "uuid":
            return "char(36)", c, None
        if k == "json":
            return "json", c, None
        if k == "xml":
            return "longtext", c, "xml stored as text"
        if k == "enum":
            vals = ",".join("'" + v.replace("'", "''") + "'" for v in c.get("values") or [])
            return f"enum({vals})", c, None
        return "longtext", ct("text"), f"{c.get('native')} has no equivalent; stored as text"

    def bool_literal(self, v):
        return "1" if v else "0"

    def now_sql(self, c):
        p = c.get("precision") or 0
        return f"CURRENT_TIMESTAMP({p})" if p else "CURRENT_TIMESTAMP"

    def today_sql(self):
        return "(CURRENT_DATE)"

    def uuid_sql(self):
        return "(uuid())"

    def wrap_default(self, s, c):
        if not self.is_maria and c["kind"] in ("text", "blob", "json") and not s.startswith("("):
            return f"({s})"
        return s

    def column_def(self, col, tm):
        s = f"{self.q(col['target'])} {col['target_type']}"
        if not col["nullable"]:
            s += " NOT NULL"
        if col.get("default_sql") is not None and not col.get("identity"):
            s += f" DEFAULT {col['default_sql']}"
        if col.get("identity") and tm.get("_identity_col") == col["target"]:
            s += " AUTO_INCREMENT"
        return s

    def extra_table_lines(self, tm):
        ic = tm.get("_identity_col")
        pk = tm.get("primary_key")
        if ic and not (pk and pk["columns"] and pk["columns"][0] == ic):
            return [f"KEY {self.q(self._ix_name(tm, ic))} ({self.q(ic)})"]
        return []

    def _ix_name(self, tm, col):
        return ("ix_" + tm["target"] + "_" + col)[:64]

    def table_options(self, tm):
        coll = tm.get("_collation")
        return " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4" + (f" COLLATE={coll}" if coll else "")

    def add_check(self, tm, ck):
        return [f"ALTER TABLE {self.qt(tm['target'])} ADD CONSTRAINT {self.q(ck['name'])} CHECK ({ck['expression']})"]

    def fk_action_supported(self, which, action):
        if action == "SET DEFAULT":
            return "NO ACTION"  # InnoDB rejects SET DEFAULT
        return None

    def comment_table(self, tm, text):
        return [f"ALTER TABLE {self.qt(tm['target'])} COMMENT = {self.literal(text, {'kind': 'text'})}"]

    def comment_column(self, tm, col, text):
        return []  # needs full column definition (MODIFY); handled in column_def? kept simple: skipped

    def create_sequence(self, seq):
        if self.is_maria:
            return [f"CREATE SEQUENCE {self.qt(seq['target'])} START WITH {seq['start']} INCREMENT BY {seq['increment']}"]
        return []

    def reset_identity(self, tm, col, next_value):
        return [f"ALTER TABLE {self.qt(tm['target'])} AUTO_INCREMENT = {next_value}"]

    def select_expr(self, qc, c):
        return qc

    def read_fix(self, c):
        k = c["kind"]
        if k in ("date", "timestamp", "timestamptz"):
            def f(v):
                if isinstance(v, str) and v.startswith("0000-00-00"):
                    return None  # zero date
                return v
            return f
        if k == "time":
            return None  # timedelta handled by coerce
        if k == "bool":
            return lambda v: int.from_bytes(v, "big") != 0 if isinstance(v, (bytes, bytearray)) else v
        return None

    def write_fix(self, c):
        k = c["kind"]
        if k == "bool":
            return lambda v: 1 if v else 0
        if k in ("timestamp", "timestamptz"):
            return iso_dt
        if k == "time":
            return lambda v: v.isoformat() if isinstance(v, dt.time) else v
        return None

    def begin_load(self, tm):
        self.execute("SET FOREIGN_KEY_CHECKS=0")
        self.execute("SET UNIQUE_CHECKS=0")

    def end_load(self, tm):
        self.execute("SET FOREIGN_KEY_CHECKS=1")
        self.execute("SET UNIQUE_CHECKS=1")
        self.commit()

    def iter_batches(self, sql, batch):
        import pymysql.cursors
        cur = self.conn.cursor(pymysql.cursors.SSCursor)
        try:
            cur.execute(sql)
            while True:
                rows = cur.fetchmany(batch)
                if not rows:
                    break
                yield rows
        finally:
            cur.close()

    def length_fn(self, qc):
        return f"CHAR_LENGTH({qc})"

    def probe_count(self, table, where, schema=None):
        return super().probe_count(table, where, schema)


class MariaDB(MySQL):
    name = "mariadb"
