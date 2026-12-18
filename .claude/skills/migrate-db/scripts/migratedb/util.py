"""Small shared helpers: output, JSON files, hashing, run-folder paths."""
import datetime as _dt
import decimal
import hashlib
import json
import os
import sys
import uuid


class Fatal(Exception):
    """An error that should stop the command with a clear message (no traceback)."""


def out(*args):
    print(*args, flush=True)


def warn(msg):
    print(f"! {msg}", file=sys.stderr, flush=True)


def _default(o):
    if isinstance(o, (_dt.datetime, _dt.date, _dt.time)):
        return o.isoformat()
    if isinstance(o, decimal.Decimal):
        return str(o)
    if isinstance(o, (bytes, bytearray, memoryview)):
        return bytes(o).hex()
    if isinstance(o, uuid.UUID):
        return str(o)
    if isinstance(o, set):
        return sorted(o)
    return str(o)


def load_json(path, default=None):
    if not os.path.exists(path):
        if default is not None:
            return default
        raise Fatal(f"missing file: {path} (run the earlier step first)")
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False, default=_default)
        f.write("\n")
    os.replace(tmp, path)


def write_text(path, text):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def read_text(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def short_hash(s, n=6):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:n]


def now_iso():
    return _dt.datetime.now(_dt.timezone.utc).replace(microsecond=0).isoformat()


def p(run_dir, *parts):
    return os.path.join(run_dir, *parts)


def split_statements(text):
    """Split a generated .sql file: statements end with ';' followed by a blank line.
    Comment-only chunks are dropped. A trailing ';' is removed (drivers execute one statement at a time)."""
    stmts = []
    for chunk in text.replace("\r\n", "\n").split(";\n\n"):
        lines = [ln for ln in chunk.split("\n") if not ln.strip().startswith("--")]
        s = "\n".join(lines).strip()
        if s.endswith(";"):
            s = s[:-1].rstrip()
        if s:
            stmts.append(s)
    return stmts


def fmt_ct(ct):
    """Human-readable canonical type, e.g. decimal(10,2), string(50), timestamp(6)."""
    if not ct:
        return "?"
    k = ct["kind"]
    if k == "decimal":
        if ct.get("precision") is None:
            return "decimal(*)"
        return f"decimal({ct['precision']},{ct.get('scale') or 0})"
    if k in ("string", "binary"):
        s = f"{k}({ct.get('length') if ct.get('length') is not None else '*'})"
        return s + (" fixed" if ct.get("fixed") else "")
    if k in ("time", "timestamp", "timestamptz") and ct.get("precision") is not None:
        return f"{k}({ct['precision']})"
    if k == "enum":
        return f"enum({len(ct.get('values') or [])} values)"
    if k == "other":
        return f"other({ct.get('native')})"
    s = k
    if ct.get("unsigned"):
        s += " unsigned"
    return s
