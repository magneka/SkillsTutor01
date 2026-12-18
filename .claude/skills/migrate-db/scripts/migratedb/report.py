"""plan.md (review before migrating) and MIGRATION_REPORT.md (after)."""
import glob
import os
import re

from .code import STATUS_RE
from .util import fmt_ct, load_json, p, read_text, write_text

SEV_ORDER = {"error": 0, "warning": 1, "info": 2}


def _issues_md(issues, limit_info=60):
    lines = []
    by = {"error": [], "warning": [], "info": []}
    for i in issues:
        by.setdefault(i["severity"], []).append(i)
    for sev, title in (("error", "Errors (must fix before copying)"), ("warning", "Warnings (lossy or changed behaviour - review)"), ("info", "Info")):
        items = by.get(sev) or []
        if not items:
            continue
        lines.append(f"### {title} - {len(items)}\n")
        for i in items[: (limit_info if sev == "info" else 10 ** 6)]:
            where = ".".join(x for x in (i.get("table"), i.get("column")) if x)
            lines.append(f"- {'`' + where + '`: ' if where else ''}{i['message']}")
        if sev == "info" and len(items) > limit_info:
            lines.append(f"- ... {len(items) - limit_info} more in mapping.json")
        lines.append("")
    return lines


def plan_md(run_dir, cfg, mapping, model, code_stats):
    src, tgt = mapping["source"], mapping["target"]
    tables = [t for t in mapping["tables"] if not t.get("skip")]
    rows = sum(t.get("row_count") or 0 for t in tables)
    nerr = sum(1 for i in mapping["issues"] if i["severity"] == "error")
    nwarn = sum(1 for i in mapping["issues"] if i["severity"] == "warning")
    L = [f"# Migration plan: {src['engine']} → {tgt['engine']}", "",
         f"- Source: {cfg['source']} (schema `{src['schema'] or 'main'}`, {src['engine']} {src.get('version') or ''})",
         f"- Target: {cfg['target']} (schema `{tgt['schema'] or 'main'}`, {tgt['engine']} {tgt.get('version') or ''})",
         f"- Naming policy: `{mapping['names']}`",
         f"- Tables: {len(tables)} ({rows:,} rows), skipped: {sum(1 for t in mapping['tables'] if t.get('skip'))}",
         f"- Views: {len(mapping.get('views', []))}, routines: {len(model.get('routines', []))}, triggers: {len(model.get('triggers', []))}, sequences: {len(mapping.get('sequences', []))}",
         f"- **{nerr} errors, {nwarn} warnings**", ""]
    L += ["## Issues", ""] + (_issues_md(mapping["issues"]) or ["None.", ""])
    L += ["## Tables", "", "| Source | Target | Rows | Cols | PK | Unique | Checks | Indexes | FKs |", "|---|---|---:|---:|---|---:|---:|---:|---:|"]
    for t in tables:
        L.append(f"| {t['source']} | {t['target']} | {t.get('row_count') or 0:,} | {sum(1 for c in t['columns'] if not c.get('skip'))} | "
                 f"{'yes' if t.get('primary_key') else '**no**'} | {len(t.get('unique', []))} | {len(t.get('checks', []))} | {len(t.get('indexes', []))} | {len(t.get('foreign_keys', []))} |")
    L += ["", "## Column type mapping", "", "Columns whose type changes meaning or size are marked ⚠.", ""]
    for t in tables:
        L += [f"### {t['source']} → {t['target']}", "", "| Column | Source type | Canonical | Target type | Null | Default | Notes |", "|---|---|---|---|---|---|---|"]
        for c in t["columns"]:
            if c.get("skip"):
                L.append(f"| {c['source']} | {c.get('source_type')} | | **skipped** | | | |")
                continue
            changed = fmt_ct(c["source_ct"]) != fmt_ct(c["target_ct"]) or c.get("notes")
            name = c["source"] if c["source"] == c["target"] else f"{c['source']} → {c['target']}"
            notes = "; ".join(c.get("notes") or [])
            if c.get("identity"):
                notes = ("identity; " + notes) if notes else "identity"
            L.append(f"| {name} | {c.get('source_type')} | {fmt_ct(c['source_ct'])}{' → ' + fmt_ct(c['target_ct']) if fmt_ct(c['source_ct']) != fmt_ct(c['target_ct']) else ''} | "
                     f"{'⚠ ' if changed else ''}`{c['target_type']}` | {'' if c['nullable'] else 'NOT NULL'} | {('`' + str(c['default_sql']) + '`') if c.get('default_sql') is not None else ''} | {notes} |")
        L.append("")
        if t.get("checks"):
            L.append("Check constraints: " + "; ".join(f"`{ck['name']}`: `{ck['expression']}`" + (" (review)" if ck.get("status") == "review" else "") for ck in t["checks"]))
            L.append("")
    if code_stats:
        L += ["## Code objects", "",
              f"Views/routines/triggers are in `code/`. Machine-translated (status=auto): {code_stats.get('auto', 0)}; "
              f"need translation (status=todo): {code_stats.get('todo', 0)}; kept from earlier edits: {code_stats.get('kept', 0)}.", ""]
    L += ["## Change the plan", "", "Put durable changes in `overrides.json` and re-run `plan` (see SKILL.md):", "",
          "```json", '{ "tables": {"Src": {"target": "dst", "skip": false}},', '  "columns": {"Src.Col": {"type": "varchar(200)", "kind": "string", "length": 200, "nullable": true, "skip": false, "target": "col"}},',
          '  "drop": ["IX_Unwanted"] }', "```", ""]
    write_text(p(run_dir, "plan.md"), "\n".join(L))


