import re

from .. import values as V
from ..values import ct
from .base import Engine, need

ACT = {"a": "NO ACTION", "r": "RESTRICT", "c": "CASCADE", "n": "SET NULL", "d": "SET DEFAULT"}


class Postgres(Engine):
    name = "postgres"
    sqlglot_dialect = "postgres"
    ident_case = "lower"
    max_ident = 63
    paramstyle = "format"

    def connect(self):
        psycopg = need("psycopg", "psycopg[binary]")
        i = self.info
        self.conn = psycopg.connect(host=i.host, port=i.port, user=i.user, password=i.password, dbname=i.database,
                                    connect_timeout=15, **{k: v for k, v in i.params.items() if k != "password_env"})
        self.schema = self.schema or "public"
        self.version = self.query_one("SHOW server_version")[0]
        self.major = int(re.match(r"\d+", self.version).group(0))
        self.execute("SET TIME ZONE 'UTC'")
        self.commit()

    def server_info(self):
        enc, coll = self.query_one("SELECT pg_encoding_to_char(encoding), datcollate FROM pg_database WHERE datname = current_database()")
        return {"version": self.version, "encoding": enc, "collation": coll, "case_insensitive": False}

    def list_tables(self):
        return [r[0] for r in self.query(
            "SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace "
            "WHERE n.nspname=%s AND c.relkind IN ('r','p') ORDER BY 1", (self.schema,))]

    def ensure_schema_sql(self):
        return [] if self.schema == "public" else [f"CREATE SCHEMA IF NOT EXISTS {self.q(self.schema)}"]

    # ------------------------------------------------------------ introspection
    def _canonical(self, ft, typtype, typcat, basetype, enum_values):
        """-> (ct, read_expr_template or None, note or None)"""
        if typtype == "d" and basetype:
            c, r, n = self._canonical(basetype, "b", "", None, None)
            return c, r, f"domain over {basetype}"
        if typtype == "e":
            return ct("enum", values=enum_values or []), "{c}::text", None
        if typcat == "A" or ft.endswith("[]"):
            return ct("json"), "to_json({c})::text", f"array type {ft} converted to JSON text"
        f = ft.lower()
        m = re.match(r"^([a-z ]+?)(?:\((\d+)(?:,(\d+))?\))?( with(?:out)? time zone)?$", f)
        base = m.group(1).strip() if m else f
        a1 = int(m.group(2)) if m and m.group(2) else None
        a2 = int(m.group(3)) if m and m.group(3) else None
        tz = bool(m and m.group(4) == " with time zone")
        if base in ("smallint",):
            return ct("int16"), None, None
        if base in ("integer",):
            return ct("int32"), None, None
        if base in ("bigint",):
            return ct("int64"), None, None
        if base == "boolean":
            return ct("bool"), None, None
        if base == "numeric":
            return ct("decimal", precision=a1, scale=a2 if a2 is not None else (0 if a1 else None)), None, None
        if base == "real":
            return ct("float32"), None, None
        if base == "double precision":
            return ct("float64"), None, None
        if base == "money":
            return ct("decimal", precision=19, scale=2), "{c}::numeric", "money converted to decimal(19,2)"
        if base == "character varying":
            return ct("string", length=a1, unicode=True), None, None
        if base in ("character", "bpchar"):
            return ct("string", length=a1 or 1, fixed=True, unicode=True), None, None
        if base in ("text", "name", "citext"):
            return ct("text"), None, ("citext was case-insensitive" if base == "citext" else None)
        if base == "bytea":
            return ct("blob"), None, None
        if base == "date":
            return ct("date"), None, None
        if base == "time":
            return ct("time", precision=a1 if a1 is not None else 6), None, ("time with time zone: offset dropped" if tz else None)
        if base == "timestamp":
            return ct("timestamptz" if tz else "timestamp", precision=a1 if a1 is not None else 6), None, None
        if base.startswith("interval"):
            return ct("interval"), "{c}::text", None
        if base == "uuid":
            return ct("uuid"), None, None
        if base in ("json", "jsonb"):
            return ct("json"), "{c}::text", None
        if base == "xml":
            return ct("xml"), "{c}::text", None
        if base == "bit" and (a1 or 1) == 1:
            return ct("bool"), "({c} = B'1')", None
        if base in ("inet", "cidr", "macaddr", "macaddr8"):
            return ct("string", length=50), "{c}::text", f"{base} converted to text"
        return ct("other", native=ft), "{c}::text", f"type {ft} has no portable equivalent; copied as text"

    def introspect(self):
        s = (self.schema,)
        model = {"tables": [], "views": [], "routines": [], "triggers": [], "sequences": []}
        enums = {}
        for oid, label in self.query("SELECT e.enumtypid, e.enumlabel FROM pg_enum e ORDER BY e.enumtypid, e.enumsortorder"):
            enums.setdefault(oid, []).append(label)
        tables = {}
        for name, comment in self.query(
                "SELECT c.relname, obj_description(c.oid,'pg_class') FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace "
                "WHERE n.nspname=%s AND c.relkind IN ('r','p') AND NOT c.relispartition ORDER BY 1", s):
            tables[name] = {"name": name, "comment": comment, "columns": [], "primary_key": None, "unique": [], "checks": [],
                            "indexes": [], "foreign_keys": [], "notes": []}
        for (tname, cname, ft, typtype, typcat, basetype, notnull, dflt, ident, gen, comment, typoid) in self.query("""
                SELECT c.relname, a.attname, format_type(a.atttypid,a.atttypmod), t.typtype, t.typcategory,
                       CASE WHEN t.typtype='d' THEN format_type(t.typbasetype, t.typtypmod) END,
                       a.attnotnull, pg_get_expr(d.adbin,d.adrelid), a.attidentity, a.attgenerated,
                       col_description(c.oid,a.attnum), a.atttypid
                FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace
                JOIN pg_type t ON t.oid=a.atttypid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
                WHERE n.nspname=%s AND c.relkind IN ('r','p') AND a.attnum>0 AND NOT a.attisdropped
                ORDER BY c.relname, a.attnum""", s):
            if tname not in tables:
                continue
            c, read_expr, note = self._canonical(ft, typtype, typcat, basetype, enums.get(typoid))
            col = {"name": cname, "native_type": ft, "type": c, "nullable": not notnull, "comment": comment}
            if read_expr:
                col["read_expr"] = read_expr
            if note:
                col["note"] = note
            if gen == "s":
                col["computed"] = dflt
            elif dflt is not None:
                col["default"] = V.parse_default(dflt, "postgres", c["kind"])
                if col["default"] and col["default"]["kind"] == "sequence":
                    col["identity"] = {"start": 1, "increment": 1}
                    col["default"] = None
            if ident in ("a", "d"):
                col["identity"] = {"start": 1, "increment": 1}
            tables[tname]["columns"].append(col)
        for (tname, cname, ctype, cols, rtable, rschema, rcols, deltype, updtype, cdef) in self.query("""
                SELECT c.relname, con.conname, con.contype,
                  ARRAY(SELECT a.attname FROM unnest(con.conkey) WITH ORDINALITY k(n,o) JOIN pg_attribute a ON a.attrelid=con.conrelid AND a.attnum=k.n ORDER BY k.o),
                  fc.relname, fn.nspname,
                  ARRAY(SELECT a.attname FROM unnest(con.confkey) WITH ORDINALITY k(n,o) JOIN pg_attribute a ON a.attrelid=con.confrelid AND a.attnum=k.n ORDER BY k.o),
                  con.confdeltype, con.confupdtype, pg_get_constraintdef(con.oid)
                FROM pg_constraint con JOIN pg_class c ON c.oid=con.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
                LEFT JOIN pg_class fc ON fc.oid=con.confrelid LEFT JOIN pg_namespace fn ON fn.oid=fc.relnamespace
                WHERE n.nspname=%s AND con.contype IN ('p','u','f','c') ORDER BY c.relname, con.conname""", s):
            t = tables.get(tname)
            if not t:
                continue
            if ctype == "p":
                t["primary_key"] = {"name": cname, "columns": list(cols)}
            elif ctype == "u":
                t["unique"].append({"name": cname, "columns": list(cols)})
            elif ctype == "f":
                t["foreign_keys"].append({"name": cname, "columns": list(cols), "ref_schema": rschema, "ref_table": rtable,
                                          "ref_columns": list(rcols), "on_delete": ACT.get(deltype), "on_update": ACT.get(updtype)})
            elif ctype == "c":
                expr = re.sub(r"\s+NOT VALID$", "", cdef)
                expr = re.sub(r"^CHECK\s*", "", expr).strip()
                while expr.startswith("(") and expr.endswith(")") and V._balanced(expr[1:-1]):
                    expr = expr[1:-1].strip()
                t["checks"].append({"name": cname, "expression": expr})
        for (tname, iname, uniq, special, idef, cols, descs, constraint_backed, am, nkey) in self.query("""
                SELECT t.relname, i.relname, ix.indisunique, (ix.indexprs IS NOT NULL OR ix.indpred IS NOT NULL),
                  pg_get_indexdef(ix.indexrelid),
                  ARRAY(SELECT a.attname FROM unnest(ix.indkey::int2[]) WITH ORDINALITY k(n,o) LEFT JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=k.n ORDER BY k.o),
                  ARRAY(SELECT (ix.indoption[k.o-1] & 1)=1 FROM unnest(ix.indkey::int2[]) WITH ORDINALITY k(n,o) ORDER BY k.o),
                  EXISTS(SELECT 1 FROM pg_constraint c WHERE c.conindid=ix.indexrelid AND c.contype IN ('p','u','x')),
                  am.amname, ix.indnkeyatts
                FROM pg_index ix JOIN pg_class t ON t.oid=ix.indrelid JOIN pg_class i ON i.oid=ix.indexrelid
                JOIN pg_namespace n ON n.oid=t.relnamespace JOIN pg_am am ON am.oid=i.relam
                WHERE n.nspname=%s AND t.relkind IN ('r','p') ORDER BY t.relname, i.relname""", s):
            t = tables.get(tname)
            if not t or constraint_backed:
                continue
            if special or am != "btree" or any(c is None for c in cols[:nkey]):
                t["notes"].append(f"index {iname} skipped (expression/partial/{am} index): {idef}")
                continue
            t["indexes"].append({"name": iname, "unique": uniq,
                                 "columns": [{"name": c, "desc": bool(d)} for c, d in list(zip(cols, descs))[:nkey]]})
        model["tables"] = list(tables.values())
        for name, body, kind in self.query(
                "SELECT c.relname, pg_get_viewdef(c.oid, true), c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace "
                "WHERE n.nspname=%s AND c.relkind IN ('v','m') ORDER BY 1", s):
            model["views"].append({"name": name, "sql": body.strip().rstrip(";"), "materialized": kind == "m"})
        for name, kind, src, lang in self.query("""
                SELECT p.proname, p.prokind, pg_get_functiondef(p.oid), l.lanname
                FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
                WHERE n.nspname=%s AND p.prokind IN ('f','p') AND p.prorettype <> 'trigger'::regtype
                  AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid=p.oid AND d.deptype='e') ORDER BY 1""", s):
            model["routines"].append({"name": name, "kind": "procedure" if kind == "p" else "function", "source": src, "language": lang})
        for tname, name, tdef, fdef in self.query("""
                SELECT c.relname, t.tgname, pg_get_triggerdef(t.oid), pg_get_functiondef(t.tgfoid)
                FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
                WHERE n.nspname=%s AND NOT t.tgisinternal ORDER BY 1,2""", s):
            model["triggers"].append({"name": name, "table": tname, "source": f"{fdef.strip()};\n\n{tdef};"})
        for name, start, inc, last in self.query("""
                SELECT s.sequencename, s.start_value, s.increment_by, s.last_value FROM pg_sequences s
                WHERE s.schemaname=%s AND NOT EXISTS (
                  SELECT 1 FROM pg_depend d JOIN pg_class c ON c.oid=d.objid JOIN pg_namespace n ON n.oid=c.relnamespace
                  WHERE c.relname=s.sequencename AND n.nspname=s.schemaname AND d.deptype IN ('a','i'))""", s):
            model["sequences"].append({"name": name, "start": int(start), "increment": int(inc), "current": int(last) if last is not None else None})
        return model

    # ------------------------------------------------------------ types (target)
    def render_type(self, c):
        k = c["kind"]
        if k == "bool":
            return "boolean", c, None
        if k in ("int16", "int32", "int64"):
            if c.get("unsigned"):
                up = {"int16": "int32", "int32": "int64"}.get(k)
                if up:
                    return {"int32": "integer", "int64": "bigint"}[up], ct(up), None
                return "numeric(20,0)", ct("decimal", precision=20, scale=0), "unsigned bigint stored as numeric(20,0)"
            return {"int16": "smallint", "int32": "integer", "int64": "bigint"}[k], c, None
        if k == "decimal":
            if c.get("precision") is None:
                return "numeric", c, None
            p = min(c["precision"], 1000)
            return f"numeric({p},{c.get('scale') or 0})", c, None
        if k == "float32":
            return "real", c, None
        if k == "float64":
            return "double precision", c, None
        if k == "string":
            n = c.get("length")
            if n is None:
                return "text", c, None
            if c.get("fixed"):
                return f"char({n})", c, None
            return f"varchar({n})", c, None
        if k == "text":
            return "text", c, None
        if k in ("binary", "blob"):
            return "bytea", c, None
        if k == "date":
            return "date", c, None
        if k == "time":
            return f"time({min(c.get('precision', 6), 6)})", ct("time", precision=min(c.get("precision", 6), 6)), None
        if k == "timestamp":
            p = min(c.get("precision", 6), 6)
            return f"timestamp({p})", ct("timestamp", precision=p), None
        if k == "timestamptz":
            p = min(c.get("precision", 6), 6)
            return f"timestamptz({p})", ct("timestamptz", precision=p), None
        if k == "interval":
            return "interval", c, None
        if k == "uuid":
            return "uuid", c, None
        if k == "json":
            return "jsonb", c, None
        if k == "xml":
            return "xml", c, None
        if k == "enum":
            n = max([len(v) for v in c.get("values") or []] + [1])
            return f"varchar({n})", c, "enum -> varchar + CHECK constraint"
        return "text", ct("text"), f"{c.get('native')} has no equivalent; stored as text"

    def uuid_sql(self):
        return "gen_random_uuid()"

    def typed_literal(self, s, c):
        return s

    def reset_identity(self, tm, col, next_value):
        return [f"SELECT setval(pg_get_serial_sequence('{self.qt(tm['target'])}', '{col}'), {next_value}, false)"]

    def select_expr(self, qc, c):
        k = c["kind"]
        if k in ("json", "interval", "xml", "other"):
            return f"{qc}::text"
        return qc

    def read_fix(self, c):
        if c["kind"] in ("binary", "blob"):
            return lambda v: bytes(v)
        return None

    def write_fix(self, c):
        if c["kind"] in ("string", "text", "enum", "json", "xml", "other"):
            return lambda v: v.replace("\x00", "") if isinstance(v, str) else v
        return None

    def insert_rows(self, table, colnames, rows, cts):
        cols = ", ".join(self.q(c) for c in colnames)
        with self.conn.cursor() as cur:
            with cur.copy(f"COPY {self.qt(table)} ({cols}) FROM STDIN") as cp:
                for r in rows:
                    cp.write_row(r)
        self.commit()

    def iter_batches(self, sql, batch):
        with self.conn.cursor(name="migratedb_reader") as cur:
            cur.itersize = batch
            cur.execute(sql)
            while True:
                rows = cur.fetchmany(batch)
                if not rows:
                    break
                yield rows
        self.commit()

    def probe_integer(self, table, col, schema=None):
        qc = self.q(col)
        r = self.query_one(f"SELECT SUM(CASE WHEN {qc} <> trunc({qc}) THEN 1 ELSE 0 END), MAX(ABS({qc})) FROM {self.qt(table, schema)}")
        return int(r[0] or 0), r[1]
