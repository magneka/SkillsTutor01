# Runner image for migrate-db: Python + drivers for all 7 engines.
# linux/amd64 because IBM ships the Db2 CLI driver (ibm_db) for x86_64 only; runs under Rosetta/QEMU elsewhere.
FROM --platform=linux/amd64 python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libxml2 libpam0g && rm -rf /var/lib/apt/lists/*
COPY requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt && python -c "import ibm_db, pymssql, oracledb, psycopg, pymysql, sqlglot"
ENV PYTHONPATH=/opt/migratedb PYTHONUNBUFFERED=1 MIGRATEDB_IN_DOCKER=1 HOME=/tmp
ENTRYPOINT ["python", "-m", "migratedb"]
