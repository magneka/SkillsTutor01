---
name: migrate-db
description: Migrate (convert) a database between PostgreSQL, MySQL, MariaDB, SQL Server (MSSQL), Oracle, IBM Db2 and SQLite - schema, data, constraints, indexes, identities, views, procedures and triggers - with a reviewed type mapping, resumable data copy and a per-row checksum validation of source vs target. Use when the user wants to move, convert, port or copy a database/schema from one engine to another (e.g. "migrate our SQL Server db to Postgres", "convert this Oracle schema to MySQL", "move the SQLite file into Db2").
---

# migrate-db

Moves one schema from a source database to a target database of another (or the same) engine:
**postgres · mysql · mariadb · mssql · oracle · db2 · sqlite** in any direction.

The tool is the `migratedb` Python package in `scripts/`. It runs inside a Docker runner image that has every driver installed, so nothing needs installing on the host.

```bash
M=.claude/skills/migrate-db/scripts/migrate-db     # wrapper; builds the runner image on first use (~1-2 min)
$M --help
```

The pipeline. Every step writes into one **run folder**, e.g. `db-migrations/mssql-to-postgres/`:

| Step | Command | Writes / does |
|---|---|---|
| 1 | `init` | `migration.json`: URLs (never passwords), scope, naming policy |
| 2 | `preflight` | `preflight.json`: connectivity, versions, charset, permissions, existing target tables |
| 3 | `introspect` | `schema.json`: neutral model of the source (read-only) |
| 4 | `plan` | `mapping.json`, `plan.md`, `ddl/*.sql`, `code/**`. Runs read-only data probes on the source |
| ✋ | **checkpoint 1** | the user approves the mapping |
| ✋ | **checkpoint 2** | translate code objects; the user approves or skips them |
| 5 | `create` | creates the schema and tables on the target (`ddl/00`, `ddl/01`) |
| 6 | `copy` | streams data in batches with bulk inserts; resumable (`--resume`); bad rows go to `rejects/` |
| 7 | `post` | unique/check constraints, indexes, FKs, sequences, comments (`ddl/02-06`); resets identities to max+1 |
| 8 | `apply-code` | creates views/routines/triggers whose status is auto/translated/reviewed |
| 9 | `validate` | `validation.json`: row counts + an order-independent checksum of every normalized row + object check |
| 10 | `report` | `MIGRATION_REPORT.md` |

`run` = steps 5-10 in one go. `status` shows progress.

## Safety rules (always)

- **The source is never written to.** It is opened read-only (SQLite) or only queried. Recommend a read-only account.
- **Confirm the target with the user before `create`/`run`.** Show the engine, host, database and schema. Never pass `--drop-existing` unless the user explicitly agreed that those target tables may be dropped. `create` refuses to touch existing tables without that flag.
- **Passwords never go in URLs, files or chat output.** Use env vars `MIGRATEDB_SOURCE_PASSWORD` / `MIGRATEDB_TARGET_PASSWORD`. Ask the user to put them in a git-ignored file and source it per command:
  ```bash
  # db-migrations/.env   (add db-migrations/.env to .gitignore)
  export MIGRATEDB_SOURCE_PASSWORD='...'
  export MIGRATEDB_TARGET_PASSWORD='...'
  ```
  `source db-migrations/.env && $M preflight db-migrations/x`. Never `cat` or echo that file.
- **Nothing is "done" until `validate` passes.** Report failures with their output. Never hand-edit `validation.json` or claim equivalence for untested code objects.

## Steps

### 0. Intake (ask what you can't infer)
- **Source and target.** Engine, host:port, database/service name, schema, user. URL formats are in `references/connections.md`:
  `postgres://u@h:5432/db?schema=public` · `mysql://u@h:3306/db` · `mariadb://…` · `mssql://u@h:1433/db?schema=dbo` · `oracle://u@h:1521/SERVICE?schema=OWNER` · `db2://u@h:50000/DB?schema=OWNER` · `sqlite:path/file.db`.
  Host `localhost` is rewritten to `host.docker.internal` automatically. For DBs in other containers, set `MIGRATEDB_DOCKER_NETWORK=<network>` and use the container name as host.
