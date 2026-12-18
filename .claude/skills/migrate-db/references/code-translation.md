# Translating procedures, functions and triggers

The files are `code/<views|routines|triggers>/<name>.source.sql` (original) and `<name>.<target>.sql` (what is created).

How to fill a target file:
1. Read the source and the table/column renames for that object in `mapping.json` (`tables[].target`, `columns[].target`).
2. Write the target version under the target name in the header (`target=`), using the target names. Quote them exactly as the generated DDL does.
3. Set the header to `status=translated`. Put several statements in one file separated by a line containing only `/`.
4. Add a `-- NOTE:` comment for any behaviour you could not reproduce, and tell the user.
5. Run `apply-code`. On failure, read the error in the output or `state.json` and fix the file.

Keep the logic identical. Don't "improve" it. Port what exists, nothing more.

## Statement / syntax cheat sheet

| Concept | T-SQL (mssql) | PL/SQL (oracle) | PL/pgSQL (postgres) | MySQL/MariaDB | SQL PL (db2) |
|---|---|---|---|---|---|
| Procedure header | `CREATE PROCEDURE p @a int, @b nvarchar(50) OUTPUT AS BEGIN ... END` | `CREATE OR REPLACE PROCEDURE p(a IN NUMBER, b OUT VARCHAR2) AS BEGIN ... END;` | `CREATE OR REPLACE PROCEDURE p(a int, INOUT b text) LANGUAGE plpgsql AS $$ BEGIN ... END $$` | `CREATE PROCEDURE p(IN a INT, OUT b VARCHAR(50)) BEGIN ... END` | `CREATE OR REPLACE PROCEDURE p(IN a INT, OUT b VARCHAR(50)) LANGUAGE SQL BEGIN ... END` |
| Function returning a scalar | `CREATE FUNCTION f(@x int) RETURNS int AS BEGIN RETURN @x END` | `... RETURN NUMBER IS BEGIN RETURN x; END;` | `... RETURNS int LANGUAGE plpgsql AS $$ BEGIN RETURN x; END $$` | `... RETURNS INT DETERMINISTIC BEGIN RETURN x; END` | `... RETURNS INT LANGUAGE SQL BEGIN ATOMIC RETURN x; END` |
| Variable | `DECLARE @v int = 0; SET @v = 1` | `v NUMBER := 0;` (in the DECLARE part) `v := 1;` | `DECLARE v int := 0; ... v := 1;` | `DECLARE v INT DEFAULT 0; SET v = 1;` | `DECLARE v INT DEFAULT 0; SET v = 1;` |
| Select into a variable | `SELECT @v = col FROM t` | `SELECT col INTO v FROM t` | `SELECT col INTO v FROM t` | `SELECT col INTO v FROM t` | `SELECT col INTO v FROM t` / `SET v = (SELECT ...)` |
| If / loop | `IF ... BEGIN END ELSE`, `WHILE` | `IF .. THEN .. ELSIF .. END IF;` `LOOP/WHILE/FOR` | `IF .. THEN .. ELSIF .. END IF;` | `IF .. THEN .. ELSEIF .. END IF;` `WHILE .. DO .. END WHILE` | `IF .. THEN .. ELSEIF .. END IF;` `WHILE .. DO` |
| Raise an error | `THROW 50001, 'msg', 1` / `RAISERROR` | `RAISE_APPLICATION_ERROR(-20001, 'msg')` | `RAISE EXCEPTION 'msg'` | `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'msg'` | `SIGNAL SQLSTATE '75001' SET MESSAGE_TEXT = 'msg'` |
| Error handling | `BEGIN TRY ... END TRY BEGIN CATCH ... END CATCH` | `EXCEPTION WHEN ... THEN` | `EXCEPTION WHEN ... THEN` | `DECLARE EXIT HANDLER FOR SQLEXCEPTION` | `DECLARE EXIT HANDLER FOR SQLEXCEPTION` |
| Rows affected | `@@ROWCOUNT` | `SQL%ROWCOUNT` | `GET DIAGNOSTICS n = ROW_COUNT` | `ROW_COUNT()` | `GET DIAGNOSTICS n = ROW_COUNT` |
| Last identity | `SCOPE_IDENTITY()` / `OUTPUT inserted.id` | `RETURNING id INTO v` | `RETURNING id INTO v` | `LAST_INSERT_ID()` | `SELECT id FROM FINAL TABLE (INSERT ...)` / `IDENTITY_VAL_LOCAL()` |
| Return a result set | `SELECT ...` at the end | `OUT SYS_REFCURSOR` | `RETURNS TABLE(...)` / `RETURN QUERY`, or refcursor | `SELECT ...` at the end | `DYNAMIC RESULT SETS 1` + `DECLARE c CURSOR WITH RETURN` |
| Temp table | `#t` | global temporary table (DDL once) / CTE | `CREATE TEMP TABLE` | `CREATE TEMPORARY TABLE` | `DECLARE GLOBAL TEMPORARY TABLE SESSION.t` |
| Dynamic SQL | `EXEC sp_executesql @sql, N'@p int', @p` | `EXECUTE IMMEDIATE sql USING p` | `EXECUTE sql USING p` | `PREPARE s FROM @sql; EXECUTE s` | `PREPARE s FROM sql; EXECUTE s USING p` |
| Transaction in a procedure | `BEGIN TRAN/COMMIT` | `COMMIT` (autonomous: `PRAGMA AUTONOMOUS_TRANSACTION`) | procedures only (`COMMIT` allowed in PROCEDURE, not FUNCTION) | `START TRANSACTION/COMMIT` | `COMMIT` |
| Statement terminator | optional `;`, batches `GO` | `;`; files end with `/` | `;` inside `$$` | `;` (no DELIMITER needed here) | `;` |

