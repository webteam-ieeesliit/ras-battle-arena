#!/bin/sh
# Builds a database from the SQL files, in order. Used by docker compose and CI.
set -e

DB_DIR="${DB_DIR:-/db}"
export PGUSER="${PGUSER:-$POSTGRES_USER}"
export PGDATABASE="${PGDATABASE:-$POSTGRES_DB}"

run() {
  echo "-> $1"
  psql -v ON_ERROR_STOP=1 -q -f "$1"
}

run "$DB_DIR/schema.sql"
run "$DB_DIR/seed.sql"
for file in "$DB_DIR"/migrations/*.sql; do
  run "$file"
done
if [ "$LOAD_DEV_DATA" = "1" ]; then
  run "$DB_DIR/dev-seed.sql"
fi
