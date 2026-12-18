# Connections

## URL formats

| Engine | URL | Default schema |
|---|---|---|
| PostgreSQL | `postgres://user@host:5432/dbname?schema=public` (extra libpq params like `sslmode=require` are passed through) | `public` |
| MySQL | `mysql://user@host:3306/dbname` | the database |
| MariaDB | `mariadb://user@host:3306/dbname` | the database |
| SQL Server | `mssql://user@host:1433/dbname?schema=dbo` (`tds_version=7.4` default) | `dbo` |
| Oracle | `oracle://user@host:1521/SERVICE_NAME?schema=OWNER` (service name, e.g. `FREEPDB1`, `ORCLPDB1`) | the user (UPPER) |
| Db2 | `db2://user@host:50000/DBNAME?schema=OWNER` (extra CLI keywords such as `SECURITY=SSL` are passed through) | the user (UPPER) |
| SQLite | `sqlite:relative/path.db` or `sqlite:///abs/path.db` | `main` |

Passwords are resolved in this order:
1. A password in the URL. Discouraged: it is never stored and is redacted in output.
2. `?password_env=VAR_NAME`.
3. `MIGRATEDB_SOURCE_PASSWORD` / `MIGRATEDB_TARGET_PASSWORD`.

## Networking from the runner container

- `localhost`/`127.0.0.1` → `host.docker.internal` (automatic). This reaches ports published on the host.
- A database in another compose project: `export MIGRATEDB_DOCKER_NETWORK=<project>_default` and use the service/container name as the host, with the *container* port.
- Remote/cloud databases: use the real hostname. The container has normal outbound network access.
- `MIGRATEDB_NATIVE=1` runs with the host's `python3` instead (install `scripts/requirements.txt`; `ibm_db` only on x86-64).

## Privileges

**Source (read-only is enough):**

| Engine | Needed |
|---|---|
| postgres | `CONNECT`, `USAGE` on the schema, `SELECT` on the tables. `pg_get_functiondef` needs nothing extra |
| mysql/mariadb | `SELECT`, `SHOW VIEW`. `SHOW_ROUTINE` (MySQL 8.0.20+) or `SELECT` on `mysql.proc` for routine bodies. `TRIGGER` for trigger bodies |
| mssql | `db_datareader` + `VIEW DEFINITION` |
| oracle | `CREATE SESSION`; `SELECT` on the owner's tables (or `SELECT ANY TABLE`); `ALL_*` views show only what you can access. `SELECT_CATALOG_ROLE` helps |
| db2 | `CONNECT`, `SELECT` on the tables and on `SYSCAT` views |
| sqlite | read access to the file (opened `mode=ro`) |

**Target:**

| Engine | Needed |
|---|---|
| postgres | `CREATE` on the schema (or the database if the schema must be created) |
| mysql/mariadb | `CREATE, ALTER, INDEX, REFERENCES, INSERT, SELECT, DELETE, DROP` on the database. `CREATE VIEW, CREATE ROUTINE, TRIGGER` for code objects |
| mssql | `db_ddladmin` + `db_datawriter` + `db_datareader`. `ALTER` on the table for `IDENTITY_INSERT`/`DBCC CHECKIDENT` (owner/ddladmin) |
| oracle | `CREATE TABLE, CREATE VIEW, CREATE SEQUENCE, CREATE PROCEDURE, CREATE TRIGGER`, quota on the tablespace. When writing to another schema: `CREATE ANY TABLE` etc. |
| db2 | `CREATETAB`, `IMPLICIT_SCHEMA` (or `CREATEIN` on an existing schema), `BINDADD` for SQL PL routines |
| sqlite | write access to the folder |
