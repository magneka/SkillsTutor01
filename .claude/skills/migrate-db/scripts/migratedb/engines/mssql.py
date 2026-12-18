import datetime as dt
import decimal
import re
import uuid

from .. import values as V
from ..values import ct
from .base import Engine, need

ACT = {"NO_ACTION": "NO ACTION", "CASCADE": "CASCADE", "SET_NULL": "SET NULL", "SET_DEFAULT": "SET DEFAULT"}


class MSSQL(Engine):
    name = "mssql"
    sqlglot_dialect = "tsql"
    ident_case = "preserve"
    max_ident = 128
    key_string_max = 450
    paramstyle = "format"
    case_insensitive_default = True
    unique_allows_multiple_nulls = False

    def connect(self):
        pymssql = need("pymssql", "pymssql")
        i = self.info
        self.conn = pymssql.connect(server=i.host, port=str(i.port), user=i.user, password=i.password, database=i.database,
                                    login_timeout=15, tds_version=i.params.get("tds_version", "7.4"), autocommit=False)
        self.schema = self.schema or "dbo"
        self.version = self.query_one("SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(50))")[0]
        self.major = int(self.version.split(".")[0])

    def q(self, name):
        return "[" + str(name).replace("]", "]]") + "]"

    def server_info(self):
        coll = self.query_one("SELECT CAST(DATABASEPROPERTYEX(DB_NAME(), 'Collation') AS nvarchar(200))")[0]
        return {"version": self.version, "collation": coll, "case_insensitive": "_CI_" in (coll or "")}

    def list_tables(self):
        return [r[0] for r in self.query("SELECT t.name FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id WHERE s.name=%s AND t.is_ms_shipped=0 ORDER BY 1", (self.schema,))]

    def ensure_schema_sql(self):
        if self.schema.lower() == "dbo":
            return []
        lit = self.schema.replace("'", "''")
        return [f"IF SCHEMA_ID(N'{lit}') IS NULL EXEC(N'CREATE SCHEMA {self.q(self.schema).replace(chr(39), chr(39) * 2)}')"]

    # ------------------------------------------------------------ introspection
    def _canonical(self, tname, maxlen, prec, scale):
        t = tname.lower()
        if t == "bit":
            return ct("bool"), None, None
        if t in ("tinyint", "smallint"):
            return ct("int16"), None, None
        if t == "int":
            return ct("int32"), None, None
        if t == "bigint":
            return ct("int64"), None, None
        if t in ("decimal", "numeric"):
            return ct("decimal", precision=prec, scale=scale), None, None
        if t == "money":
            return ct("decimal", precision=19, scale=4), None, None
        if t == "smallmoney":
            return ct("decimal", precision=10, scale=4), None, None
        if t == "real":
            return ct("float32"), None, None
        if t == "float":
            return ct("float32" if prec and prec <= 24 else "float64"), None, None
        if t in ("char", "varchar"):
            if maxlen == -1:
                return ct("text"), None, None
            return ct("string", length=maxlen, fixed=t == "char"), None, None
        if t in ("nchar", "nvarchar", "sysname"):
            if maxlen == -1:
                return ct("text"), None, None
            return ct("string", length=maxlen // 2, fixed=t == "nchar", unicode=True), None, None
        if t in ("text", "ntext"):
            return ct("text"), None, None
        if t in ("binary", "varbinary"):
            if maxlen == -1:
                return ct("blob"), None, None
            return ct("binary", length=maxlen, fixed=t == "binary"), None, None
        if t == "image":
            return ct("blob"), None, None
        if t == "date":
            return ct("date"), None, None
        if t == "time":
            return ct("time", precision=min(scale, 6)), None, ("time(7): 100ns digit dropped" if scale == 7 else None)
        if t == "datetime":
            return ct("timestamp", precision=3), None, None
        if t == "smalldatetime":
            return ct("timestamp", precision=0), None, None
        if t == "datetime2":
            return ct("timestamp", precision=min(scale, 6)), None, ("datetime2(7): 100ns digit dropped" if scale == 7 else None)
        if t == "datetimeoffset":
            return ct("timestamptz", precision=min(scale, 6)), "CONVERT(datetime2(7), SWITCHOFFSET({c}, '+00:00'))", None
        if t == "uniqueidentifier":
            return ct("uuid"), None, None
        if t == "xml":
            return ct("xml"), "CONVERT(nvarchar(max), {c})", None
        if t in ("timestamp", "rowversion"):
            return ct("binary", length=8, fixed=True), None, "rowversion copied as binary(8); it is no longer maintained automatically"
        if t in ("hierarchyid", "geography", "geometry"):
            return ct("other", native=t), "{c}.ToString()", f"{t} copied as text"
        if t == "sql_variant":
            return ct("other", native=t), "CONVERT(nvarchar(4000), {c})", "sql_variant copied as text"
        return ct("other", native=t), "CONVERT(nvarchar(max), {c})", f"type {t} copied as text"

    def introspect(self):
        s = (self.schema,)
        model = {"tables": [], "views": [], "routines": [], "triggers": [], "sequences": []}
        tables = {}
        for name, comment in self.query("""SELECT t.name, CAST(ep.value AS nvarchar(4000)) FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id
                LEFT JOIN sys.extended_properties ep ON ep.major_id=t.object_id AND ep.minor_id=0 AND ep.class=1 AND ep.name='MS_Description'
                WHERE s.name=%s AND t.is_ms_shipped=0 ORDER BY 1""", s):
            tables[name] = {"name": name, "comment": comment, "columns": [], "primary_key": None, "unique": [], "checks": [],
                            "indexes": [], "foreign_keys": [], "notes": []}
        for row in self.query("""SELECT t.name, c.name, COALESCE(TYPE_NAME(c.system_type_id), TYPE_NAME(c.user_type_id)), TYPE_NAME(c.user_type_id), c.max_length, c.precision, c.scale,
                c.is_nullable, c.is_identity, OBJECT_DEFINITION(c.default_object_id), cc.definition, CAST(ep.value AS nvarchar(4000)),
                CAST(IDENT_SEED(QUOTENAME(s.name)+'.'+QUOTENAME(t.name)) AS bigint), CAST(IDENT_INCR(QUOTENAME(s.name)+'.'+QUOTENAME(t.name)) AS bigint)
                FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id JOIN sys.schemas s ON s.schema_id=t.schema_id
                LEFT JOIN sys.computed_columns cc ON cc.object_id=c.object_id AND cc.column_id=c.column_id
                LEFT JOIN sys.extended_properties ep ON ep.major_id=c.object_id AND ep.minor_id=c.column_id AND ep.class=1 AND ep.name='MS_Description'
                WHERE s.name=%s AND t.is_ms_shipped=0 ORDER BY t.name, c.column_id""", s):
            tname, cname, systype, usertype, maxlen, prec, scale, nullable, is_ident, dflt, computed, comment, seed, incr = row
            if tname not in tables:
                continue
            if usertype in ("timestamp", "rowversion") or systype in ("timestamp",):
                systype = "timestamp"
            c, read_expr, note = self._canonical(systype, maxlen, prec, scale)
            native = usertype if usertype == systype else f"{usertype} ({systype})"
            if systype in ("varchar", "nvarchar", "char", "nchar", "varbinary", "binary"):
                native += f"({'max' if maxlen == -1 else (maxlen // 2 if systype.startswith('n') else maxlen)})"
            elif systype in ("decimal", "numeric"):
                native += f"({prec},{scale})"
            col = {"name": cname, "native_type": native, "type": c, "nullable": bool(nullable), "comment": comment}
            if read_expr:
                col["read_expr"] = read_expr
            if note:
                col["note"] = note
            if computed:
                col["computed"] = computed
            elif dflt:
                col["default"] = V.parse_default(dflt, "mssql", c["kind"])
            if is_ident:
                col["identity"] = {"start": int(seed or 1), "increment": int(incr or 1)}
            tables[tname]["columns"].append(col)
        keys = {}
        for tname, kname, ktype, col in self.query("""SELECT t.name, kc.name, kc.type, c.name FROM sys.key_constraints kc
                JOIN sys.tables t ON t.object_id=kc.parent_object_id JOIN sys.schemas s ON s.schema_id=t.schema_id
                JOIN sys.index_columns ic ON ic.object_id=kc.parent_object_id AND ic.index_id=kc.unique_index_id
                JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
                WHERE s.name=%s ORDER BY t.name, kc.name, ic.key_ordinal""", s):
            keys.setdefault((tname, kname, ktype.strip()), []).append(col)
        for (tname, kname, ktype), cols in keys.items():
            if tname not in tables:
                continue
            if ktype == "PK":
                tables[tname]["primary_key"] = {"name": kname, "columns": cols}
            else:
                tables[tname]["unique"].append({"name": kname, "columns": cols})
        fks = {}
        for tname, fkname, pcol, rtable, rschema, rcol, dele, upd in self.query("""SELECT t.name, fk.name, pc.name, rt.name, rs.name, rc.name,
                fk.delete_referential_action_desc, fk.update_referential_action_desc
                FROM sys.foreign_keys fk JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id=fk.object_id
                JOIN sys.tables t ON t.object_id=fk.parent_object_id JOIN sys.schemas s ON s.schema_id=t.schema_id
                JOIN sys.columns pc ON pc.object_id=fkc.parent_object_id AND pc.column_id=fkc.parent_column_id
                JOIN sys.tables rt ON rt.object_id=fk.referenced_object_id JOIN sys.schemas rs ON rs.schema_id=rt.schema_id
                JOIN sys.columns rc ON rc.object_id=fkc.referenced_object_id AND rc.column_id=fkc.referenced_column_id
                WHERE s.name=%s ORDER BY t.name, fk.name, fkc.constraint_column_id""", s):
            d = fks.setdefault((tname, fkname), {"name": fkname, "columns": [], "ref_schema": rschema, "ref_table": rtable, "ref_columns": [],
                                                 "on_delete": ACT.get(dele, "NO ACTION"), "on_update": ACT.get(upd, "NO ACTION")})
            d["columns"].append(pcol)
            d["ref_columns"].append(rcol)
        for (tname, _), d in fks.items():
            if tname in tables:
                tables[tname]["foreign_keys"].append(d)
        for tname, cname, definition in self.query("""SELECT t.name, cc.name, cc.definition FROM sys.check_constraints cc
                JOIN sys.tables t ON t.object_id=cc.parent_object_id JOIN sys.schemas s ON s.schema_id=t.schema_id WHERE s.name=%s ORDER BY 1,2""", s):
            if tname in tables:
                expr = definition.strip()
                while expr.startswith("(") and expr.endswith(")") and V._balanced(expr[1:-1]):
                    expr = expr[1:-1].strip()
                tables[tname]["checks"].append({"name": cname, "expression": expr})
        idx = {}
        for tname, iname, uniq, filt, col, desc, included in self.query("""SELECT t.name, i.name, i.is_unique, i.has_filter, c.name, ic.is_descending_key, ic.is_included_column
                FROM sys.indexes i JOIN sys.tables t ON t.object_id=i.object_id JOIN sys.schemas s ON s.schema_id=t.schema_id
                JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
                JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
                WHERE s.name=%s AND i.is_primary_key=0 AND i.is_unique_constraint=0 AND i.type IN (1,2) AND i.is_hypothetical=0
                ORDER BY t.name, i.name, ic.key_ordinal""", s):
            if tname not in tables:
                continue
            d = idx.setdefault((tname, iname), {"name": iname, "unique": bool(uniq), "columns": [], "filtered": bool(filt), "included": []})
            if included:
                d["included"].append(col)
            else:
                d["columns"].append({"name": col, "desc": bool(desc)})
        for (tname, iname), d in idx.items():
            if d.pop("filtered"):
                tables[tname]["notes"].append(f"index {iname} skipped (filtered index)")
                continue
            inc = d.pop("included")
            if inc:
                tables[tname]["notes"].append(f"index {iname}: INCLUDE ({', '.join(inc)}) dropped")
            tables[tname]["indexes"].append(d)
        model["tables"] = list(tables.values())
        for name, definition in self.query("""SELECT v.name, m.definition FROM sys.views v JOIN sys.schemas s ON s.schema_id=v.schema_id
                JOIN sys.sql_modules m ON m.object_id=v.object_id WHERE s.name=%s ORDER BY 1""", s):
            body = re.sub(r"^\s*CREATE\s+(OR\s+ALTER\s+)?VIEW\s+.+?\s+AS\s+", "", definition or "", count=1, flags=re.I | re.S)
            model["views"].append({"name": name, "sql": body.strip().rstrip(";")})
        for name, otype, definition in self.query("""SELECT o.name, o.type, m.definition FROM sys.objects o JOIN sys.schemas s ON s.schema_id=o.schema_id
                JOIN sys.sql_modules m ON m.object_id=o.object_id WHERE s.name=%s AND o.type IN ('P','FN','IF','TF') AND o.is_ms_shipped=0 ORDER BY 1""", s):
            model["routines"].append({"name": name, "kind": "procedure" if otype.strip() == "P" else "function", "source": definition, "language": "tsql"})
        for tname, name, definition in self.query("""SELECT t.name, tr.name, m.definition FROM sys.triggers tr JOIN sys.tables t ON t.object_id=tr.parent_id
                JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.sql_modules m ON m.object_id=tr.object_id WHERE s.name=%s ORDER BY 1,2""", s):
            model["triggers"].append({"name": name, "table": tname, "source": definition})
        for name, start, inc, cur in self.query("""SELECT seq.name, CAST(seq.start_value AS bigint), CAST(seq.increment AS bigint), CAST(seq.current_value AS bigint)
                FROM sys.sequences seq JOIN sys.schemas s ON s.schema_id=seq.schema_id WHERE s.name=%s""", s):
            model["sequences"].append({"name": name, "start": int(start), "increment": int(inc), "current": int(cur) if cur is not None else None})
        return model

    # ------------------------------------------------------------ types (target)
    def render_type(self, c):
        k = c["kind"]
        if k == "bool":
            return "bit", c, None
        if k in ("int16", "int32", "int64"):
            if c.get("unsigned"):
                up = {"int16": "int32", "int32": "int64"}.get(k)
                if up:
                    return {"int32": "int", "int64": "bigint"}[up], ct(up), None
                return "decimal(20,0)", ct("decimal", precision=20, scale=0), "unsigned bigint stored as decimal(20,0)"
            return {"int16": "smallint", "int32": "int", "int64": "bigint"}[k], c, None
        if k == "decimal":
            p, s = c.get("precision"), c.get("scale") or 0
            if p is None:
                return "decimal(38,10)", ct("decimal", precision=38, scale=10), "unbounded numeric -> decimal(38,10); check max precision/scale in the data"
            if p > 38:
                return f"decimal(38,{min(s, 38)})", ct("decimal", precision=38, scale=min(s, 38)), f"decimal({p},{s}) exceeds 38 digits"
            return f"decimal({p},{s})", c, None
        if k == "float32":
            return "real", c, None
        if k == "float64":
            return "float", c, None
        if k == "string":
            n = c.get("length")
            if n is None or n > 4000:
                return "nvarchar(max)", ct("text"), None
            if c.get("fixed"):
                return f"nchar({n})", c, None
            return f"nvarchar({n})", c, None
        if k == "text":
            return "nvarchar(max)", c, None
        if k == "binary":
            n = c.get("length")
            if n is not None and n <= 8000:
                return (f"binary({n})" if c.get("fixed") else f"varbinary({n})"), c, None
            return "varbinary(max)", ct("blob"), None
        if k == "blob":
            return "varbinary(max)", c, None
        if k == "date":
            return "date", c, None
        if k == "time":
            p = min(c.get("precision", 6), 7)
            return f"time({p})", c, None
        if k == "timestamp":
            p = min(c.get("precision", 6), 7)
            return f"datetime2({p})", c, None
        if k == "timestamptz":
            p = min(c.get("precision", 6), 7)
            return f"datetimeoffset({p})", c, None
        if k == "interval":
            return "nvarchar(64)", ct("string", length=64), "interval stored as text"
        if k == "uuid":
            return "uniqueidentifier", c, None
        if k == "json":
            return "nvarchar(max)", c, "json stored as nvarchar(max)"
        if k == "xml":
            return "xml", c, None
        if k == "enum":
            n = max([len(v) for v in c.get("values") or []] + [1])
            return f"nvarchar({n})", c, "enum -> nvarchar + CHECK constraint"
        return "nvarchar(max)", ct("text"), f"{c.get('native')} has no equivalent; stored as text"

    def bool_literal(self, v):
        return "1" if v else "0"

    def typed_literal(self, s, c):
        return "N" + s if c["kind"] in ("string", "text", "enum", "json", "xml") else s

    def now_sql(self, c):
        return "SYSDATETIMEOFFSET()" if c["kind"] == "timestamptz" else "SYSDATETIME()"

    def today_sql(self):
        return "CAST(GETDATE() AS date)"

    def uuid_sql(self):
        return "NEWID()"

    def identity_clause(self, col):
        idn = col.get("identity") or {}
        return f" IDENTITY({idn.get('start', 1)},{idn.get('increment', 1)})"

    def fk_action_supported(self, which, action):
        if action == "RESTRICT":
            return "NO ACTION"  # T-SQL has no RESTRICT; NO ACTION behaves the same (checked at statement end)
        return None

    def unique_index_nullable(self, tm, u):
        where = " AND ".join(f"{self.q(c)} IS NOT NULL" for c in u["columns"])
        return [f"CREATE UNIQUE INDEX {self.q(u['name'])} ON {self.qt(tm['target'])} ({self.cols(u['columns'])}) WHERE {where}"]

    def comment_table(self, tm, text):
        return [f"EXEC sp_addextendedproperty N'MS_Description', {self.literal(text, {'kind': 'text'})}, N'SCHEMA', N'{self.schema}', N'TABLE', N'{tm['target']}'"]

    def comment_column(self, tm, col, text):
        return [f"EXEC sp_addextendedproperty N'MS_Description', {self.literal(text, {'kind': 'text'})}, N'SCHEMA', N'{self.schema}', N'TABLE', N'{tm['target']}', N'COLUMN', N'{col}'"]

    def reset_identity(self, tm, col, next_value):
        return [f"DBCC CHECKIDENT ('{self.qt(tm['target'])}', RESEED, {next_value - 1})"]

    def select_expr(self, qc, c):
        if c["kind"] == "timestamptz":
            return f"CONVERT(datetime2(7), SWITCHOFFSET({qc}, '+00:00'))"
        if c["kind"] == "xml":
            return f"CONVERT(nvarchar(max), {qc})"
        return qc

    def read_fix(self, c):
        if c["kind"] == "uuid":
            return lambda v: str(v).lower() if isinstance(v, uuid.UUID) else v
        return None

    def write_fix(self, c):
        k = c["kind"]
        if k in ("timestamp",):
            return lambda v: v.isoformat(sep=" ", timespec="microseconds")
        if k == "timestamptz":
            return lambda v: v.astimezone(dt.timezone.utc).isoformat(sep=" ", timespec="microseconds")
        if k in ("date", "time"):
            return lambda v: v.isoformat()
        if k == "bool":
            return lambda v: 1 if v else 0
        if k == "decimal":
            return lambda v: format(v, "f")
        return None

    def begin_load(self, tm):
        if tm.get("_identity_col"):
            self.execute(f"SET IDENTITY_INSERT {self.qt(tm['target'])} ON")

    def end_load(self, tm):
        if tm.get("_identity_col"):
            self.execute(f"SET IDENTITY_INSERT {self.qt(tm['target'])} OFF")
        self.commit()

    def insert_rows(self, table, colnames, rows, cts):
        # pymssql substitutes parameters client-side, so multi-row VALUES (max 1000 rows) is much faster than executemany.
        cols = ", ".join(self.q(c) for c in colnames)
        one = "(" + ", ".join(["%s"] * len(colnames)) + ")"
        cur = self.conn.cursor()
        try:
            for i in range(0, len(rows), 500):
                chunk = rows[i:i + 500]
                sql = f"INSERT INTO {self.qt(table)} ({cols}) VALUES " + ", ".join([one] * len(chunk))
                cur.execute(sql, tuple(v for r in chunk for v in r))
        finally:
            cur.close()
        self.commit()

    def length_fn(self, qc):
        return f"LEN({qc})"

    def probe_integer(self, table, col, schema=None):
        qc = self.q(col)
        r = self.query_one(f"SELECT SUM(CASE WHEN {qc} <> FLOOR({qc}) THEN 1 ELSE 0 END), MAX(ABS({qc})) FROM {self.qt(table, schema)}")
        return int(r[0] or 0), r[1]

    def probe_case_duplicates(self, table, cols, schema=None):
        return 0  # source is already case-insensitive

    def count(self, table, schema=None):
        return int(self.query_one(f"SELECT COUNT_BIG(*) FROM {self.qt(table, schema)}")[0])