- **Scope:** all tables, `--tables a,b`, or `--exclude <regex>` (repeatable).
- **Naming** (`--names`):

  | Policy | Effect |
  |---|---|
  | `native` (default) | Folds case the way the target does for unquoted names (Postgres → lower, Oracle/Db2 → UPPER, others keep) |
  | `snake` | `OrderItems` → `order_items` (`ORDER_ITEMS` on Oracle/Db2). Recommend it when moving CamelCase names into Postgres/Oracle/Db2 |
  | `preserve` | Keeps names exactly (the app must quote them) |

- Whether the target schema is empty or may be overwritten.
- Downtime. This tool does an **offline copy**: writes to the source during the copy are not captured. For near-zero downtime, tell the user they need CDC tooling (Debezium, AWS DMS, GoldenGate…); that is out of scope.

The run folder and any SQLite files must be **under the current directory**, because only that directory is mounted into the runner.

### 1-3. init, preflight, introspect
```bash
$M init db-migrations/mssql-to-pg --source 'mssql://sa@localhost:1433/Shop?schema=dbo' --target 'postgres://app@localhost:5432/shop?schema=public' --names snake
source db-migrations/.env && $M preflight db-migrations/mssql-to-pg
source db-migrations/.env && $M introspect db-migrations/mssql-to-pg
```
Fix any preflight failure first: connectivity, permission to create tables, wrong schema, no tables found.

### 4. plan → checkpoint 1
```bash
source db-migrations/.env && $M plan db-migrations/mssql-to-pg     # --no-probe skips the data probes on huge DBs
```
Read `plan.md` yourself. Then give the user a short summary:
- table and row counts
- every **error**: these must be fixed before `create`; it refuses unless `--force`
- the important **warnings**: lossy or behaviour-changing conversions, e.g. Oracle `''`→NULL, time zones dropped, `unbounded numeric -> decimal(38,10)`, MySQL case-insensitive collation, identity dropped on SQLite, untranslated defaults, skipped FKs/indexes
- the naming result

The probes do these things:
- infer integer types for unbounded `NUMBER`/`NUMERIC` columns
- check SQLite `typeof()` against the declared types
- count `''` values in NOT NULL columns when the target is Oracle
- count MySQL zero dates
- measure the longest text value when a long string is used in a key
- find case-only duplicates in keys when the target is case-insensitive

Fix things **durably in `<run>/overrides.json`**, then re-run `plan`. Don't hand-edit `mapping.json` or `ddl/`; `plan` regenerates them. Small one-off DDL tweaks in `ddl/*.sql` are OK if the user wants them; keep the format of `;` followed by a blank line.
```json
{
  "tables":  { "AuditLog": { "skip": true }, "tblCustomer": { "target": "customers" } },
  "columns": { "Orders.Notes":  { "nullable": true },
               "Orders.Amount": { "type": "numeric(18,4)", "kind": "decimal", "precision": 18, "scale": 4 },
               "Users.Photo":   { "skip": true },
               "Users.Created": { "default_sql": "CURRENT_TIMESTAMP" } },
  "drop": ["IX_Orders_Legacy", "CK_Orders_Weird"]
}
```
With `"type"`, also give `"kind"` (a canonical kind from `references/type-mapping.md`) when the meaning changes, because the copy converter and the validator follow `kind`.

**Ask the user to approve the plan** before going on. Mention anything that changes application behaviour.

### Checkpoint 2: code objects
`plan` writes every view, routine and trigger to `code/<views|routines|triggers>/<name>.source.sql` and `<name>.<target>.sql`. The first line of each target file holds `status=`:

| Status | Meaning | What to do |
|---|---|---|
| `auto` | Views translated by sqlglot, with names mapped and schema-qualified | Review them, especially Db2 (no sqlglot dialect, generic SQL is used) and functions like dates and string concatenation |
| `todo` | Procedures, functions, packages and triggers across dialects; also same-family code when names changed | **You translate them.** Read `references/code-translation.md`, write the target version under the target name, then set `status=translated`. Put several statements (e.g. a Postgres trigger function plus `CREATE TRIGGER`) in one file, separated by a line containing only `/` |
| `skip` | The user does not want the object | Nothing |

Translate faithfully. Use the renamed tables and columns from `mapping.json`. Where semantics can't be matched, add a comment and tell the user; examples are T-SQL `@@ROWCOUNT` side effects, Oracle packages with state, autonomous transactions, and statement-level vs row-level triggers. Show the user the list of translated objects and the risky ones, and get approval (or "skip them").

