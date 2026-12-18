"""Engine registry."""


def get_engine(info):
    e = info.engine
    if e == "postgres":
        from .postgres import Postgres as cls
    elif e == "mysql":
        from .mysql import MySQL as cls
    elif e == "mariadb":
        from .mysql import MariaDB as cls
    elif e == "mssql":
        from .mssql import MSSQL as cls
    elif e == "oracle":
        from .oracle import Oracle as cls
    elif e == "db2":
        from .db2 import DB2 as cls
    elif e == "sqlite":
        from .sqlite import SQLite as cls
    else:
        raise ValueError(e)
    return cls(info)


SAME_FAMILY = [{"mysql", "mariadb"}]


def same_family(a, b):
    return a == b or any(a in f and b in f for f in SAME_FAMILY)
