"""migrate-db command line. Every command works on a run folder created by `init`.

  init        create <run>/migration.json (connection URLs without passwords, scope, naming policy)
  preflight   connect to both, check versions/permissions/charset/existing tables      -> preflight.json
  introspect  read the source schema into a neutral model (read-only)                   -> schema.json
  plan        map types/names/constraints, probe the data, generate DDL + code files    -> mapping.json, plan.md, ddl/, code/
  create      create the schema + tables on the target (ddl/00, 01)
  copy        copy the data table by table (resumable with --resume)
  post        unique/check constraints, indexes, foreign keys, sequences, comments, identity reset (ddl/02-06)
  apply-code  create views / routines / triggers whose code file status is auto|translated|reviewed
  validate    row counts + per-row checksums + object check                            -> validation.json
  report      write MIGRATION_REPORT.md
  run         create, copy, post, apply-code, validate, report in one go
  status      show progress of a run
"""
import argparse
import os
import re
import sys
import time

from . import code as codemod
from . import conn as connmod
from . import ddl as ddlmod
from .copy import copy_all
from .engines import get_engine
from .plan import Planner
from .report import final_report, plan_md
from .util import Fatal, load_json, now_iso, out, p, save_json, warn
from .validate import validate_all


def strip_password(url):
    return re.sub(r"(://[^:/@]+):[^@]*@", r"\1@", url)


def load_cfg(run_dir):
    return load_json(p(run_dir, "migration.json"))


def open_engine(cfg, role):
    info = connmod.parse(cfg[f"{role}_url"], role)
    if cfg.get(f"{role}_schema"):
        info.schema = cfg[f"{role}_schema"]
    if info.engine != "sqlite" and not info.password:
        warn(f"no {role} password: set MIGRATEDB_{role.upper()}_PASSWORD (or ?password_env=VAR in the URL)")
    e = get_engine(info)
    try:
        e.connect()
    except Fatal:
        raise
    except Exception as ex:
        raise Fatal(f"cannot connect to {role} ({info.describe()}): {str(ex).strip().splitlines()[0] if str(ex).strip() else type(ex).__name__}")
    return e


def included(cfg, name):
    tables = cfg.get("tables") or []
    if tables and name.lower() not in {t.lower() for t in tables}:
        return False
    for rx in cfg.get("exclude") or []:
        if re.search(rx, name, re.I):
            return False
    return True


# ---------------------------------------------------------------- commands

def cmd_init(a):
    run = a.run_dir
    if os.path.exists(p(run, "migration.json")) and not a.force:
        raise Fatal(f"{run}/migration.json exists (use --force to overwrite)")
    for role, url in (("source", a.source), ("target", a.target)):
        info = connmod.parse(url, role)
        if info.engine == "sqlite":
            connmod.check_local_path(info.path)
        if re.search(r"://[^:/@]+:[^@]+@", url):
            warn(f"the {role} password in the URL is NOT stored; set MIGRATEDB_{role.upper()}_PASSWORD for later steps")
    cfg = {
        "created": now_iso(),
        "source_url": strip_password(a.source), "target_url": strip_password(a.target),
        "source": connmod.redact(strip_password(a.source)), "target": connmod.redact(strip_password(a.target)),
        "source_schema": a.source_schema, "target_schema": a.target_schema,
        "tables": [t.strip() for t in (a.tables or "").split(",") if t.strip()],
        "exclude": a.exclude or [],
        "names": a.names, "batch_size": a.batch_size, "target_collation": a.target_collation,
    }
    save_json(p(run, "migration.json"), cfg)
    out(f"created {run}/migration.json\n  source: {cfg['source']}\n  target: {cfg['target']}\n  names: {a.names}")
    out(f"next: migrate-db preflight {run}")


