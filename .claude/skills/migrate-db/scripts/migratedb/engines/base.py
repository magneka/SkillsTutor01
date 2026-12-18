"""Engine base class. Each engine module implements introspection, type rendering and data I/O for one database."""
import datetime as dt
import decimal

from .. import values as V
from ..util import Fatal

FK_ACTIONS = ("NO ACTION", "RESTRICT", "CASCADE", "SET NULL", "SET DEFAULT")


class Engine:
    name = "?"
    sqlglot_dialect = ""          # sqlglot dialect name ('' = generic ANSI)
    ident_case = "preserve"       # unquoted identifier folding: lower | upper | preserve
    max_ident = 128
    key_string_max = None         # longest string (chars) usable in a PK/unique/index key; None = no limit
    paramstyle = "qmark"          # qmark (?), format (%s), numeric (:1)
    supports_sequences = True
    supports_alter_constraints = True   # False for sqlite: constraints must be inline in CREATE TABLE
    case_insensitive_default = False    # default collation compares case-insensitively
    unique_allows_multiple_nulls = True

    def __init__(self, info):
        self.info = info
        self.conn = None
        self.schema = info.schema or ""
        self.version = ""
        self.major = 0

    # ------------------------------------------------------------ connection
    def connect(self):
        raise NotImplementedError

    def close(self):
        if self.conn is not None:
            try:
                self.conn.close()
            except Exception:
                pass
            self.conn = None

    def query(self, sql, params=None):
        cur = self.conn.cursor()
        try:
            cur.execute(sql, params) if params is not None else cur.execute(sql)
            return [tuple(r) for r in cur.fetchall()] if cur.description else []
        finally:
            cur.close()

    def query_one(self, sql, params=None):
        rows = self.query(sql, params)
        return rows[0] if rows else None

    def execute(self, sql, params=None):
        cur = self.conn.cursor()
        try:
            cur.execute(sql, params) if params is not None else cur.execute(sql)
        finally:
            cur.close()

    def commit(self):
        self.conn.commit()

    def rollback(self):
        try:
            self.conn.rollback()
        except Exception:
            pass

    def run(self, sql):
        """Execute one DDL/DML statement and commit."""
        try:
            self.execute(sql)
            self.commit()
        except Exception:
            self.rollback()
            raise

    # ------------------------------------------------------------ naming
    def q(self, name):
        return '"' + str(name).replace('"', '""') + '"'

    def qt(self, table, schema=None):
        s = self.schema if schema is None else schema
        return f"{self.q(s)}.{self.q(table)}" if s else self.q(table)

    def ph(self, i):
        return {"qmark": "?", "format": "%s", "numeric": f":{i + 1}"}[self.paramstyle]

    # ------------------------------------------------------------ info
    def server_info(self):
        """Dict with version, charset, collation notes for preflight."""
        return {"version": self.version}

    def list_tables(self):
        raise NotImplementedError

    def introspect(self):
        raise NotImplementedError

    def can_create(self):
        """Try to create and drop a probe table in the target schema. Returns (ok, error)."""
        t = self.qt("migratedb_probe")
        try:
            self.run(f"CREATE TABLE {t} (id INTEGER)")
            self.run(f"DROP TABLE {t}")
            return True, None
        except Exception as e:  # noqa
            self.rollback()
            return False, str(e).strip().splitlines()[0][:300]

    def ensure_schema_sql(self):
        return []

    # ------------------------------------------------------------ type rendering (target side)
    def render_type(self, ct):
        """-> (sql, effective_ct, note). effective_ct is what the target column really holds."""
        raise NotImplementedError

    def bool_literal(self, v):
        return "TRUE" if v else "FALSE"

    def literal(self, v, ct):
        k = ct["kind"]
        if v is None:
            return "NULL"
        if k == "bool":
            if isinstance(v, str):
                v = v.strip().lower() in ("1", "t", "true", "y", "yes")
            return self.bool_literal(bool(v))
        if k in V.INT_KINDS or k in ("decimal", "float32", "float64"):
            if isinstance(v, bool):
                return "1" if v else "0"
            if isinstance(v, (int, decimal.Decimal, float)):
                return str(v)
            n = V._num(str(v).strip())
            if n is None:
                return None
            return str(n)
        if isinstance(v, bool):
            v = "1" if v else "0"
        s = "'" + str(v).replace("'", "''") + "'"
        return self.typed_literal(s, ct)

    def typed_literal(self, s, ct):
        return s

    def now_sql(self, ct):
        return "CURRENT_TIMESTAMP"

    def today_sql(self):
        return "CURRENT_DATE"

    def uuid_sql(self):
        return None

    def default_sql(self, d, ct, same_family=False):
        """Render a parsed default for a target column. -> (sql or None, note or None)."""
        if not d:
            return None, None
        k = d.get("kind")
        if k == "literal":
            s = self.literal(d.get("value"), ct)
            if s is None:
                return None, f"default {d.get('raw')!r} dropped (not a valid {ct['kind']} literal)"
            return self.wrap_default(s, ct), None
        if k == "now":
            if ct["kind"] == "date":
                return self.wrap_default(self.today_sql(), ct), None
            if ct["kind"] in ("timestamp", "timestamptz"):
                return self.wrap_default(self.now_sql(ct), ct), None
            return None, f"default {d.get('raw')} dropped (current timestamp on a {ct['kind']} column)"
        if k == "today":
            if ct["kind"] in ("date", "timestamp", "timestamptz"):
                return self.wrap_default(self.today_sql(), ct), None
            return None, f"default {d.get('raw')} dropped"
        if k == "uuid":
            s = self.uuid_sql()
            if s:
                return self.wrap_default(s, ct), None
            return None, f"default {d.get('raw')} dropped: {self.name} has no built-in UUID generator; generate ids in the application"
        if k == "sequence":
            return None, None
        if k == "expr":
            if same_family:
                return self.wrap_default(d["raw"], ct), "default expression copied verbatim (same SQL family)"
            return None, f"default expression {d.get('raw')!r} not translated - add it by hand if needed"
        return None, None

    def wrap_default(self, s, ct):
        return s

    # ------------------------------------------------------------ DDL
    def identity_clause(self, col):
        return " GENERATED BY DEFAULT AS IDENTITY"

    def column_def(self, col, tm):
        s = f"{self.q(col['target'])} {col['target_type']}"
        if col.get("identity") and tm.get("_identity_col") == col["target"]:
            s += self.identity_clause(col)
        if col.get("default_sql") is not None and not col.get("identity"):
            s += f" DEFAULT {col['default_sql']}"
        if not col["nullable"]:
            s += " NOT NULL"
        return s

    def create_table(self, tm):
        cols = [c for c in tm["columns"] if not c.get("skip")]
        lines = [self.column_def(c, tm) for c in cols]
        pk = tm.get("primary_key")
        if pk and not tm.get("_pk_inline"):
            lines.append(f"CONSTRAINT {self.q(pk['name'])} PRIMARY KEY ({self.cols(pk['columns'])})")
        lines += self.extra_table_lines(tm)
        return [f"CREATE TABLE {self.qt(tm['target'])} (\n  " + ",\n  ".join(lines) + "\n)" + self.table_options(tm)]

    def extra_table_lines(self, tm):
        return []

    def table_options(self, tm):
        return ""

    def cols(self, names):
        return ", ".join(self.q(n) for n in names)

    def add_unique(self, tm, u):
        if not self.unique_allows_multiple_nulls and u.get("nullable"):
            return self.unique_index_nullable(tm, u)
        return [f"ALTER TABLE {self.qt(tm['target'])} ADD CONSTRAINT {self.q(u['name'])} UNIQUE ({self.cols(u['columns'])})"]

    def unique_index_nullable(self, tm, u):
        raise NotImplementedError

    def add_check(self, tm, ck):
        return [f"ALTER TABLE {self.qt(tm['target'])} ADD CONSTRAINT {self.q(ck['name'])} CHECK ({ck['expression']})"]

    def create_index(self, tm, ix):
        cols = ", ".join(self.q(c["name"]) + (" DESC" if c.get("desc") else "") for c in ix["columns"])
        uq = "UNIQUE " if ix.get("unique") else ""
        return [f"CREATE {uq}INDEX {self.q(ix['name'])} ON {self.qt(tm['target'])} ({cols})"]

    def fk_actions(self, fk):
        s = ""
        if fk.get("on_delete") and fk["on_delete"] not in ("NO ACTION",):
            s += f" ON DELETE {fk['on_delete']}"
        if fk.get("on_update") and fk["on_update"] not in ("NO ACTION",):
            s += f" ON UPDATE {fk['on_update']}"
        return s

    def add_fk(self, tm, fk):
        return [f"ALTER TABLE {self.qt(tm['target'])} ADD CONSTRAINT {self.q(fk['name'])} FOREIGN KEY ({self.cols(fk['columns'])}) "
                f"REFERENCES {self.qt(fk['ref_table'])} ({self.cols(fk['ref_columns'])}){self.fk_actions(fk)}"]

    def fk_action_supported(self, which, action):
        """-> replacement action or None if fine. Overridden per engine."""
        return None

    def create_sequence(self, seq):
        return [f"CREATE SEQUENCE {self.qt(seq['target'])} START WITH {seq['start']} INCREMENT BY {seq['increment']}"]

    def comment_table(self, tm, text):
        return [f"COMMENT ON TABLE {self.qt(tm['target'])} IS {self.literal(text, {'kind': 'text'})}"]

    def comment_column(self, tm, col, text):
        return [f"COMMENT ON COLUMN {self.qt(tm['target'])}.{self.q(col)} IS {self.literal(text, {'kind': 'text'})}"]

    def drop_table(self, name):
        return [f"DROP TABLE {self.qt(name)}"]

    def reset_identity(self, tm, col, next_value):
        raise NotImplementedError

    def view_sql(self, name, body):
        return f"CREATE VIEW {self.qt(name)} AS\n{body}"

    def table_exists(self, name):
        return name.lower() in {t.lower() for t in self.list_tables()}

    # ------------------------------------------------------------ data
    def select_expr(self, qcol, ct):
        """Expression used to read a column (target side / no hint)."""
        return qcol

    def select_sql(self, table, cols, schema=None):
        """cols: list of (name, ct, read_expr_template|None)."""
        exprs = []
        for name, ct, tmpl in cols:
            qc = self.q(name)
            exprs.append(tmpl.replace("{c}", qc) if tmpl else self.select_expr(qc, ct))
        return f"SELECT {', '.join(exprs)} FROM {self.qt(table, schema)}"

    def iter_batches(self, sql, batch):
        cur = self.conn.cursor()
        try:
            cur.arraysize = batch
        except Exception:
            pass
        cur.execute(sql)
        try:
            while True:
                rows = cur.fetchmany(batch)
                if not rows:
                    break
                yield rows
        finally:
            cur.close()

    def read_fix(self, ct):
        """Driver value -> plain python value (before coerce). None = identity."""
        return None

    def write_fix(self, ct):
        """Canonical python value -> value the driver accepts for this target column. None = identity."""
        return None

    def begin_load(self, tm):
        pass

    def end_load(self, tm):
        pass

    def insert_sql(self, table, colnames):
        cols = ", ".join(self.q(c) for c in colnames)
        marks = ", ".join(self.ph(i) for i in range(len(colnames)))
        return f"INSERT INTO {self.qt(table)} ({cols}) VALUES ({marks})"

    def insert_rows(self, table, colnames, rows, cts):
        cur = self.conn.cursor()
        try:
            cur.executemany(self.insert_sql(table, colnames), rows)
        finally:
            cur.close()
        self.commit()

    def truncate(self, table):
        try:
            self.run(f"TRUNCATE TABLE {self.qt(table)}")
        except Exception:
            self.rollback()
            self.run(f"DELETE FROM {self.qt(table)}")

    def count(self, table, schema=None):
        return int(self.query_one(f"SELECT COUNT(*) FROM {self.qt(table, schema)}")[0])

    def max_value(self, table, col):
        r = self.query_one(f"SELECT MAX({self.q(col)}) FROM {self.qt(table)}")
        return None if r is None or r[0] is None else int(r[0])

    # ------------------------------------------------------------ probes (source side, read-only)
    def length_fn(self, qcol):
        return f"LENGTH({qcol})"

    def probe_integer(self, table, col, schema=None):
        """-> (non_integer_count, max_abs) for an unbounded numeric column."""
        qc = self.q(col)
        r = self.query_one(f"SELECT SUM(CASE WHEN {qc} <> FLOOR({qc}) THEN 1 ELSE 0 END), MAX(ABS({qc})) FROM {self.qt(table, schema)}")
        return int(r[0] or 0), (decimal.Decimal(str(r[1])) if r[1] is not None else None)

    def probe_max_length(self, table, col, schema=None):
        r = self.query_one(f"SELECT MAX({self.length_fn(self.q(col))}) FROM {self.qt(table, schema)}")
        return int(r[0]) if r and r[0] is not None else 0

    def probe_count(self, table, where, schema=None):
        return int(self.query_one(f"SELECT COUNT(*) FROM {self.qt(table, schema)} WHERE {where}")[0])

    def probe_case_duplicates(self, table, cols, schema=None):
        """Rows that collide when the key is compared case-insensitively."""
        exprs = ", ".join(f"LOWER({self.q(c)})" for c in cols)
        sql = f"SELECT COUNT(*) FROM (SELECT {exprs} FROM {self.qt(table, schema)} GROUP BY {exprs} HAVING COUNT(*) > 1) x"
        return int(self.query_one(sql)[0])


def fmt_err(e):
    s = str(e).strip()
    return s.splitlines()[0][:500] if s else type(e).__name__


def need(module, pip_name):
    try:
        return __import__(module)
    except ImportError:
        raise Fatal(f"python driver '{module}' is not installed. Use the runner (scripts/migrate-db, default) or: pip install {pip_name}")


def iso_dt(v):
    """datetime -> 'YYYY-MM-DD HH:MM:SS.ffffff' (naive, UTC if aware)."""
    if isinstance(v, dt.datetime):
        if v.tzinfo is not None:
            v = v.astimezone(dt.timezone.utc).replace(tzinfo=None)
        return v.isoformat(sep=" ", timespec="microseconds")
    return v
