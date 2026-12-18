# Type mapping

Every source column is mapped to a **canonical kind**, which is then rendered for the target. Six mapping tables (one per engine) cover all 42 directions. `mapping.json` stores `source_ct` and `target_ct` (the canonical type the target column *really* holds after engine limits). The copy converters and the validator use `target_ct`.

## Canonical → target type

| Kind | postgres | mysql / mariadb | mssql | oracle | db2 | sqlite |
|---|---|---|---|---|---|---|
| bool | boolean | tinyint(1) | bit | BOOLEAN (23ai+) · NUMBER(1) + CHECK (x IN (0,1)) before 23 | BOOLEAN | BOOLEAN (0/1) |
| int16 | smallint | smallint | smallint | NUMBER(5) | SMALLINT | INTEGER |
| int32 | integer | int | int | NUMBER(10) | INTEGER | INTEGER |
| int64 | bigint | bigint | bigint | NUMBER(19) | BIGINT | INTEGER |
| unsigned ints | next larger signed; uint64 → numeric(20,0) | kept `unsigned` | next larger; decimal(20,0) | NUMBER(5/10/20) | next larger; DECIMAL(20,0) | INTEGER; uint64 → NUMERIC(20,0) |
| decimal(p,s) | numeric(p,s) | decimal(p,s), max (65,30) | decimal(p,s), max 38 | NUMBER(p,s), max 38 (more → NUMBER) | DECIMAL(p,s), max 31 (more → DECFLOAT(34)) | NUMERIC(p,s) (stored as TEXT when not an exact integer) |
| decimal(*) unbounded | numeric | ⚠ decimal(65,30) | ⚠ decimal(38,10) | NUMBER | DECFLOAT(34) | NUMERIC |
| float32 | real | float | real | BINARY_FLOAT | REAL | REAL |
| float64 | double precision | double | float | BINARY_DOUBLE | DOUBLE | REAL |
| string(n) | varchar(n) | varchar(n); > 16383 → longtext | nvarchar(n); > 4000 → nvarchar(max) | VARCHAR2(n CHAR); > 4000 → CLOB | VARCHAR(n CODEUNITS32); > 8168 → CLOB | VARCHAR(n) |
| string(n) fixed | char(n) | char(n) (≤ 255) | nchar(n) | CHAR(n CHAR) (≤ 2000) | CHAR(n CODEUNITS32) (≤ 63) | CHAR(n) |
| text | text | longtext | nvarchar(max) | CLOB | CLOB(1G) | TEXT |
| binary(n) | bytea | binary(n) / varbinary(n) | binary(n) / varbinary(n) (≤ 8000) | RAW(n) (≤ 2000) | BINARY(n) / VARBINARY(n) | BLOB |
| blob | bytea | longblob | varbinary(max) | BLOB | BLOB(1G) | BLOB |
| date | date | date | date | DATE (has a time part, always 00:00:00) | DATE | DATE (ISO text) |
| time(p) | time(p) | time(p) | time(p) | ⚠ VARCHAR2(15) 'HH:MM:SS.ffffff' | ⚠ TIME (no fractional seconds) | TIME (ISO text) |
| timestamp(p) | timestamp(p) | datetime(p) | datetime2(p) | TIMESTAMP(p) | TIMESTAMP(p) | TIMESTAMP (ISO text) |
| timestamptz(p) | timestamptz(p) | ⚠ datetime(p), values in UTC | datetimeoffset(p) | TIMESTAMP(p) WITH TIME ZONE | ⚠ TIMESTAMP(p), values in UTC | TIMESTAMPTZ (ISO text, +00:00) |
| interval | interval | varchar(64) | nvarchar(64) | VARCHAR2(64 CHAR) | VARCHAR(64) | TEXT |
| uuid | uuid | char(36) | uniqueidentifier | CHAR(36) | CHAR(36) | UUID (text) |
| json | jsonb | json | nvarchar(max) | JSON (21c+) · CLOB | CLOB(1G) | JSON (text) |
| xml | xml | longtext | xml | CLOB | CLOB(1G) | TEXT |
| enum(values) | varchar + CHECK IN (...) | enum(...) | nvarchar + CHECK | VARCHAR2 + CHECK | VARCHAR + CHECK | TEXT + CHECK |
| other(native) | text | longtext | nvarchar(max) | CLOB | CLOB(1G) | TEXT |

Precision of time/timestamp is capped at 6 (microseconds), the limit of Python's datetime.

**Strings used in keys/indexes** (PK, unique, index, FK columns): `text`, or a string longer than the target can index, becomes `string(n)`, and the plan probes the longest value:

