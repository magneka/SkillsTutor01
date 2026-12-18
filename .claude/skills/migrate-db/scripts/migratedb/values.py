"""Canonical types, default-value parsing, value coercion and checksum normalization.

Canonical type (ct) = dict with "kind" plus optional attributes:
  bool | int16 | int32 | int64 (unsigned) | decimal(precision, scale; precision None = unbounded)
  float32 | float64 | string(length, fixed, unicode) | text | binary(length, fixed) | blob
  date | time(precision) | timestamp(precision) | timestamptz(precision) | interval
  uuid | json | xml | enum(values) | other(native)

Data flows  source driver value -> source.read_fix -> coerce(target kind) -> target.write_fix -> target driver.
Validation reads both sides through read_fix + coerce and compares normalize() output.
"""
import datetime as dt
import decimal
import json
import re
import uuid

D = decimal.Decimal
UTC = dt.timezone.utc
INT_KINDS = ("int16", "int32", "int64")
STRINGISH = ("string", "text", "enum", "xml", "other", "interval", "json")


def ct(kind, **kw):
    d = {"kind": kind}
    d.update({k: v for k, v in kw.items() if v is not None and v is not False})
    return d


def int_kind_for_precision(p):
    if p is None:
        return None
    if p <= 4:
        return "int16"
    if p <= 9:
        return "int32"
    if p <= 18:
        return "int64"
    return None


# ---------------------------------------------------------------- defaults

_NOW = {"now()", "current_timestamp", "current_timestamp()", "getdate()", "sysdatetime()", "systimestamp", "sysdate",
        "localtimestamp", "localtimestamp()", "current timestamp", "datetime('now')", "getutcdate()", "sysutcdatetime()",
        "sysdatetimeoffset()", "statement_timestamp()", "transaction_timestamp()", "clock_timestamp()", "now(6)",
        "current_timestamp(6)", "current_timestamp(3)", "utc_timestamp()", "current_timestamp(0)", "now(3)",
        "datetime('now','localtime')", "datetime(current_timestamp)", "strftime('%y-%m-%d %h:%m:%s','now')"}
_TODAY = {"current_date", "current_date()", "curdate()", "current date", "date('now')", "trunc(sysdate)",
          "cast(getdate() as date)", "convert(date,getdate())", "convert([date],getdate())"}
_UUID = {"gen_random_uuid()", "uuid_generate_v4()", "newid()", "uuid()", "sys_guid()", "newsequentialid()", "uuid_v4()"}


def parse_default(raw, engine, kind=None, extra=""):
    """Turn a catalog default expression into {"kind": literal|null|now|today|uuid|sequence|expr, "value", "raw"}."""
    if raw is None:
        return None
    s = str(raw).strip()
    if s == "":
        return None
    out = {"raw": s}
    # MySQL 8: string literals are shown unquoted unless the default is an expression (EXTRA has DEFAULT_GENERATED).
    if engine == "mysql" and "DEFAULT_GENERATED" not in (extra or "").upper():
        if s.upper() == "NULL" and kind not in ("string", "text", "enum"):
            return None
        if kind == "bool":
            out.update(kind="literal", value=s not in ("0", "b'0'"))
            return out
        if kind in INT_KINDS or kind in ("decimal", "float32", "float64"):
            v = _num(s)
            if v is not None:
                out.update(kind="literal", value=v)
                return out
        if s.startswith("b'"):
            out.update(kind="literal", value=int(s[2:-1] or "0", 2))
            return out
        if s.upper() in ("CURRENT_TIMESTAMP",) or s.upper().startswith("CURRENT_TIMESTAMP("):
            out.update(kind="now")
            return out
        out.update(kind="literal", value=s)
        return out
    # strip wrapping parens (SQL Server ((0)), ('x'); sqlite (datetime('now')))
    while s.startswith("(") and s.endswith(")") and _balanced(s[1:-1]):
        s = s[1:-1].strip()
    if engine == "mysql" and s.startswith("_") and "'" in s:  # charset introducer _utf8mb4\'x\'
        s = s.replace("\\'", "'")
        s = s[s.index("'"):]
    if engine == "postgres":
        s = re.sub(r"::[\w\s\".\[\]()]+$", "", s).strip()  # 'abc'::character varying
        while s.startswith("(") and s.endswith(")") and _balanced(s[1:-1]):
            s = s[1:-1].strip()
        s = re.sub(r"::[\w\s\".\[\]()]+$", "", s).strip()
    low = re.sub(r"\s+", " ", s.lower())
    if low == "null":
        return None
    if low.startswith("nextval(") or low.endswith(".nextval") or low.endswith(".nextval()") or "iseq$$" in low:
        out.update(kind="sequence")
        return out
    m = re.match(r"^[nN]?'(.*)'$", s, re.S)
    if m:
        v = m.group(1).replace("''", "'")
        if kind == "bool":
            out.update(kind="literal", value=v.lower() in ("1", "t", "true", "y", "yes"))
        else:
            out.update(kind="literal", value=v)
        return out
    if low in ("true", "false"):
        out.update(kind="literal", value=low == "true")
        return out
    v = _num(s)
    if v is not None:
        if kind == "bool":
            v = bool(v)
        out.update(kind="literal", value=v)
        return out
    compact = low.replace(" ", "") if "(" in low else low
    if low in _NOW or compact in {x.replace(" ", "") for x in _NOW}:
        out.update(kind="now")
    elif low in _TODAY or compact in {x.replace(" ", "") for x in _TODAY}:
        out.update(kind="today")
    elif low in _UUID:
        out.update(kind="uuid")
    elif re.match(r"^(date|timestamp|time)\s+'[^']*'$", low):  # DATE '2020-01-01'
        out.update(kind="literal", value=s[s.index("'") + 1:-1])
    else:
        out.update(kind="expr", value=s)
    return out


