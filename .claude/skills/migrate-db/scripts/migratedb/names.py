"""Target naming policy: how source identifiers become target identifiers.

policy:
  native   - fold to the target's unquoted case (postgres: lower, oracle/db2: upper, others: keep)
  preserve - keep the source spelling exactly (always quoted in generated SQL)
  lower / upper
  snake    - CamelCase -> snake_case, then folded like 'native'
Names longer than the target limit are truncated with a short hash suffix; collisions get _2, _3...
"""
import re

from .util import short_hash


def snake(s):
    s = re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", s)
    s = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1_\2", s)
    s = re.sub(r"[\s\-]+", "_", s)
    return s.lower()


class Namer:
    def __init__(self, policy, ident_case, max_len):
        self.policy = policy or "native"
        self.case = ident_case
        self.max_len = max_len or 128

    def convert(self, name):
        p = self.policy
        if p == "snake":
            n = snake(name)
            if self.case == "upper":
                n = n.upper()
        elif p == "native":
            n = name.lower() if self.case == "lower" else name.upper() if self.case == "upper" else name
        elif p == "lower":
            n = name.lower()
        elif p == "upper":
            n = name.upper()
        else:
            n = name
        return self.fit(n)

    def fit(self, n, suffix=""):
        limit = self.max_len - len(suffix)
        if len(n) > limit:
            h = short_hash(n, 6)
            n = n[: limit - 7] + "_" + h
        return n + suffix

    def unique(self, n, used):
        """Make n unique (case-insensitively) within the set `used` and register it."""
        cand, i = n, 2
        while cand.lower() in used:
            cand = self.fit(n, f"_{i}")
            i += 1
        used.add(cand.lower())
        return cand