def cmd_preflight(a):
    cfg = load_cfg(a.run_dir)
    res = {"checked": now_iso()}
    ok = True
    src = open_engine(cfg, "source")
    try:
        si = src.server_info()
        tables = [t for t in src.list_tables() if included(cfg, t)]
        res["source"] = {"engine": src.name, "schema": src.schema, **si, "tables": len(tables)}
        out(f"source  {src.name} {si.get('version')}  schema={src.schema}  tables={len(tables)}  {_fmt_info(si)}")
        if not tables:
            ok = False
            out("  ✗ no tables found in the source schema (check ?schema= / --tables)")
        if cfg.get("tables"):
            missing = [t for t in cfg["tables"] if t.lower() not in {x.lower() for x in tables}]
            if missing:
                ok = False
                out(f"  ✗ tables not found in source: {', '.join(missing)}")
    finally:
        src.close()
    tgt = open_engine(cfg, "target")
    try:
        ti = tgt.server_info()
        existing = tgt.list_tables()
        res["target"] = {"engine": tgt.name, "schema": tgt.schema, **ti, "existing_tables": existing}
        out(f"target  {tgt.name} {ti.get('version')}  schema={tgt.schema}  existing tables={len(existing)}  {_fmt_info(ti)}")
        if ti.get("warning"):
            out(f"  ! {ti['warning']}")
        for stmt in tgt.ensure_schema_sql():
            try:
                tgt.run(stmt)
            except Exception as e:
                tgt.rollback()
                out(f"  ! could not create schema: {e}")
        can, err = tgt.can_create()
        res["target"]["can_create"] = can
        out(f"  {'✓' if can else '✗'} can create tables" + (f": {err}" if err else ""))
        ok = ok and can
        clash = sorted({t.lower() for t in existing} & {t.lower() for t in tables})
        if existing:
            out(f"  ! target schema is not empty ({len(existing)} tables){'; same names as source: ' + ', '.join(clash[:15]) if clash else ''}")
            out("    `create` refuses to touch existing tables unless you pass --drop-existing")
    finally:
        tgt.close()
    res["ok"] = ok
    save_json(p(a.run_dir, "preflight.json"), res)
    out("preflight " + ("OK" if ok else "FAILED") + f"\nnext: migrate-db introspect {a.run_dir}")
    return 0 if ok else 1


def _fmt_info(i):
    return "  ".join(f"{k}={v}" for k, v in i.items() if k not in ("version", "warning"))


def cmd_introspect(a):
    cfg = load_cfg(a.run_dir)
    src = open_engine(cfg, "source")
    try:
        t0 = time.time()
        model = src.introspect()
        model["tables"] = [t for t in model["tables"] if included(cfg, t["name"])]
        for t in model["tables"]:
            try:
                t["row_count"] = src.count(t["name"])
            except Exception as e:
                src.rollback()
                t["row_count"] = None
                t.setdefault("notes", []).append(f"row count failed: {e}")
        model.update({"engine": src.name, "version": src.version, "schema": src.schema, "server": src.server_info(), "introspected_at": now_iso()})
        save_json(p(a.run_dir, "schema.json"), model)
    finally:
        src.close()
    rows = sum(t.get("row_count") or 0 for t in model["tables"])
    out(f"source schema {model['schema']}: {len(model['tables'])} tables ({rows:,} rows), {len(model['views'])} views, "
        f"{len(model['routines'])} routines, {len(model['triggers'])} triggers, {len(model['sequences'])} sequences  [{time.time() - t0:.1f}s]")
    out(f"wrote {a.run_dir}/schema.json\nnext: migrate-db plan {a.run_dir}")


