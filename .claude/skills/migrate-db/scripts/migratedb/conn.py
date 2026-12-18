"""Connection URLs.

  postgres://user@host:5432/dbname?schema=public
  mysql://user@host:3306/dbname            (schema = the database)
  mariadb://user@host:3306/dbname
  mssql://user@host:1433/dbname?schema=dbo
  oracle://user@host:1521/SERVICE_NAME?schema=OWNER
  db2://user@host:50000/DBNAME?schema=OWNER
  sqlite:///absolute/path.db   or   sqlite:relative/path.db

Passwords: put them in env vars, not in the URL. Looked up in this order:
  1. password in the URL (discouraged; it is redacted in all output files)
  2. ?password_env=NAME  -> os.environ[NAME]
  3. MIGRATEDB_SOURCE_PASSWORD / MIGRATEDB_TARGET_PASSWORD (by role)
"""
import os
import re
from dataclasses import dataclass, field
from urllib.parse import parse_qsl, unquote, urlsplit

from .util import Fatal

SCHEMES = {
    "postgres": "postgres", "postgresql": "postgres", "pg": "postgres",
    "mysql": "mysql", "mariadb": "mariadb",
    "mssql": "mssql", "sqlserver": "mssql",
    "oracle": "oracle",
    "db2": "db2",
    "sqlite": "sqlite", "sqlite3": "sqlite",
}
DEFAULT_PORTS = {"postgres": 5432, "mysql": 3306, "mariadb": 3306, "mssql": 1433, "oracle": 1521, "db2": 50000}


@dataclass
class ConnInfo:
    engine: str
    role: str
    host: str = ""
    port: int = 0
    user: str = ""
    password: str = ""
    database: str = ""
    schema: str = ""
    path: str = ""
    params: dict = field(default_factory=dict)
    url: str = ""  # redacted

    def describe(self):
        if self.engine == "sqlite":
            return f"sqlite {self.path}"
        return f"{self.engine} {self.user}@{self.host}:{self.port}/{self.database}" + (f" schema={self.schema}" if self.schema else "")


def redact(url):
    return re.sub(r"(://[^:/@]+):[^@]*@", r"\1:***@", url)


def parse(url, role):
    """Parse a connection URL. role is 'source' or 'target' (used for the password env var)."""
    if not url:
        raise Fatal(f"no {role} connection URL")
    m = re.match(r"^([a-zA-Z0-9]+):", url)
    if not m or m.group(1).lower() not in SCHEMES:
        raise Fatal(f"unknown {role} URL scheme in {redact(url)!r}; use one of: {', '.join(sorted(set(SCHEMES.values())))}")
    engine = SCHEMES[m.group(1).lower()]
    info = ConnInfo(engine=engine, role=role, url=redact(url))
    if engine == "sqlite":
        rest = url[len(m.group(0)):]
        rest, _, query = rest.partition("?")
        if rest.startswith("///"):
            path = rest[2:]
        elif rest.startswith("//"):
            path = rest[2:]
        else:
            path = rest
        info.path = unquote(path)
        info.params = dict(parse_qsl(query))
        info.schema = "main"
        return info
    u = urlsplit(url)
    info.host = u.hostname or "localhost"
    info.port = u.port or DEFAULT_PORTS[engine]
    info.user = unquote(u.username or "")
    info.database = unquote(u.path.lstrip("/"))
    info.params = dict(parse_qsl(u.query))
    info.schema = info.params.pop("schema", "")
    pw = unquote(u.password) if u.password else ""
    if not pw and info.params.get("password_env"):
        pw = os.environ.get(info.params["password_env"], "")
    if not pw:
        pw = os.environ.get(f"MIGRATEDB_{role.upper()}_PASSWORD", "")
    info.password = pw
    if os.environ.get("MIGRATEDB_IN_DOCKER") == "1" and info.host in ("localhost", "127.0.0.1", "::1"):
        info.host = "host.docker.internal"
    if not info.database and engine not in ("mysql", "mariadb"):
        raise Fatal(f"{role} URL needs a database/service name: {redact(url)}")
    return info


def check_local_path(path):
    """Inside the runner container only the current directory is mounted at /work."""
    if os.environ.get("MIGRATEDB_IN_DOCKER") == "1" and os.path.isabs(path) and not path.startswith("/work"):
        host = os.environ.get("MIGRATEDB_HOST_PWD", "")
        if host and path.startswith(host):
            return "/work" + path[len(host):]
        raise Fatal(f"{path} is outside the current directory, which is the only folder the runner container can see. "
                    "cd to a parent folder or use a relative path (or set MIGRATEDB_NATIVE=1).")
    return path