| Target | n |
|---|---:|
| mysql/mariadb | 768 |
| mssql | 450 |
| oracle | 1000 |
| db2 | 255 |

## Source type → canonical (highlights)

| Engine | Notable rules |
|---|---|
| postgres | `numeric` without precision → decimal(*) (probed; may become int64) · `money` → decimal(19,2) · arrays → json (`to_json`) · enums → enum · domains → base type · `citext` → text (loses case-insensitivity) · `inet/cidr/macaddr` → string · `bit(1)` → bool · `time with time zone` → time (offset dropped) · anything else → other (read as `::text`) |
| mysql/mariadb | `tinyint(1)` → bool · `bit(1)` → bool, `bit(n)` → int64 · unsigned kept as attribute · `year` → int16 · `timestamp` → timestamptz (read with session time zone UTC) · `datetime` → timestamp · `enum` → enum · `set` → string (comma-separated) · MariaDB `longtext CHECK json_valid()` → json · spatial → WKT text · zero dates `0000-00-00` → NULL (probed and counted) |
| mssql | `bit` → bool · `tinyint` → int16 · `money` → decimal(19,4) · `datetime` → timestamp(3) · `datetime2(7)` → timestamp(6) · `smalldatetime` → timestamp(0) · `datetimeoffset` → timestamptz (read as UTC) · `uniqueidentifier` → uuid · `(n)varchar(max)`, `text`, `ntext` → text · `image`, `varbinary(max)` → blob · `rowversion` → binary(8) (no longer auto-maintained) · `hierarchyid/geography/geometry` → text via `.ToString()` · `sql_variant` → text |
| oracle | `NUMBER(p,0)` → int16/int32/int64 by p (≤4/≤9/≤18) else decimal(p,0) · `NUMBER(*,0)`/`INTEGER` → decimal(38,0) (probed → int64) · `NUMBER` → decimal(*) (probed) · `DATE` → timestamp(0) · `TIMESTAMP WITH (LOCAL) TIME ZONE` → timestamptz (read via SYS_EXTRACT_UTC) · `RAW(n)` → binary(n) (RAW(16) is often a GUID: override kind uuid) · `CLOB/NCLOB/LONG` → text · `XMLTYPE` → xml · `JSON` → json · `INTERVAL` → interval (text) · `BOOLEAN` (23ai) → bool · object types/SDO_GEOMETRY → other (read as NULL: override or skip) |
| db2 | `DECFLOAT` → decimal(*) · `CHAR/VARCHAR FOR BIT DATA` → binary · `GRAPHIC/VARGRAPHIC` → string · `CLOB/DBCLOB` → text · `TIME` → time(0) · `TIMESTAMP(p>6)` → timestamp(6) · `XML` → xml (XMLSERIALIZE) · `BOOLEAN` → bool |
| sqlite | Affinity rules on the declared type: `*INT*` → int64 (TINYINT/SMALLINT → int16) · `BOOL*` → bool · `CHAR/CLOB/TEXT` → string(n) or text · `REAL/FLOA/DOUB` → float64 · `DECIMAL/NUMERIC(p,s)` → decimal · `DATE` / `DATETIME`/`TIMESTAMP` / `TIME` → date/timestamp/time (stored as text, or unix epoch numbers) · `UUID` → uuid · `JSON` → json · no type → decided from `typeof()` of the data · `INTEGER PRIMARY KEY` → identity |

## Defaults

Parsed into a kind and re-rendered for the target:

| Kind | Rendered as |
|---|---|
| literal | Quoted for the target (`N'..'` on MSSQL; `DATE '..'`/`TIMESTAMP '..'` on Oracle; MySQL text/blob/json defaults wrapped in parentheses) |
| now | `CURRENT_TIMESTAMP`; MySQL `CURRENT_TIMESTAMP(p)`; MSSQL `SYSDATETIME()`/`SYSDATETIMEOFFSET()`; Oracle `LOCALTIMESTAMP`/`SYSTIMESTAMP`; Db2 `CURRENT TIMESTAMP` |
| today | `CURRENT_DATE`; MSSQL `CAST(GETDATE() AS date)`; Oracle `TRUNC(SYSDATE)`; Db2 `CURRENT DATE` |
| uuid | PG `gen_random_uuid()`, MySQL `(uuid())`, MSSQL `NEWID()`, Oracle formatted `SYS_GUID()`. Db2 and SQLite have no built-in UUID generator, so the default is dropped and a warning issued |
| sequence | `nextval(...)`/`.nextval` become the target's identity |
| expr | Anything else. Copied verbatim only within the same SQL family; otherwise dropped with a warning |
