"""Build mapping.json: how every source table/column/constraint becomes a target object.

Overrides (durable, re-applied on every `plan`): <run>/overrides.json
{
  "tables":  { "SourceTable": { "target": "new_name", "skip": true } },
  "columns": { "SourceTable.SourceColumn": { "target": "new_name", "type": "varchar(200)", "kind": "string",
                                             "nullable": true, "default_sql": "0", "skip": true } },
  "drop":    [ "constraint_or_index_source_name", ... ]
}
"""
import re

from . import values as V
from .engines import same_family
from .names import Namer
from .translate import translate
from .util import fmt_ct, warn

SYSTEM_NAME = re.compile(r"^(SYS_C\d+|SQL\d{12,}|(PK|UQ|FK|CK|DF)__.+__[0-9A-F]{8,}|PRIMARY|sqlite_autoindex_.+|ISEQ\$\$_\d+)$", re.I)


class Planner:
    def __init__(self, cfg, model, src, tgt, overrides=None, probe=True):
        self.cfg, self.model, self.src, self.tgt = cfg, model, src, tgt
        self.ov = overrides or {}
        self.probe = probe
        self.namer = Namer(cfg.get("names", "native"), tgt.ident_case, tgt.max_ident)
        self.issues = []
        self.used_names = set()  # tables, views, constraints, indexes (kept globally unique on the target)
        self.src_ci = bool(model.get("server", {}).get("case_insensitive"))
        self.tgt_ci = bool(cfg.get("_target_server", {}).get("case_insensitive", tgt.case_insensitive_default))

    def issue(self, severity, msg, table=None, column=None):
        self.issues.append({"severity": severity, "table": table, "column": column, "message": msg})

    def obj_name(self, source_name, fallback):
        if source_name and not SYSTEM_NAME.match(source_name):
            n = self.namer.convert(source_name)
        else:
            n = self.namer.convert(fallback)
        return self.namer.unique(n, self.used_names)

    # ------------------------------------------------------------------
    def build(self):
        tables = self.model["tables"]
        tov = self.ov.get("tables", {})
        drop = set(self.ov.get("drop", []))
        self.table_map = {}
        for t in tables:
            o = tov.get(t["name"], {})
            if o.get("skip"):
                continue
            self.table_map[t["name"]] = self.namer.unique(o.get("target") or self.namer.convert(t["name"]), self.used_names)
        self.view_map = {}
        for v in self.model.get("views", []):
            self.view_map[v["name"]] = self.namer.unique(self.namer.convert(v["name"]), self.used_names)
        self.col_maps = {}
        mapped = []
        for t in tables:
            if t["name"] not in self.table_map:
                mapped.append({"source": t["name"], "target": None, "skip": True, "columns": []})
                continue
            mapped.append(self.map_table(t, drop))
        self.tms = {tm["source"]: tm for tm in mapped}
        for tm, t in zip(mapped, tables):
            if not tm.get("skip"):
                self.map_foreign_keys(tm, t, drop)
        seqs = []
        for s in self.model.get("sequences", []):
            if not self.tgt.supports_sequences or (self.tgt.name == "mysql" and not getattr(self.tgt, "is_maria", False)):
                self.issue("warning", f"sequence {s['name']} not created: {self.tgt.name} has no sequences")
                continue
            start = (s["current"] + s["increment"]) if s.get("current") is not None else s["start"]
            seqs.append({"source": s["name"], "target": self.namer.unique(self.namer.convert(s["name"]), self.used_names),
                         "start": start, "increment": s["increment"]})
        for n in self.model.get("notes", []):
            self.issue("info", n)
        return {
            "source": {"engine": self.src.name, "version": self.model.get("version"), "schema": self.model.get("schema")},
            "target": {"engine": self.tgt.name, "version": self.tgt.version, "schema": self.tgt.schema},
            "names": self.cfg.get("names", "native"),
            "tables": mapped,
            "views": [{"source": k, "target": v} for k, v in self.view_map.items()],
            "sequences": seqs,
            "issues": self.issues,
        }

    # ------------------------------------------------------------------
    def map_table(self, t, drop):
        src, tgt = self.src, self.tgt
        tname = self.table_map[t["name"]]
        cov = self.ov.get("columns", {})
        key_cols = set()
        if t.get("primary_key"):
            key_cols |= set(t["primary_key"]["columns"])
        for u in t.get("unique", []):
            key_cols |= set(u["columns"])
        for ix in t.get("indexes", []):
            key_cols |= {c["name"] for c in ix["columns"]}
        for fk in t.get("foreign_keys", []):
            key_cols |= set(fk["columns"])
        rows = t.get("row_count") or 0
        used_cols = set()
        cmap = {}
        cols = []
        for n in t.get("notes", []):
            self.issue("info", n, t["name"])
        if not t.get("primary_key"):
            self.issue("info", "no primary key: validation can detect differences but not point to the rows", t["name"])
        for c in t["columns"]:
            o = cov.get(f"{t['name']}.{c['name']}", {})
            cname = self.namer.unique(o.get("target") or self.namer.convert(c["name"]), used_cols)
            cmap[c["name"]] = cname
            sct = c["type"]
            tct = dict(sct)
            notes = []
            if c.get("note"):
                self.issue("info", c["note"], t["name"], c["name"])
            skip = bool(o.get("skip"))
            if skip:
                cols.append({"source": c["name"], "target": cname, "skip": True, "source_type": c.get("native_type"), "source_ct": sct,
                             "target_ct": sct, "target_type": None, "nullable": True})
                continue
            if c.get("identity") and tct["kind"] == "decimal" and (tct.get("scale") or 0) == 0:
                tct = V.ct("int64")
            # ---------- data probes (read-only queries on the source)
            if self.probe and rows:
                tct = self.probe_column(t, c, sct, tct, key_cols, notes)
            if c["name"] in key_cols and tgt.key_string_max and o.get("type") is None:
                if tct["kind"] == "text" or (tct["kind"] == "string" and (tct.get("length") or 10 ** 9) > tgt.key_string_max):
                    longest = None
                    if self.probe and rows:
                        try:
                            longest = src.probe_max_length(t["name"], c["name"])
                        except Exception as e:
                            src.rollback()
                            self.issue("warning", f"length probe failed: {e}", t["name"], c["name"])
                    n = tgt.key_string_max
                    tct = V.ct("string", length=n, unicode=True)
                    msg = f"used in a key/index; {tgt.name} cannot index long text -> string({n})"
                    if longest is not None and longest > n:
                        self.issue("error", msg + f", but the longest value is {longest} chars: shorten the data or drop the index", t["name"], c["name"])
                    else:
                        self.issue("warning", msg + (f" (longest value {longest})" if longest is not None else ""), t["name"], c["name"])
            type_sql, eff, note = tgt.render_type(tct)
            if note:
                notes.append(note)
            if o.get("type"):
                type_sql = o["type"]
                if o.get("kind"):
                    eff = V.ct(o["kind"], **{k: o[k] for k in ("length", "precision", "scale", "fixed") if k in o})
                notes.append(f"type overridden: {type_sql}")
            nullable = bool(c["nullable"]) if "nullable" not in o else bool(o["nullable"])
            col = {"source": c["name"], "target": cname, "source_type": c.get("native_type"), "source_ct": sct,
                   "target_ct": eff, "target_type": type_sql, "nullable": nullable}
            if c.get("read_expr"):
                col["read_expr"] = c["read_expr"]
            if c.get("identity"):
                col["identity"] = c["identity"]
            if c.get("computed"):
                self.issue("warning", f"computed column copied as plain values; original expression: {c['computed']}", t["name"], c["name"])
            d = c.get("default")
            if "default_sql" in o:
                col["default_sql"] = o["default_sql"]
            elif d and not c.get("identity"):
                dsql, dnote = tgt.default_sql(d, eff, same_family(src.name, tgt.name))
                if dsql is not None:
                    col["default_sql"] = dsql
                if dnote:
                    self.issue("warning", dnote, t["name"], c["name"])
            if c.get("comment"):
                col["comment"] = c["comment"]
            for n in notes:
                self.issue("warning", n, t["name"], c["name"])
            col["notes"] = notes
            cols.append(col)
        self.col_maps[t["name"]] = cmap
        tm = {"source": t["name"], "target": tname, "row_count": rows, "columns": cols, "comment": t.get("comment")}
        live = {c["source"] for c in cols if not c.get("skip")}
        # identity
        idcols = [c for c in cols if c.get("identity") and not c.get("skip")]
        if idcols:
            ic = idcols[0]
            if ic["target_ct"]["kind"] not in V.INT_KINDS and ic["target_ct"]["kind"] != "decimal":
                self.issue("warning", "identity dropped: column is not an integer type", t["name"], ic["source"])
            elif tgt.name == "sqlite":
                pk = t.get("primary_key")
                if pk and pk["columns"] == [ic["source"]]:
                    tm["_identity_col"] = ic["target"]
                    tm["_pk_inline"] = True
                else:
                    self.issue("warning", "identity dropped: SQLite auto-increment needs a single-column INTEGER PRIMARY KEY", t["name"], ic["source"])
            else:
                tm["_identity_col"] = ic["target"]
            for extra in idcols[1:]:
                self.issue("warning", "second identity column: copied as plain integer", t["name"], extra["source"])
        # primary key
        pk = t.get("primary_key")
        if pk and pk["name"] not in drop:
            if all(c in live for c in pk["columns"]):
                tm["primary_key"] = {"name": self.obj_name(pk["name"], f"pk_{tname}"), "columns": [cmap[c] for c in pk["columns"]]}
            else:
                self.issue("warning", f"primary key {pk['name']} dropped: uses a skipped column", t["name"])
        # unique
        tm["unique"] = []
        keysets = set()
        if tm.get("primary_key"):
            keysets.add(tuple(tm["primary_key"]["columns"]))
        nullable = {c["target"]: c["nullable"] for c in cols if not c.get("skip")}
        for u in t.get("unique", []):
            if u["name"] in drop or not all(c in live for c in u["columns"]):
                continue
            tc = [cmap[c] for c in u["columns"]]
            if tuple(tc) in keysets:
                continue
            keysets.add(tuple(tc))
            tm["unique"].append({"name": self.obj_name(u["name"], f"uq_{tname}_{'_'.join(tc)}"), "columns": tc,
                                 "nullable": any(nullable.get(c) for c in tc)})
            if tgt.name in ("mssql",) and any(nullable.get(c) for c in tc):
                self.issue("info", f"unique constraint on nullable column(s) created as a filtered unique index (WHERE ... IS NOT NULL) so several NULLs are allowed", t["name"])
        # case-insensitive collisions
        if self.probe and rows and self.tgt_ci and not self.src_ci and tgt.name == "mssql":
            for keyname, kcols in ([(pk["name"], pk["columns"])] if pk else []) + [(u["name"], u["columns"]) for u in t.get("unique", [])]:
                strs = [c for c in kcols if any(x["name"] == c and x["type"]["kind"] in ("string", "text") for x in t["columns"])]
                if not strs:
                    continue
                try:
                    dup = src.probe_case_duplicates(t["name"], kcols)
                except Exception as e:
                    src.rollback()
                    dup = 0
                    self.issue("warning", f"case-collision probe failed: {e}", t["name"])
                if dup:
                    self.issue("error", f"key {keyname} has {dup} values that differ only by case; the target compares case-insensitively and will reject them "
                                        "(use a case-sensitive collation on those columns)", t["name"])
        # checks
        tm["checks"] = []
        for i, ck in enumerate(t.get("checks", [])):
            if ck["name"] in drop:
                continue
            refs = set(re.findall(r"[A-Za-z_][A-Za-z0-9_$#]*", ck["expression"]))
            if any(c["source"] in refs and c.get("skip") for c in cols):
                continue
            expr, err = translate(ck["expression"], src.sqlglot_dialect, tgt.sqlglot_dialect, column_map=cmap,
                                  fallback_rename=None)
            status = "auto"
            if err:
                self.issue("warning", f"check {ck['name']} not translated ({err}); left out: {ck['expression']}", t["name"])
                continue
            if src.name == "db2" or tgt.name == "db2":
                status = "review"
            tm["checks"].append({"name": self.obj_name(ck["name"], f"ck_{tname}_{i + 1}"), "expression": expr,
                                 "source_expression": ck["expression"], "status": status})
        for c in cols:
            if c.get("skip"):
                continue
            k = c["target_ct"]["kind"]
            if k == "enum" and tgt.name not in ("mysql", "mariadb"):
                vals = ", ".join(tgt.literal(v, {"kind": "string"}) for v in c["target_ct"].get("values") or [])
                if vals:
                    tm["checks"].append({"name": self.obj_name(None, f"ck_{tname}_{c['target']}"), "expression": f"{tgt.q(c['target'])} IN ({vals})",
                                         "source_expression": f"enum {c['source_type']}", "status": "generated"})
            if k == "bool" and tgt.name == "oracle" and tgt.major < 23:
                tm["checks"].append({"name": self.obj_name(None, f"ck_{tname}_{c['target']}_bool"), "expression": f"{tgt.q(c['target'])} IN (0, 1)",
                                     "source_expression": "boolean", "status": "generated"})
        # indexes
        tm["indexes"] = []
        idxsets = set()
        for ix in t.get("indexes", []):
            if ix["name"] in drop or not all(c["name"] in live for c in ix["columns"]) or not ix["columns"]:
                continue
            tc = [{"name": cmap[c["name"]], "desc": c.get("desc", False)} for c in ix["columns"]]
            key = tuple(c["name"] for c in tc)
            if key in keysets or (tuple((c["name"], c["desc"]) for c in tc) in idxsets):
                self.issue("info", f"index {ix['name']} skipped: duplicates a key/index on the same columns", t["name"])
                continue
            idxsets.add(tuple((c["name"], c["desc"]) for c in tc))
            tm["indexes"].append({"name": self.obj_name(ix["name"], f"ix_{tname}_{'_'.join(key)}"), "unique": ix.get("unique", False), "columns": tc})
        if tgt.name in ("mysql", "mariadb"):
            def width(c):
                k = c["target_ct"]["kind"]
                if k in ("string", "enum") and c["target_type"].lower().startswith(("varchar", "char")):
                    return (c["target_ct"].get("length") or 1) * 4 + 2
                if k == "binary" and "binary" in c["target_type"].lower():
                    return (c["target_ct"].get("length") or 1) + 2
                return 12
            live_cols = [c for c in cols if not c.get("skip")]
            keyed = {cmap[k] for k in key_cols if k in cmap}
            while sum(width(c) for c in live_cols) > 65000:
                cands = [c for c in live_cols if c["target_ct"]["kind"] == "string" and c["target"] not in keyed
                         and c["target_type"].lower().startswith("varchar")]
                if not cands:
                    self.issue("error", "row too wide for InnoDB (65,535 bytes) and no varchar column can be moved to text", t["name"])
                    break
                big = max(cands, key=width)
                big["target_type"], big["target_ct"] = "longtext", V.ct("text")
                self.issue("warning", "changed to longtext: the table's varchar columns exceed MySQL's 65,535-byte row limit (utf8mb4 = 4 bytes/char)", t["name"], big["source"])
            tm["_collation"] = self.cfg.get("target_collation") or (None if self.src_ci else "utf8mb4_bin")
        tm["foreign_keys"] = []
        return tm

    def map_foreign_keys(self, tm, t, drop):
        live = {c["source"] for c in tm["columns"] if not c.get("skip")}
        for fk in t.get("foreign_keys", []):
            if fk["name"] in drop:
                continue
            same_schema = fk.get("ref_schema") in (None, "", self.model.get("schema")) or self.src.name in ("sqlite",)
            if not same_schema or fk["ref_table"] not in self.table_map:
                self.issue("warning", f"foreign key {fk['name']} skipped: references {fk.get('ref_schema') or ''}.{fk['ref_table']} which is not migrated", t["name"])
                continue
            rmap = self.col_maps.get(fk["ref_table"], {})
            if not all(c in live for c in fk["columns"]) or not all(c in rmap for c in fk["ref_columns"]):
                self.issue("warning", f"foreign key {fk['name']} skipped: uses a skipped column", t["name"])
                continue
            d = {"name": self.obj_name(fk["name"], f"fk_{tm['target']}_{self.table_map[fk['ref_table']]}"),
                 "columns": [self.col_maps[t["name"]][c] for c in fk["columns"]],
                 "ref_table": self.table_map[fk["ref_table"]], "ref_columns": [rmap[c] for c in fk["ref_columns"]],
                 "on_delete": fk.get("on_delete") or "NO ACTION", "on_update": fk.get("on_update") or "NO ACTION"}
            for which in ("on_delete", "on_update"):
                rep = self.tgt.fk_action_supported(which, d[which])
                if rep:
                    self.issue("warning", f"foreign key {fk['name']}: {which.replace('_', ' ').upper()} {d[which]} not supported by {self.tgt.name}; using {rep}", t["name"])
                    d[which] = rep
            rtm = self.tms.get(fk["ref_table"]) or {}
            if not self.tgt.unique_allows_multiple_nulls and any(u["columns"] == d["ref_columns"] and u.get("nullable") for u in rtm.get("unique", [])):
                self.issue("warning", f"foreign key {fk['name']} references a unique key on nullable columns; on {self.tgt.name} that key becomes a "
                                      "unique index that cannot be referenced, so the FK will fail in `post`. Make the columns NOT NULL "
                                      "(override nullable:false) or drop the FK", t["name"])
            tm["foreign_keys"].append(d)

    # ------------------------------------------------------------------
    def probe_column(self, t, c, sct, tct, key_cols, notes):
        src, tgt = self.src, self.tgt
        tname, cname = t["name"], c["name"]
        k = sct["kind"]
        try:
            if src.name == "sqlite":
                dist = src.probe_typeof(tname, cname)
                kinds = {x for x, n in dist.items() if n and x != "null"}
                if k == "other":
                    pick = {"integer": "int64", "real": "float64", "text": "text", "blob": "blob"}
                    if kinds == {"integer"}:
                        tct = V.ct("int64")
                    elif kinds <= {"integer", "real"} and kinds:
                        tct = V.ct("float64")
                    elif len(kinds) == 1:
                        tct = V.ct(pick[next(iter(kinds))])
                    else:
                        tct = V.ct("text")
                    notes.append(f"no declared type; stored values are {sorted(kinds) or ['NULL']} -> {fmt_ct(tct)}")
                elif k in V.INT_KINDS and kinds - {"integer"}:
                    self.issue("error", f"declared integer but contains {sorted(kinds - {'integer'})} values: {dist}", tname, cname)
                elif k in ("float64", "decimal") and kinds - {"integer", "real", "text"}:
                    self.issue("error", f"declared numeric but contains {sorted(kinds)} values", tname, cname)
                elif k in ("date", "timestamp", "timestamptz") and "integer" in kinds | {"real"} and kinds & {"integer", "real"}:
                    notes.append(f"dates stored as numbers ({dist}); integers are read as unix epoch seconds")
            if k == "decimal" and (sct.get("precision") is None or (src.name == "oracle" and sct.get("precision") == 38 and (sct.get("scale") or 0) == 0)):
                nonint, maxabs = src.probe_integer(tname, cname)
                if nonint == 0 and maxabs is not None and abs(maxabs) < 2 ** 63:
                    tct = V.ct("int64")
                    notes.append(f"unbounded numeric holds only integers (max |{maxabs}|) -> int64 (inferred from data)")
                elif nonint == 0 and maxabs is None:
                    pass
            if tgt.name == "oracle" and src.name != "oracle" and k in ("string", "text") and not c["nullable"]:
                n = src.probe_count(tname, f"{src.q(cname)} = ''")
                if n:
                    self.issue("error", f"{n} rows contain '' (empty string) in a NOT NULL column; Oracle stores '' as NULL so these inserts will fail. "
                                        f"Override nullable:true for this column, or fix the data", tname, cname)
            if src.name in ("mysql", "mariadb") and k in ("date", "timestamp", "timestamptz"):
                n = src.probe_count(tname, f"CAST({src.q(cname)} AS CHAR) LIKE '0000-00-00%'")
                if n:
                    sev = "error" if not c["nullable"] else "warning"
                    self.issue(sev, f"{n} zero dates (0000-00-00) will be written as NULL" + (" but the column is NOT NULL: override nullable:true" if sev == "error" else ""), tname, cname)
        except Exception as e:  # probes are best effort
            src.rollback()
            self.issue("warning", f"probe failed: {str(e).splitlines()[0][:200]}", tname, cname)
        return tct