def cmd_plan(a):
    cfg = load_cfg(a.run_dir)
    model = load_json(p(a.run_dir, "schema.json"))
    overrides = load_json(p(a.run_dir, "overrides.json"), {})
    tgt = open_engine(cfg, "target")
    src = open_engine(cfg, "source") if not a.no_probe else None
    try:
        cfg["_target_server"] = tgt.server_info()
        if src is None:
            from .engines import get_engine as ge
            src = ge(connmod.parse(cfg["source_url"], "source"))
            src.schema = model["schema"]
            src.version = model.get("version", "")
        planner = Planner(cfg, model, src, tgt, overrides, probe=not a.no_probe)
        mapping = planner.build()
        save_json(p(a.run_dir, "mapping.json"), mapping)
        counts = ddlmod.generate(a.run_dir, mapping, tgt)
        stats = codemod.prepare(a.run_dir, model, mapping, src, tgt, force=a.force_code)
        plan_md(a.run_dir, cfg, mapping, model, stats)
    finally:
        tgt.close()
        if src is not None:
            src.close()
    sev = {}
    for i in mapping["issues"]:
        sev[i["severity"]] = sev.get(i["severity"], 0) + 1
    out(f"mapped {sum(1 for t in mapping['tables'] if not t.get('skip'))} tables -> {tgt.name}: "
        f"{sev.get('error', 0)} errors, {sev.get('warning', 0)} warnings, {sev.get('info', 0)} info")
    for i in mapping["issues"]:
        if i["severity"] == "error":
            out(f"  ✗ {'.'.join(x for x in (i.get('table'), i.get('column')) if x)}: {i['message']}")
    out(f"DDL statements: " + ", ".join(f"{k} {v}" for k, v in counts.items() if v))
    out(f"code objects: {stats['auto']} auto-translated, {stats['todo']} need translation (status=todo), {stats['kept']} kept")
    out(f"review {a.run_dir}/plan.md, then: migrate-db create {a.run_dir}")
    return 1 if sev.get("error") else 0


def _mapping(run_dir):
    return load_json(p(run_dir, "mapping.json"))


def cmd_create(a):
    cfg = load_cfg(a.run_dir)
    mapping = _mapping(a.run_dir)
    errors = [i for i in mapping["issues"] if i["severity"] == "error"]
    if errors and not a.force:
        raise Fatal(f"mapping has {len(errors)} error(s) (see plan.md). Fix them via overrides.json + plan, or pass --force to continue anyway.")
    tgt = open_engine(cfg, "target")
    try:
        existing = {t.lower(): t for t in tgt.list_tables()}
        targets = [t["target"] for t in mapping["tables"] if not t.get("skip")]
        clash = [existing[t.lower()] for t in targets if t.lower() in existing]
        if clash:
            if not a.drop_existing:
                raise Fatal(f"{len(clash)} target table(s) already exist: {', '.join(clash[:20])}. Re-run with --drop-existing to DROP them (data is lost).")
            out(f"dropping {len(clash)} existing target table(s) (--drop-existing)")
            for v in mapping.get("views", []):
                try:
                    tgt.run(f"DROP VIEW {tgt.qt(v['target'])}")
                except Exception:
                    tgt.rollback()
            for t in reversed(targets):
                if t.lower() in existing:
                    for s in tgt.drop_table(existing[t.lower()]):
                        try:
                            tgt.run(s)
                        except Exception as e:
                            tgt.rollback()
                            # FK from a table outside the migration, or drop order: retry later
                            out(f"  ! {s}: {e}")
            state = load_json(p(a.run_dir, "state.json"), {})
            for k in ("ddl", "copy", "code", "ddl_failures"):
                state.pop(k, None)
            save_json(p(a.run_dir, "state.json"), state)
        n0, f0 = ddlmod.execute_file(a.run_dir, tgt, "00_schema.sql", fatal=True, skip_done=False)
        n1, f1 = ddlmod.execute_file(a.run_dir, tgt, "01_tables.sql", fatal=True, skip_done=False)
    finally:
        tgt.close()
    if f0 or f1:
        out("create FAILED - fix ddl/01_tables.sql or the mapping (overrides.json + plan) and run create again")
        return 1
    out(f"created {n1} tables\nnext: migrate-db copy {a.run_dir}")
    return 0


def cmd_copy(a):
    cfg = load_cfg(a.run_dir)
    mapping = _mapping(a.run_dir)
    only = [t.strip() for t in (a.tables or "").split(",") if t.strip()] or None
    src = open_engine(cfg, "source")
    tgt = open_engine(cfg, "target")
    try:
        t0 = time.time()
        failed = copy_all(a.run_dir, mapping, src, tgt, batch=a.batch_size or cfg.get("batch_size") or 5000, only=only,
                          resume=a.resume, max_rejects=a.max_rejects)
    finally:
        src.close()
        tgt.close()
    out(f"copy finished in {time.time() - t0:.1f}s" + (f" - {failed} table(s) FAILED" if failed else "") + f"\nnext: migrate-db post {a.run_dir}")
    return 1 if failed else 0


