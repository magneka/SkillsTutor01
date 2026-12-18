"""Views, routines (procedures/functions/packages) and triggers.

Layout:  code/<kind>/<name>.source.sql   original source (never executed)
         code/<kind>/<name>.<target>.sql  what will be created on the target
The first line of each target file carries the status:
  -- migrate-db: status=todo        not translated yet  -> skipped by apply-code
  -- migrate-db: status=auto        machine-translated (sqlglot) -> applied, but review it
  -- migrate-db: status=translated  translated by hand/LLM -> applied
  -- migrate-db: status=reviewed    checked by a person -> applied
  -- migrate-db: status=skip        do not migrate
A target file may hold several statements separated by a line containing only '/' (or 'GO').
"""
import glob
import os
import re

from .engines import same_family
from .engines.base import fmt_err
from .names import Namer
from .translate import translate
from .util import load_json, out, p, read_text, save_json, write_text

STATUS_RE = re.compile(r"^--\s*migrate-db:.*?status=(\w+)", re.M)
APPLY = ("auto", "translated", "reviewed")


def _safe(name):
    return re.sub(r"[^A-Za-z0-9_.$#-]", "_", name)


def _header(status, kind, name, target, src_engine, tgt_engine, note=""):
    lines = [f"-- migrate-db: status={status} kind={kind} source={name} target={target}",
             f"-- Translate from {src_engine} to {tgt_engine}. Statuses: todo | auto | translated | reviewed | skip.",
             "-- Create the object under the target name above; separate several statements with a line containing only '/'."]
    if note:
        lines.append(f"-- Note: {note}")
    return "\n".join(lines) + "\n"


def prepare(run_dir, model, mapping, src, tgt, force=False):
    """Write source + target files. Existing target files are kept unless their status is todo/auto or force=True."""
    namer = Namer(mapping.get("names", "native"), tgt.ident_case, tgt.max_ident)
    table_map = {t["source"]: t["target"] for t in mapping["tables"] if not t.get("skip")}
    view_map = {v["source"]: v["target"] for v in mapping.get("views", [])}
    rel_map = {**table_map, **view_map}
    col_map = {}
    for t in mapping["tables"]:
        for c in t.get("columns", []):
            col_map.setdefault(c["source"], c["target"])
    schema = tgt.schema if tgt.name not in ("sqlite", "mysql", "mariadb") else None
    stats = {"views": 0, "routines": 0, "triggers": 0, "auto": 0, "todo": 0, "kept": 0}

    def write_pair(kind, name, target, source_sql, target_sql, status, note=""):
        d = p(run_dir, "code", kind)
        write_text(os.path.join(d, f"{_safe(name)}.source.sql"), f"-- {src.name} source of {kind[:-1]} {name}\n{source_sql.rstrip()}\n")
        tpath = os.path.join(d, f"{_safe(name)}.{tgt.name}.sql")
        if os.path.exists(tpath) and not force:
            m = STATUS_RE.search(read_text(tpath))
            if m and m.group(1) not in ("todo", "auto"):
                stats["kept"] += 1
                return
        write_text(tpath, _header(status, kind[:-1], name, target, src.name, tgt.name, note) + target_sql.rstrip() + "\n")
        stats[kind] += 1
        stats["auto" if status == "auto" else "todo"] += 1

    for v in model.get("views", []):
        target = view_map.get(v["name"]) or namer.convert(v["name"])
        body, err = translate(v["sql"], src.sqlglot_dialect, tgt.sqlglot_dialect, rel_map, col_map, schema, namer.convert)
        note = "materialized view in the source: created as a plain view" if v.get("materialized") else ""
        if body is None:
            write_pair("views", v["name"], target, v["sql"], f"-- automatic translation failed: {err}\n-- {tgt.view_sql(target, '<SELECT ...>')}", "todo", note)
        else:
            if src.name == "db2" or tgt.name == "db2":
                note = (note + "; " if note else "") + "sqlglot has no Db2 dialect (generic ANSI SQL used): check functions and date arithmetic"
            write_pair("views", v["name"], target, v["sql"], tgt.view_sql(target, body), "auto", note)
    fam = same_family(src.name, tgt.name)
    renamed = any(t["source"] != t["target"] for t in mapping["tables"] if not t.get("skip")) or \
        any(c["source"] != c["target"] for t in mapping["tables"] for c in t.get("columns", []))
    verbatim_status = "todo" if renamed else "auto"
    verbatim_note = ("same SQL family, but tables/columns were renamed: update the names, then set status=translated"
                     if renamed else "same SQL family: copied verbatim")
    for r in model.get("routines", []):
        kind_dir = "routines"
        stub = f"-- TODO: translate this {r['kind']} ({r.get('language', '')}) to {tgt.name}. See {_safe(r['name'])}.source.sql"
        if fam:
            write_pair(kind_dir, r["name"], r["name"], r["source"], r["source"], verbatim_status, verbatim_note)
        else:
            write_pair(kind_dir, r["name"], namer.convert(r["name"]), r["source"], stub, "todo")
    for tr in model.get("triggers", []):
        stub = f"-- TODO: translate this trigger on {tr.get('table')} to {tgt.name}. See {_safe(tr['name'])}.source.sql"
        if fam:
            write_pair("triggers", tr["name"], tr["name"], tr["source"], tr["source"], verbatim_status, verbatim_note)
        else:
            write_pair("triggers", tr["name"], namer.convert(tr["name"]), tr["source"], stub, "todo",
                       f"table {tr.get('table')} -> {table_map.get(tr.get('table'), '?')}")
    return stats