## Functions and expressions

| | mssql | oracle | postgres | mysql/mariadb | db2 | sqlite |
|---|---|---|---|---|---|---|
| Now | `SYSDATETIME()`, `GETDATE()` | `SYSTIMESTAMP`, `SYSDATE` | `now()`, `CURRENT_TIMESTAMP` | `NOW(6)` | `CURRENT TIMESTAMP` | `CURRENT_TIMESTAMP` |
| Today | `CAST(GETDATE() AS date)` | `TRUNC(SYSDATE)` | `CURRENT_DATE` | `CURDATE()` | `CURRENT DATE` | `date('now')` |
| Add days | `DATEADD(day, n, d)` | `d + n` | `d + n` / `d + interval '1 day' * n` | `DATE_ADD(d, INTERVAL n DAY)` | `d + n DAYS` | `date(d, '+n days')` |
| Date diff (days) | `DATEDIFF(day, a, b)` | `b - a` | `b - a` (dates) | `DATEDIFF(b, a)` | `DAYS(b) - DAYS(a)` | `julianday(b) - julianday(a)` |
| Null coalesce | `ISNULL(a,b)`, `COALESCE` | `NVL(a,b)`, `COALESCE` | `COALESCE` | `IFNULL`, `COALESCE` | `COALESCE`, `VALUE` | `IFNULL`, `COALESCE` |
| Concat | `a + b`, `CONCAT` | `a \|\| b` | `a \|\| b` | `CONCAT(a,b)` (`\|\|` is OR!) | `a \|\| b` | `a \|\| b` |
| Substring | `SUBSTRING(s,i,n)` | `SUBSTR(s,i,n)` | `SUBSTRING(s FROM i FOR n)` | `SUBSTRING(s,i,n)` | `SUBSTR(s,i,n)` | `substr(s,i,n)` |
| Length | `LEN(s)` (ignores trailing spaces) | `LENGTH(s)` | `length(s)` | `CHAR_LENGTH(s)` | `CHARACTER_LENGTH(s USING CODEUNITS32)` | `length(s)` |
| Limit | `TOP n` / `OFFSET .. FETCH` | `FETCH FIRST n ROWS ONLY` | `LIMIT n` | `LIMIT n` | `FETCH FIRST n ROWS ONLY` | `LIMIT n` |
| Boolean | `bit` 1/0 | `BOOLEAN` (23ai) or NUMBER(1) 1/0 | `true/false` | 1/0 | `TRUE/FALSE` | 1/0 |
| UUID | `NEWID()` | `SYS_GUID()` (RAW) | `gen_random_uuid()` | `UUID()` | none | none |
| Upsert | `MERGE` | `MERGE` | `INSERT ... ON CONFLICT` | `INSERT ... ON DUPLICATE KEY UPDATE` | `MERGE` | `INSERT ... ON CONFLICT` |

## Triggers

| | mssql | oracle | postgres | mysql/mariadb | db2 | sqlite |
|---|---|---|---|---|---|---|
| Granularity | statement-level only | row (`FOR EACH ROW`) or statement | row or statement | row only | row or statement | row only |
| Old/new rows | `inserted` / `deleted` tables | `:NEW.col` / `:OLD.col` | `NEW.col` / `OLD.col` | `NEW.col` / `OLD.col` | `REFERENCING NEW AS n OLD AS o` → `n.col` | `NEW.col` / `OLD.col` |
| BEFORE triggers | no (use `INSTEAD OF` or AFTER) | yes | yes | yes | yes (`NO CASCADE BEFORE`) | yes |
| Form | `CREATE TRIGGER t ON tbl AFTER INSERT AS BEGIN ... END` | `CREATE OR REPLACE TRIGGER t BEFORE INSERT ON tbl FOR EACH ROW BEGIN ... END;` | function `RETURNS trigger` + `CREATE TRIGGER t AFTER INSERT ON tbl FOR EACH ROW EXECUTE FUNCTION f()` | `CREATE TRIGGER t AFTER INSERT ON tbl FOR EACH ROW BEGIN ... END` | `CREATE TRIGGER t AFTER INSERT ON tbl REFERENCING NEW AS n FOR EACH ROW BEGIN ATOMIC ... END` | `CREATE TRIGGER t AFTER INSERT ON tbl BEGIN ... END` |

Converting a T-SQL statement trigger that joins `inserted` into a row-level trigger: rewrite the set logic per row using `NEW`. For Postgres, a statement-level trigger with transition tables (`REFERENCING NEW TABLE AS inserted`) keeps the set logic instead.

Triggers that only maintain identity values are no longer needed: Oracle `BEFORE INSERT ... :NEW.id := seq.NEXTVAL` is replaced by the identity columns `migrate-db` creates. Set those to `status=skip` and mention it to the user.

## Things that do not port cleanly (always tell the user)
- Oracle packages: package state (global variables), overloading, `%ROWTYPE` record logic. Split them into standalone functions/procedures (prefixing names `pkg_name_proc`) and list what changed.
- Autonomous transactions (Oracle). In Postgres this needs dblink/pg_background. Usually a design change.
- T-SQL `@@ROWCOUNT` and `@@ERROR` after every statement, and `SET NOCOUNT`. Also `RAISERROR` severity semantics.
- MySQL `@session_variables` that persist across calls.
- Cursors with `FOR UPDATE`, savepoints, implicit commits in DDL (MySQL/Oracle commit on DDL; Postgres doesn't).
- Case sensitivity and collation in string comparisons inside the code.
- Output parameters/result sets that the application reads: check the application's calling code too.