def cmd_post(a):
    cfg = load_cfg(a.run_dir)
    mapping = _mapping(a.run_dir)
    tgt = open_engine(cfg, "target")
    state = load_json(p(a.run_dir, "state.json"), {})
    total_fail = 0
    try:
        fails = {}
        for f in ("02_constraints.sql", "03_indexes.sql", "04_foreign_keys.sql", "05_sequences.sql", "06_comments.sql"):
            n, fl = ddlmod.execute_file(a.run_dir, tgt, f, fatal=False)
            out(f"  {f}: {n} ok" + (f", {len(fl)} failed" if fl else ""))
            if fl:
                fails[f] = fl
                total_fail += len(fl)
        resets = []
        for tm in mapping["tables"]:
            ic = tm.get("_identity_col")
            if tm.get("skip") or not ic:
                continue
            try:
                mx = tgt.max_value(tm["target"], ic)
                if mx is None:
                    continue
                for s in tgt.reset_identity(tm, ic, mx + 1):
                    tgt.run(s)
                    resets.append(s)
            except Exception as e:
                tgt.rollback()
                fails.setdefault("identity_reset", []).append({"statement": f"reset identity {tm['target']}.{ic}", "error": str(e).splitlines()[0]})
                total_fail += 1
        if resets:
            from .util import write_text
            write_text(p(a.run_dir, "ddl", "07_identity_reset.sql"), "-- executed by `post` (identity next value = max + 1)\n\n" + "".join(s + ";\n\n" for s in resets))
            out(f"  identity reset: {len(resets)} table(s)")
        state = load_json(p(a.run_dir, "state.json"), {})
        state["ddl_failures"] = fails
        save_json(p(a.run_dir, "state.json"), state)
    finally:
        tgt.close()
    out("post finished" + (f" - {total_fail} statement(s) FAILED (fix ddl/*.sql or the data, then run post again; finished statements are skipped)" if total_fail else "")
        + f"\nnext: migrate-db apply-code {a.run_dir}  (or validate)")
    return 1 if total_fail else 0


def cmd_apply_code(a):
    cfg = load_cfg(a.run_dir)
    tgt = open_engine(cfg, "target")
    try:
        r = codemod.apply(a.run_dir, tgt, a.only)
    finally:
        tgt.close()
    out(f"code objects: {r['applied']} applied, {r['failed']} failed, {r['todo']} still todo, {r['skipped']} skipped")
    return 1 if r["failed"] else 0


def cmd_validate(a):
    cfg = load_cfg(a.run_dir)
    mapping = _mapping(a.run_dir)
    only = [t.strip() for t in (a.tables or "").split(",") if t.strip()] or None
    src = open_engine(cfg, "source")
    tgt = open_engine(cfg, "target")
    try:
        s = validate_all(a.run_dir, mapping, src, tgt, only=only, detail_limit=a.detail_limit, batch=cfg.get("batch_size") or 5000)
    finally:
        src.close()
        tgt.close()
    out(f"validation {'PASSED' if s['ok'] else 'FAILED'}: {s['tables_ok']}/{s['tables']} tables match [{s['seconds']}s]")
    return 0 if s["ok"] else 1


def cmd_report(a):
    cfg = load_cfg(a.run_dir)
    final_report(a.run_dir, cfg, _mapping(a.run_dir))
    out(f"wrote {a.run_dir}/MIGRATION_REPORT.md")


def cmd_run(a):
    rc = 0
    for name, fn in (("create", cmd_create), ("copy", cmd_copy), ("post", cmd_post), ("apply-code", cmd_apply_code), ("validate", cmd_validate)):
        out(f"== {name}")
        r = fn(a) or 0
        if r and name in ("create", "copy"):
            out(f"stopped after {name} failed")
            cmd_report(a)
            return r
        rc = rc or r
    cmd_report(a)
    return rc