def _num(s):
    if re.match(r"^[+-]?\d+$", s):
        return int(s)
    if re.match(r"^[+-]?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?$", s):
        return D(s)
    return None


def _balanced(s):
    depth, q = 0, False
    for ch in s:
        if ch == "'":
            q = not q
        elif not q:
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth < 0:
                    return False
    return depth == 0 and not q


# ---------------------------------------------------------------- coercion

def _to_time(v):
    if isinstance(v, dt.time):
        return v.replace(tzinfo=None) if v.tzinfo else v
    if isinstance(v, dt.timedelta):
        secs = int(v.total_seconds())
        if secs < 0 or secs >= 86400:
            raise ValueError(f"time value out of range: {v}")
        return (dt.datetime.min + v).time()
    if isinstance(v, dt.datetime):
        return v.time()
    if isinstance(v, str):
        return dt.time.fromisoformat(_fix_iso(v.strip()))
    if isinstance(v, (D, int, float)):  # seconds since midnight
        return (dt.datetime.min + dt.timedelta(seconds=float(v))).time()
    raise ValueError(f"cannot convert {type(v).__name__} to time")


def _fix_iso(s):
    # Python <3.11 is strict about fractional digits; normalise to 6 digits; also 'Z'
    s = s.replace("Z", "+00:00")
    m = re.match(r"^(.*?[T ]?\d{2}:\d{2}:\d{2})\.(\d+)(.*)$", s)
    if m:
        s = f"{m.group(1)}.{(m.group(2) + '000000')[:6]}{m.group(3)}"
    return s


def _to_datetime(v):
    if isinstance(v, dt.datetime):
        return v
    if isinstance(v, dt.date):
        return dt.datetime(v.year, v.month, v.day)
    if isinstance(v, str):
        s = v.strip()
        if s.startswith("0000-00-00"):
            return None
        return dt.datetime.fromisoformat(_fix_iso(s))
    if isinstance(v, (int, float, D)):  # unix epoch seconds (sqlite)
        return dt.datetime.fromtimestamp(float(v), UTC).replace(tzinfo=None)
    raise ValueError(f"cannot convert {type(v).__name__} to timestamp")


def _uuid_str(v):
    if isinstance(v, uuid.UUID):
        return str(v)
    if isinstance(v, (bytes, bytearray, memoryview)):
        b = bytes(v)
        if len(b) == 16:
            return str(uuid.UUID(bytes=b))
        v = b.decode("ascii")
    s = str(v).strip()
    try:
        return str(uuid.UUID(s))
    except ValueError:
        return s


def to_text(v):
    if isinstance(v, str):
        return v
    if isinstance(v, (dict, list)):
        return json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    if isinstance(v, (bytes, bytearray, memoryview)):
        b = bytes(v)
        try:
            return b.decode("utf-8")
        except UnicodeDecodeError:
            return b.hex()
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (dt.datetime, dt.date, dt.time)):
        return v.isoformat(sep=" ") if isinstance(v, dt.datetime) else v.isoformat()
    if isinstance(v, dt.timedelta):
        return str(v)
    if isinstance(v, uuid.UUID):
        return str(v)
    if hasattr(v, "read"):
        return v.read()
    return str(v)