def _statements(text, engine):
    body = "\n".join(ln for ln in text.splitlines() if not re.match(r"^--\s*(migrate-db:|Translate from|Create the object|Note:)", ln))
    parts = re.split(r"(?m)^\s*(?:/|GO)\s*$", body)
    stmts = []
    for s in parts:
        s = s.strip()
        if not s or all(ln.strip().startswith("--") or not ln.strip() for ln in s.splitlines()):
            continue
        if engine != "oracle" or not re.search(r"\b(BEGIN|DECLARE|IS|AS)\b[\s\S]*\bEND\b", s, re.I):
            s = s.rstrip(";").rstrip()
        stmts.append(s)
    return stmts


def apply(run_dir, tgt, only=None):
    """Create code objects whose status is auto/translated/reviewed. Views are retried until no progress (dependency order)."""
    state = load_json(p(run_dir, "state.json"), {})
    cstate = state.setdefault("code", {})
    results = {"applied": 0, "failed": 0, "todo": 0, "skipped": 0}
    order = ["views", "routines", "triggers"] if not only else [only]
    for kind in order:
        files = sorted(glob.glob(p(run_dir, "code", kind, f"*.{tgt.name}.sql")))
        pending = []
        for f in files:
            text = read_text(f)
            m = STATUS_RE.search(text)
            status = m.group(1) if m else "todo"
            rel = os.path.relpath(f, run_dir)
            if status == "skip":
                results["skipped"] += 1
                cstate[rel] = {"status": "skipped"}
            elif status not in APPLY:
                results["todo"] += 1
                cstate[rel] = {"status": "todo"}
            elif cstate.get(rel, {}).get("status") == "applied" and cstate[rel].get("mtime") == os.path.getmtime(f):
                results["applied"] += 1
            else:
                pending.append((rel, f, text))
        rounds = 6 if kind == "views" else 1
        for _ in range(rounds):
            still = []
            for rel, f, text in pending:
                err = None
                for s in _statements(text, tgt.name):
                    try:
                        tgt.run(s)
                    except Exception as e:
                        err = fmt_err(e)
                        break
                if err:
                    still.append((rel, f, text))
                    cstate[rel] = {"status": "failed", "error": err}
                else:
                    cstate[rel] = {"status": "applied", "mtime": os.path.getmtime(f)}
                    results["applied"] += 1
                    out(f"  ✓ {rel}")
            if not still or len(still) == len(pending):
                pending = still
                break
            pending = still
        for rel, f, text in pending:
            results["failed"] += 1
            out(f"  ✗ {rel}\n    {cstate[rel]['error']}")
    save_json(p(run_dir, "state.json"), state)
    return results