def code_status(run_dir, tgt_engine):
    st = load_json(p(run_dir, "state.json"), {}).get("code", {})
    items = []
    for f in sorted(glob.glob(p(run_dir, "code", "*", f"*.{tgt_engine}.sql"))):
        rel = os.path.relpath(f, run_dir)
        m = STATUS_RE.search(read_text(f))
        items.append({"file": rel, "status": m.group(1) if m else "?", "applied": st.get(rel, {}).get("status"), "error": st.get(rel, {}).get("error")})
    return items


def final_report(run_dir, cfg, mapping):
    state = load_json(p(run_dir, "state.json"), {})
    val = load_json(p(run_dir, "validation.json"), {})
    src, tgt = mapping["source"], mapping["target"]
    tables = [t for t in mapping["tables"] if not t.get("skip")]
    copy = state.get("copy", {})
    L = [f"# Migration report: {src['engine']} → {tgt['engine']}", "",
         f"- Source: {cfg['source']} (schema `{src['schema'] or 'main'}`)", f"- Target: {cfg['target']} (schema `{tgt['schema'] or 'main'}`)", ""]
    ok = val.get("ok")
    L += ["## Result", "",
          f"**{'PASSED' if ok else 'NOT PASSED' if val else 'NOT VALIDATED'}** - {val.get('tables_ok', 0)}/{val.get('tables', 0)} tables match (row count + checksum of every row)"
          + (f", validated {val.get('validated_at')}" if val else ""), ""]
    L += ["## Tables", "", "| Table | Copied rows | Rejected | Copy time | Validation |", "|---|---:|---:|---:|---|"]
    vres = {r["table"]: r for r in val.get("results", [])}
    for t in tables:
        c = copy.get(t["source"], {})
        v = vres.get(t["target"], {})
        vtxt = "✓ match" if v.get("match") else ("✗ " + (v.get("error") or f"src {v.get('source_rows')} / tgt {v.get('target_rows')} rows, checksum differs")) if v else "-"
        L.append(f"| {t['target']} | {c.get('rows', '-') if c.get('status') == 'done' else '✗ ' + str(c.get('error', 'not copied'))[:80]} | {c.get('rejected', 0) or ''} | "
                 f"{str(c.get('seconds', '')) + 's' if c.get('seconds') is not None else ''} | {vtxt} |")
    L.append("")
    diffs = [r for r in val.get("results", []) if not r.get("match") and r.get("sample_differences")]
    if diffs:
        L += ["### Differences", ""]
        for r in diffs:
            L.append(f"- **{r['table']}**: " + "; ".join(
                f"key {d['key']}: {d['problem']}" + (" " + ", ".join(f"{k}: {v['source']!r} → {v['target']!r}" for k, v in list(d.get('columns', {}).items())[:3]) if d.get("columns") else "")
                for d in r["sample_differences"][:5]))
        L.append("")
    ddl = state.get("ddl_failures", {})
    if any(ddl.values()):
        L += ["## DDL statements that failed", ""]
        for f, items in ddl.items():
            for it in items:
                L.append(f"- `{f}`: `{it['statement'].splitlines()[0][:150]}` - {it['error']}")
        L.append("")
    obj = val.get("objects", {})
    if obj.get("problems") or obj.get("missing_views"):
        L += ["## Missing objects on the target", ""] + [f"- {x}" for x in obj.get("problems", [])] + \
             ([f"- views not created: {', '.join(obj['missing_views'])}"] if obj.get("missing_views") else []) + [""]
    items = code_status(run_dir, tgt["engine"])
    if items:
        L += ["## Code objects", "", "| File | Status | Applied |", "|---|---|---|"]
        for it in items:
            L.append(f"| {it['file']} | {it['status']} | {it['applied'] or '-'}{(': ' + it['error'][:120]) if it.get('error') else ''} |")
        todo = [i for i in items if i["status"] == "todo"]
        if todo:
            L += ["", f"**{len(todo)} object(s) still need translation** (status=todo). Machine-translated ones (status=auto) should be reviewed."]
        L.append("")
    warns = [i for i in mapping["issues"] if i["severity"] in ("error", "warning")]
    if warns:
        L += ["## Changes in behaviour to check in the application", ""] + _issues_md(warns)
    L += ["## Re-run", "", "```bash", f"scripts/migrate-db copy {run_dir} --tables <table>   # re-copy one table",
          f"scripts/migrate-db validate {run_dir}", f"scripts/migrate-db report {run_dir}", "```",
          f"Undo on the target: the statements in `ddl/99_drop.sql`.", ""]
    write_text(p(run_dir, "MIGRATION_REPORT.md"), "\n".join(L))