### 5-10. Execute
Once the user has confirmed the target:
```bash
source db-migrations/.env && $M run db-migrations/mssql-to-pg        # create, copy, post, apply-code, validate, report
```
Or step by step (`create`, `copy`, `post`, `apply-code`, `validate`, `report`). That is better for big databases, because you can watch each phase.

- **create fails:** fix the type or name in `overrides.json`, re-run `plan`, then `create` again.
- **copy fails on a table:**
  1. Read the error and the sample row.
  2. Fix the mapping, e.g. make the column nullable or widen the type.
  3. Re-run `copy --resume`, which skips finished tables, or `copy --tables X`.
  
  `--max-rejects N` lets up to N bad rows per table go to `rejects/<table>.jsonl` instead of failing. Only use it if the user accepts losing those rows, and report them.
- **post failures:** these are non-fatal, and succeeded statements are skipped on re-run. Typical causes:
  - existing data violates a unique or check constraint
  - SQL Server "multiple cascade paths" on FKs
  - Oracle "column list already indexed"
  
  Fix the data or the DDL, then run `post` again.
- **apply-code failures:** the file stays failed with its error in `state.json`. Fix the file and run `apply-code` again. Views are retried in dependency order automatically.
- **validate fails:** `validation.json` lists the differing columns and sample keys with the source/target values. Usually the cause is a precision/scale or time-zone choice, or trailing spaces in CHAR. Fix the mapping (overrides → plan → `create --drop-existing` → copy) or explain why the difference is expected. Re-run `validate --tables X` for one table.

Large tables: `--batch-size` (default 5000). For tables over `--detail-limit` rows (default 200 000), only counts and checksums are compared; no row-level diff.

### 11. Report
Give the user:
- the outcome from `MIGRATION_REPORT.md`: tables/rows, validation result, failed DDL, code objects still `todo`
- the behaviour changes their application must handle: connection string and driver, identifier case and quoting, the SQL dialect in raw queries, identity retrieval, time zones, collation and case sensitivity
- how to undo: `ddl/99_drop.sql`

If the app's own SQL needs porting, offer to find raw SQL/ORM usage, e.g. with the create3d-graph skill's extractor. Don't commit the run folder unless asked; it may contain data samples in `rejects/` and `validation.json`.

## What is migrated

| Item | How |
|---|---|
| Tables, columns | Types via canonical kinds (`references/type-mapping.md`), NULL/NOT NULL, defaults (literals, current time/date, UUID generators; other expressions are flagged) |
| Primary keys, unique, check, FKs | Names kept (system-generated ones renamed), made globally unique, length-limited. Checks translated with sqlglot. Unsupported FK actions replaced and flagged |
| Indexes | Plain and unique, including DESC. Expression, partial, filtered, fulltext and spatial indexes are skipped and listed. Duplicates of keys are dropped |
| Identity, auto-increment, serial | Created as identity "by default" so explicit ids load, then reset to max+1 |
| Sequences | Standalone sequences with their current value (not on MySQL/SQLite) |
| Comments | Table and column comments (PG, Oracle, Db2, MSSQL; table comments on MySQL) |
| Views | sqlglot translation (`status=auto`) |
| Procedures, functions, packages, triggers | Extracted; translated by you (`status=todo`) |
| Not migrated | Users, grants, roles, synonyms, partitions, tablespaces, materialized-view refresh, jobs, CDC; computed columns become plain columns (flagged) |

Per-engine pitfalls and what the tool does about each: `references/dialect-gotchas.md`.

## Testing the skill itself
- `selftest/run-offline.sh`: no DB servers needed.
  - unit checks for defaults, coercion and normalization
  - a full SQLite → SQLite run with validation, identity, FK, check and view checks, plus tamper detection
  - plan + DDL + view translation for all 7 target engines, syntax-checked with sqlglot
- `selftest/run-live.sh [postgres mysql mariadb mssql oracle db2]`:
  - starts real servers from `selftest/docker-compose.yml`
  - round-trips SQLite → engine → SQLite with validation, and writes `selftest/results.md`
  - needs several GB of Docker disk and RAM
  - stop the servers with `selftest/run-live.sh --down`