def cmd_status(a):
    cfg = load_cfg(a.run_dir)
    out(f"{a.run_dir}: {cfg['source']} -> {cfg['target']}")
    for f in ("preflight.json", "schema.json", "mapping.json", "plan.md", "validation.json", "MIGRATION_REPORT.md"):
        out(f"  {'✓' if os.path.exists(p(a.run_dir, f)) else '·'} {f}")
    st = load_json(p(a.run_dir, "state.json"), {})
    cp = st.get("copy", {})
    if cp:
        done = sum(1 for v in cp.values() if v.get("status") == "done")
        out(f"  copy: {done}/{len(cp)} tables done, {sum(v.get('rows', 0) for v in cp.values()):,} rows")
        for k, v in cp.items():
            if v.get("status") != "done":
                out(f"    ✗ {k}: {v.get('error')}")
    v = load_json(p(a.run_dir, "validation.json"), {})
    if v:
        out(f"  validation: {'PASSED' if v.get('ok') else 'FAILED'} {v.get('tables_ok')}/{v.get('tables')}")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="migrate-db", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)

    s = sp.add_parser("init", help="create a run folder")
    s.add_argument("run_dir")
    s.add_argument("--source", required=True, help="source URL, e.g. mssql://sa@localhost:1433/Shop?schema=dbo")
    s.add_argument("--target", required=True, help="target URL, e.g. postgres://app@localhost:5432/shop?schema=public")
    s.add_argument("--source-schema")
    s.add_argument("--target-schema")
    s.add_argument("--tables", help="comma-separated source tables to include (default: all)")
    s.add_argument("--exclude", action="append", help="regex of source tables to exclude (repeatable)")
    s.add_argument("--names", default="native", choices=["native", "preserve", "lower", "upper", "snake"])
    s.add_argument("--batch-size", type=int, default=5000)
    s.add_argument("--target-collation", help="MySQL/MariaDB table collation (default utf8mb4_bin when the source is case-sensitive)")
    s.add_argument("--force", action="store_true")
    s.set_defaults(fn=cmd_init)

    for name, fn, hlp in (("preflight", cmd_preflight, "check connections and permissions"),
                          ("introspect", cmd_introspect, "read the source schema"),
                          ("report", cmd_report, "write MIGRATION_REPORT.md"),
                          ("status", cmd_status, "show progress")):
        s = sp.add_parser(name, help=hlp)
        s.add_argument("run_dir")
        s.set_defaults(fn=fn)

    s = sp.add_parser("plan", help="build mapping.json, plan.md, ddl/ and code/")
    s.add_argument("run_dir")
    s.add_argument("--no-probe", action="store_true", help="skip data probes on the source (faster, less accurate)")
    s.add_argument("--force-code", action="store_true", help="overwrite translated code files in code/")
    s.set_defaults(fn=cmd_plan)

    def add_common_run(s):
        s.add_argument("run_dir")
        s.add_argument("--drop-existing", action="store_true", help="DROP target tables that already exist (data loss on the target)")
        s.add_argument("--force", action="store_true", help="continue although mapping.json has errors")
        s.add_argument("--tables")
        s.add_argument("--resume", action="store_true")
        s.add_argument("--batch-size", type=int)
        s.add_argument("--max-rejects", type=int, default=0, help="rows per table allowed to fail (written to rejects/); default 0")
        s.add_argument("--detail-limit", type=int, default=200000)
        s.add_argument("--only", choices=["views", "routines", "triggers"])

    for name, fn, hlp in (("create", cmd_create, "create tables on the target"),
                          ("copy", cmd_copy, "copy data"),
                          ("post", cmd_post, "constraints, indexes, foreign keys, identity reset"),
                          ("apply-code", cmd_apply_code, "create views/routines/triggers"),
                          ("validate", cmd_validate, "compare source and target"),
                          ("run", cmd_run, "create+copy+post+apply-code+validate+report")):
        s = sp.add_parser(name, help=hlp)
        add_common_run(s)
        s.set_defaults(fn=fn)

    a = ap.parse_args(argv)
    try:
        if hasattr(a, "run_dir"):
            a.run_dir = connmod.check_local_path(a.run_dir.rstrip("/"))
        rc = a.fn(a) or 0
    except Fatal as e:
        print(f"error: {e}", file=sys.stderr)
        rc = 2
    except KeyboardInterrupt:
        print("interrupted", file=sys.stderr)
        rc = 130
    sys.exit(rc)
