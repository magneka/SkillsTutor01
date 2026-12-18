"""Copy rows table by table: stream from the source in batches, convert, bulk insert into the target."""
import json
import sys
import time

from . import values as V
from .engines.base import fmt_err
from .util import load_json, out, p, save_json


CR = "\r" if sys.stdout.isatty() else ""


def compose(*fns):
    fns = [f for f in fns if f]

    def run(v):
        if v is None:
            return None
        for f in fns:
            v = f(v)
            if v is None:
                return None
        return v
    return run


def converters(cols, src, tgt):
    oracle_target = tgt.name == "oracle"
    out_fns = []
    for c in cols:
        sfix = src.read_fix(c["source_ct"])
        co = V.coerce_fn(c["target_ct"]["kind"])
        wfix = tgt.write_fix(c["target_ct"])
        f = compose(sfix, co, wfix)
        out_fns.append(f)
    return out_fns


def copy_table(run_dir, tm, src, tgt, batch, max_rejects=0):
    cols = [c for c in tm["columns"] if not c.get("skip")]
    names = [c["target"] for c in cols]
    cts = [c["target_ct"] for c in cols]
    sql = src.select_sql(tm["source"], [(c["source"], c["source_ct"], c.get("read_expr")) for c in cols])
    fns = converters(cols, src, tgt)
    rejects = []
    rej_path = p(run_dir, "rejects", f"{tm['target']}.jsonl")
    n = 0
    t0 = time.time()
    if tgt.count(tm["target"]) > 0:
        tgt.truncate(tm["target"])
    tgt.begin_load(tm)
    try:
        for rows in src.iter_batches(sql, batch):
            conv = []
            for r in rows:
                try:
                    conv.append(tuple(f(v) for f, v in zip(fns, r)))
                except Exception as e:
                    rejects.append({"row": [repr(v)[:200] for v in r], "error": f"conversion: {fmt_err(e)}"})
            if len(rejects) > max_rejects:
                raise RuntimeError(f"value conversion failed: {rejects[-1]['error']} in row {rejects[-1]['row']}")
            try:
                tgt.insert_rows(tm["target"], names, conv, cts)
                n += len(conv)
            except Exception as e:
                tgt.rollback()
                err = fmt_err(e)
                # isolate failing rows one by one
                for r in conv:
                    try:
                        tgt.insert_rows(tm["target"], names, [r], cts)
                        n += 1
                    except Exception as e2:
                        tgt.rollback()
                        rejects.append({"row": [repr(v)[:200] for v in r], "error": fmt_err(e2)})
                        if len(rejects) > max_rejects:
                            raise RuntimeError(f"insert failed: {fmt_err(e2)}\n    row: {rejects[-1]['row']}") from None
                if not rejects:
                    raise RuntimeError(f"batch insert failed: {err}") from None
            el = time.time() - t0
            if el > 5 and CR:
                print(f"\r  {tm['target']}: {n:,} rows ({n / el:,.0f}/s)", end="", flush=True)
    finally:
        try:
            tgt.end_load(tm)
        except Exception:
            tgt.rollback()
        if rejects:
            import os
            os.makedirs(p(run_dir, "rejects"), exist_ok=True)
            with open(rej_path, "w", encoding="utf-8") as f:
                for r in rejects:
                    f.write(json.dumps(r, ensure_ascii=False) + "\n")
    return n, len(rejects), time.time() - t0


def copy_all(run_dir, mapping, src, tgt, batch=5000, only=None, resume=False, max_rejects=0):
    state = load_json(p(run_dir, "state.json"), {})
    cs = state.setdefault("copy", {})
    failed = 0
    for tm in mapping["tables"]:
        if tm.get("skip"):
            continue
        if only and tm["source"] not in only and tm["target"] not in only:
            continue
        if resume and cs.get(tm["source"], {}).get("status") == "done":
            out(f"  = {tm['target']}: already copied ({cs[tm['source']]['rows']:,} rows)")
            continue
        try:
            n, rej, secs = copy_table(run_dir, tm, src, tgt, batch, max_rejects)
            cs[tm["source"]] = {"status": "done", "rows": n, "rejected": rej, "seconds": round(secs, 2)}
            out(f"{CR}  ✓ {tm['target']}: {n:,} rows in {secs:.1f}s" + (f"  ({rej} rejected -> rejects/{tm['target']}.jsonl)" if rej else "") + (" " * 10 if CR else ""))
        except Exception as e:
            failed += 1
            src.rollback()
            tgt.rollback()
            cs[tm["source"]] = {"status": "failed", "error": str(e)}
            out(f"{CR}  ✗ {tm['target']}: {e}")
        save_json(p(run_dir, "state.json"), state)
    return failed