def coerce_fn(kind):
    """Return f(value) converting a python value to the canonical python representation for `kind`."""
    if kind == "bool":
        def f(v):
            if isinstance(v, bool):
                return v
            if isinstance(v, (bytes, bytearray)):
                return int.from_bytes(bytes(v), "big") != 0
            if isinstance(v, str):
                return v.strip().lower() in ("1", "t", "true", "y", "yes", "on")
            return bool(v)
        return f
    if kind in INT_KINDS:
        def f(v):
            if isinstance(v, bool):
                return int(v)
            if isinstance(v, (bytes, bytearray)):
                return int.from_bytes(bytes(v), "big")
            if isinstance(v, float):
                if v != int(v):
                    raise ValueError(f"non-integer value {v} for integer column")
                return int(v)
            if isinstance(v, D):
                if v != v.to_integral_value():
                    raise ValueError(f"non-integer value {v} for integer column")
                return int(v)
            return int(v)
        return f
    if kind == "decimal":
        def f(v):
            if isinstance(v, D):
                return v
            if isinstance(v, bool):
                return D(int(v))
            if isinstance(v, float):
                return D(repr(v))
            return D(str(v).strip())
        return f
    if kind in ("float32", "float64"):
        return lambda v: float(v)
    if kind in ("binary", "blob"):
        def f(v):
            if isinstance(v, (bytes, bytearray, memoryview)):
                return bytes(v)
            if hasattr(v, "read"):
                return bytes(v.read())
            if isinstance(v, str):
                return v.encode("utf-8")
            if isinstance(v, uuid.UUID):
                return v.bytes
            return bytes(v)
        return f
    if kind == "date":
        def f(v):
            if isinstance(v, dt.datetime):
                return v.date()
            if isinstance(v, dt.date):
                return v
            r = _to_datetime(v)
            return r.date() if r else None
        return f
    if kind == "time":
        return _to_time
    if kind == "timestamp":
        def f(v):
            r = _to_datetime(v)
            if r is not None and r.tzinfo is not None:
                r = r.astimezone(UTC).replace(tzinfo=None)
            return r
        return f
    if kind == "timestamptz":
        def f(v):
            r = _to_datetime(v)
            if r is not None and r.tzinfo is None:
                r = r.replace(tzinfo=UTC)
            return r
        return f
    if kind == "uuid":
        return _uuid_str
    return to_text  # string, text, enum, json, xml, interval, other


# ---------------------------------------------------------------- normalization (validation)

def normalize_fn(tct, sct, oracle_pair=False):
    """Return f(canonical value) -> comparable string. tct = target canonical type, sct = source canonical type."""
    kind = tct["kind"]
    null = "\x00N"

    def wrap(g):
        def f(v):
            if v is None:
                return null
            if oracle_pair and isinstance(v, str) and v == "":
                return null
            return g(v)
        return f

    if kind == "bool":
        return wrap(lambda v: "1" if v else "0")
    if kind in INT_KINDS:
        return wrap(lambda v: str(int(v)))
    if kind == "decimal":
        scale = tct.get("scale") if tct.get("precision") is not None else None

        def g(v):
            d = D(v)
            if scale is not None:
                d = d.quantize(D(1).scaleb(-scale), rounding=decimal.ROUND_HALF_UP)
            d = d.normalize()
            return format(d, "f")
        return wrap(g)
    if kind in ("float32", "float64"):
        digits = 6 if "float32" in (kind, sct.get("kind")) else 15
        return wrap(lambda v: format(float(v), f".{digits}g"))
    if kind in ("string", "enum") or kind == "text":
        fixed = bool(tct.get("fixed") or sct.get("fixed"))
        if fixed:
            return wrap(lambda v: v.rstrip(" "))
        return wrap(lambda v: v)
    if kind in ("binary", "blob"):
        fixed = bool(tct.get("fixed") or sct.get("fixed"))
        return wrap(lambda v: (v.rstrip(b"\x00") if fixed else v).hex())
    if kind == "date":
        return wrap(lambda v: v.isoformat())
    if kind in ("time", "timestamp", "timestamptz"):
        prec = min(_prec(tct), _prec(sct))

        def g(v):
            if isinstance(v, dt.datetime) and v.tzinfo is not None:
                v = v.astimezone(UTC).replace(tzinfo=None)
            us = v.microsecond
            q = 10 ** (6 - prec)
            r = int(D(us / q).quantize(D(1), rounding=decimal.ROUND_HALF_UP)) * q
            if isinstance(v, dt.datetime):
                v = v.replace(microsecond=0) + dt.timedelta(microseconds=r)
                return v.isoformat(sep=" ")
            full = dt.datetime.combine(dt.date(2000, 1, 1), v.replace(microsecond=0)) + dt.timedelta(microseconds=r)
            return full.time().isoformat()
        return wrap(g)
    if kind == "uuid":
        return wrap(lambda v: v.lower())
    if kind == "json":
        def g(v):
            try:
                return json.dumps(json.loads(v, parse_float=D, parse_int=D), sort_keys=True, separators=(",", ":"),
                                  ensure_ascii=False, default=lambda d: format(d.normalize(), "f"))
            except (ValueError, TypeError):
                return v
        return wrap(g)
    if kind == "xml":
        return wrap(lambda v: re.sub(r">\s+<", "><", v.strip()))
    return wrap(lambda v: v.strip())


def _prec(t):
    k = t["kind"]
    if k not in ("time", "timestamp", "timestamptz"):
        return 6
    p = t.get("precision")
    return 6 if p is None else max(0, min(6, int(p)))
