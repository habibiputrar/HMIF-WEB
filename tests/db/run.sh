#!/usr/bin/env bash
# Menjalankan migration + uji SQL pada PostgreSQL biasa (tanpa Docker Supabase).
# Pakai DATABASE ADMIN LOKAL yang disposable. Jangan arahkan ke database remote.
#   PGHOST=/tmp PGPORT=55432 bash tests/db/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

DB="${TEST_DB:-hmif_test}"
PSQL=(psql -U "${PGUSER:-postgres}" -v ON_ERROR_STOP=1 -q -X)

case "${PGHOST:-localhost}" in
  /tmp|/var/run/postgresql|localhost|127.0.0.1) ;;
  *) echo "Menolak: PGHOST bukan lokal (${PGHOST})" >&2; exit 1 ;;
esac

"${PSQL[@]}" -d postgres -c "drop database if exists ${DB}" -c "create database ${DB}"
"${PSQL[@]}" -d "$DB" -f tests/db/supabase-shim.sql

for f in supabase/migrations/*.sql; do
  echo "migrate: $(basename "$f")"
  "${PSQL[@]}" -d "$DB" -1 -f "$f"
done

status=0
for t in tests/db/*.test.sql; do
  echo
  echo "test: $(basename "$t")"
  out=$("${PSQL[@]}" -d "$DB" -A -F ' | ' -f "$t" | sed -n '/^hasil | /,$p')
  echo "$out"
  if grep -q '^FAIL' <<<"$out"; then status=1; fi
done
exit $status
