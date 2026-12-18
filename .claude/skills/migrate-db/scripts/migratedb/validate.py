"""Compare source and target: row counts, an order-independent checksum of every row, and the created objects."""
import hashlib
import time

from . import values as V
from .copy import compose
from .engines.base import fmt_err
from .util import load_json, now_iso, out, p, save_json

M64 = (1 << 64) - 1


def _row_hash(vals):
    return int.from_bytes(hashlib.blake2b("\x1f".join(vals).encode("utf-8", "surrogatepass"), digest_size=8).digest(), "big")


def _digest(engine, sql, fns, key_idx, keep_detail, batch):
    count, total, x = 0, 0, 0
    detail = {} if keep_detail else None
    for rows in engine.iter_batches(sql, batch):
        for r in rows:
            vals = [f(v) for f, v in zip(fns, r)]
            h = _row_hash(vals)
            count += 1
            total = (total + h) & M64
            x ^= h
            if detail is not None:
                k = "|".join(vals[i] for i in key_idx) if key_idx else str(h)
                detail[k] = (h, vals)
                if len(detail) > keep_detail:
                    detail = None
    return count, total, x, detail


def validate_table(tm, src, tgt, detail_limit, batch, oracle_pair):
    cols = [c for c in tm["columns"] if not c.get("skip")]
    pk = (tm.get("primary_key") or {}).get("columns") or []
    key_idx = [i for i, c in enumerate(cols) if c["target"] in pk] if pk else []
    s_fns, t_fns = [], []
    for c in cols:
        norm = V.normalize_fn(c["target_ct"], c["source_ct"], oracle_pair)
        co = V.coerce_fn(c["target_ct"]["kind"])
        s_fns.append(_then(compose(src.read_fix(c["source_ct"]), co), norm))
        t_fns.append(_then(compose(tgt.read_fix(c["target_ct"]), co), norm))
    s_sql = src.select_sql(tm["source"], [(c["source"], c["source_ct"], c.get("read_expr")) for c in cols])
    t_sql = tgt.select_sql(tm["target"], [(c["target"], c["target_ct"], None) for c in cols])
    keep = detail_limit if (tm.get("row_count") or 0) <= detail_limit else 0
    sc, ss, sx, sd = _digest(src, s_sql, s_fns, key_idx, keep, batch)
    tc, ts, tx, td = _digest(tgt, t_sql, t_fns, key_idx, keep, batch)
    res = {"table": tm["target"], "source_rows": sc, "target_rows": tc, "match": sc == tc and ss == ts and sx == tx}
    if not res["match"]:
        diffs = []
        if sd is not None and td is not None:
            names = [c["target"] for c in cols]
            for k in list(sd.keys()):
                if k not in td:
                    diffs.append({"key": k, "problem": "missing in target"})
                elif td[k][0] != sd[k][0]:
                    cdiff = {names[i]: {"source": a, "target": b} for i, (a, b) in enumerate(zip(sd[k][1], td[k][1])) if a != b}
                    diffs.append({"key": k, "problem": "values differ", "columns": cdiff})
                if len(diffs) >= 20:
                    break
            if len(diffs) < 20:
                for k in td.keys():
                    if k not in sd:
                        diffs.append({"key": k, "problem": "extra row in target"})
                        if len(diffs) >= 20:
                            break
            bad_cols = {}
            for d in diffs:
                for cname in d.get("columns", {}):
                    bad_cols[cname] = bad_cols.get(cname, 0) + 1
            res["differing_columns"] = bad_cols
        else:
            res["note"] = "table too large for row-level detail; rerun validate with --detail-limit N or --tables to see differing rows"
        res["sample_differences"] = diffs
    return res


def _then(f, g):
    def h(v):
        return g(f(v))
    return h


