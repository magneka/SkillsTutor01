"""SQL expression / SELECT translation between dialects with sqlglot, renaming identifiers to target names."""
import re


def _dialect(name):
    return name or None


def translate(sql, read, write, table_map=None, column_map=None, schema=None, fallback_rename=None):
    """Translate `sql` (an expression or a SELECT) from dialect `read` to `write`.

    table_map: {source table name (any case) -> target name}; matching tables get qualified with `schema`.
    column_map: {source column name (any case) -> target name}.
    fallback_rename: f(name) for other identifiers (aliases, CTE names) so quoting stays consistent.
    Returns (sql, error). On failure sql is None.
    """
    try:
        import sqlglot
        from sqlglot import exp
    except ImportError:
        return None, "sqlglot not installed"
    tmap = {k.lower(): v for k, v in (table_map or {}).items()}
    cmap = {k.lower(): v for k, v in (column_map or {}).items()}
    src = sql.strip().rstrip(";")
    if read == "mysql":
        src = re.sub(r"_utf8mb[34]'", "'", src)
    try:
        tree = sqlglot.parse_one(src, read=_dialect(read))
    except Exception as e:  # noqa
        return None, f"parse error: {str(e).splitlines()[0][:300]}"

    def rename_ident(node, mapping):
        n = node.name
        new = mapping.get(n.lower())
        if new is None and fallback_rename:
            new = fallback_rename(n)
        if new is None:
            new = n
        return exp.Identifier(this=new, quoted=True)

    def tf(node):
        if isinstance(node, exp.Table):
            ident = node.args.get("this")
            if isinstance(ident, exp.Identifier):
                is_real = ident.name.lower() in tmap
                node.set("this", rename_ident(ident, tmap))
                node.set("catalog", None)
                if is_real and schema:
                    node.set("db", exp.Identifier(this=schema, quoted=True))
                else:
                    node.set("db", None)
            alias = node.args.get("alias")
            if isinstance(alias, exp.TableAlias) and isinstance(alias.args.get("this"), exp.Identifier):
                alias.set("this", rename_ident(alias.args["this"], {}))
            return node
        if isinstance(node, exp.Column):
            ident = node.args.get("this")
            if isinstance(ident, exp.Identifier):
                node.set("this", rename_ident(ident, cmap))
            tbl = node.args.get("table")
            if isinstance(tbl, exp.Identifier):
                node.set("table", rename_ident(tbl, tmap))
            node.set("db", None)
            node.set("catalog", None)
            return node
        if isinstance(node, (exp.Alias,)):
            a = node.args.get("alias")
            if isinstance(a, exp.Identifier):
                node.set("alias", rename_ident(a, cmap))
            return node
        if isinstance(node, exp.CTE):
            alias = node.args.get("alias")
            if isinstance(alias, exp.TableAlias) and isinstance(alias.args.get("this"), exp.Identifier):
                alias.set("this", rename_ident(alias.args["this"], tmap))
            return node
        return node

    try:
        tree = tree.transform(tf)
        out = tree.sql(dialect=_dialect(write), pretty=True)
    except Exception as e:  # noqa
        return None, f"generate error: {str(e).splitlines()[0][:300]}"
    return out, None
