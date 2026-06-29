#!/usr/bin/env bash
# Backs up Postgres to a gzipped SQL dump.
# Usage:  ./infra/scripts/backup-pg.sh  [/path/to/backup/dir]
# Run from the project root (where docker-compose.yml lives).

set -euo pipefail

BACKUP_DIR="${1:-./backups/postgres}"
mkdir -p "$BACKUP_DIR"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/vizz-pg-$TS.sql.gz"

if [ ! -f .env ]; then
  echo "ERROR: .env not found in $(pwd)" >&2
  exit 1
fi
# Read POSTGRES_USER / POSTGRES_DB from .env (single source of truth)
set -a; . ./.env; set +a

echo "Dumping db=$POSTGRES_DB user=$POSTGRES_USER -> $OUT"
docker compose exec -T postgres pg_dump \
  -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-privileges \
  | gzip -9 > "$OUT"

# Retention: keep last 14 daily dumps
find "$BACKUP_DIR" -type f -name 'vizz-pg-*.sql.gz' -mtime +14 -delete

echo "OK: $OUT  ($(du -h "$OUT" | cut -f1))"