def check_objects(mapping, tgt):
    """Introspect the target and compare object counts with the mapping."""
    try:
        model = tgt.introspect()
    except Exception as e:
        tgt.rollback()
        return {"error": fmt_err(e)}
    have = {t["name"].lower(): t for t in model["tables"]}
    problems = []
    for tm in mapping["tables"]:
        if tm.get("skip"):
            continue
        t = have.get(tm["target"].lower())
        if not t:
            problems.append(f"table {tm['target']} missing")
            continue
        if tm.get("primary_key") and not t.get("primary_key"):
            problems.append(f"{tm['target']}: primary key missing")
        n_unique = len(t.get("unique", [])) + sum(1 for i in t.get("indexes", []) if i.get("unique"))
        # mssql: nullable uniques are filtered indexes, which introspection skips
        want_unique = sum(1 for u in tm.get("unique", []) if not (tgt.name == "mssql" and u.get("nullable"))) + \
            sum(1 for i in tm.get("indexes", []) if i.get("unique") and not (tgt.name == "oracle" and any(c.get("desc") for c in i["columns"])))
        if n_unique < want_unique:
            problems.append(f"{tm['target']}: {want_unique - n_unique} unique constraint(s)/index(es) missing")
        if len(t.get("foreign_keys", [])) < len(tm.get("foreign_keys", [])):
            problems.append(f"{tm['target']}: {len(tm['foreign_keys']) - len(t['foreign_keys'])} foreign key(s) missing")
        if len(t.get("checks", [])) < len(tm.get("checks", [])):
            problems.append(f"{tm['target']}: {len(tm['checks']) - len(t['checks'])} check constraint(s) missing")
        # oracle: DESC indexes are function-based and skipped by introspection
        want_ix = sum(1 for i in tm.get("indexes", []) if not i.get("unique") and not (tgt.name == "oracle" and any(c.get("desc") for c in i["columns"])))
        have_ix = sum(1 for i in t.get("indexes", []) if not i.get("unique"))
        if have_ix < want_ix:
            problems.append(f"{tm['target']}: {want_ix - have_ix} index(es) missing")
    have_views = {v["name"].lower() for v in model.get("views", [])}
    missing_views = [v["target"] for v in mapping.get("views", []) if v["target"].lower() not in have_views]
    return {"problems": problems, "missing_views": missing_views,
            "counts": {"tables": len(model["tables"]), "views": len(model.get("views", [])), "routines": len(model.get("routines", [])),
                       "triggers": len(model.get("triggers", []))}}


def validate_all(run_dir, mapping, src, tgt, only=None, detail_limit=200000, batch=5000):
    oracle_pair = "oracle" in (src.name, tgt.name)
    results = []
    t0 = time.time()
    for tm in mapping["tables"]:
        if tm.get("skip") or (only and tm["source"] not in only and tm["target"] not in only):
            continue
        try:
            r = validate_table(tm, src, tgt, detail_limit, batch, oracle_pair)
        except Exception as e:
            src.rollback()
            tgt.rollback()
            r = {"table": tm["target"], "match": False, "error": fmt_err(e)}
        results.append(r)
        if r.get("error"):
            out(f"  ✗ {r['table']}: {r['error']}")
        elif r["match"]:
            out(f"  ✓ {r['table']}: {r['target_rows']:,} rows, checksums match")
        else:
            cols = ", ".join(f"{k} ({v})" for k, v in (r.get("differing_columns") or {}).items())
            out(f"  ✗ {r['table']}: source {r['source_rows']:,} rows / target {r['target_rows']:,} rows; checksum differs"
                + (f"; columns: {cols}" if cols else ""))
    objects = check_objects(mapping, tgt)
    for prob in objects.get("problems", []):
        out(f"  ✗ {prob}")
    if objects.get("missing_views"):
        out(f"  ! views not created yet: {', '.join(objects['missing_views'])}")
    if objects.get("error"):
        out(f"  ! object check failed: {objects['error']}")
    summary = {"validated_at": now_iso(), "seconds": round(time.time() - t0, 1),
               "tables": len(results), "tables_ok": sum(1 for r in results if r.get("match")),
               "ok": all(r.get("match") for r in results) and not objects.get("problems"),
               "results": results, "objects": objects}
    prev = load_json(p(run_dir, "validation.json"), {}) if only else {}
    if only and prev.get("results"):
        keep = [r for r in prev["results"] if r["table"] not in {x["table"] for x in results}]
        summary["results"] = keep + results
        summary["tables"] = len(summary["results"])
        summary["tables_ok"] = sum(1 for r in summary["results"] if r.get("match"))
        summary["ok"] = all(r.get("match") for r in summary["results"]) and not objects.get("problems")
    save_json(p(run_dir, "validation.json"), summary)
    return summary
