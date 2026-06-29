#!/usr/bin/env bash
# Mirrors the renders + assets buckets to a host directory.
# Usage:  ./infra/scripts/backup-minio.sh  [/path/to/backup/dir]

set -euo pipefail

BACKUP_DIR="${1:-./backups/minio}"
mkdir -p "$BACKUP_DIR"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/$TS"
mkdir -p "$OUT"

if [ ! -f .env ]; then
  echo "ERROR: .env not found in $(pwd)" >&2
  exit 1
fi
set -a; . ./.env; set +a

# `mc` is bundled inside the minio image, so we exec there.
mirror_bucket() {
  local bucket="$1"
  echo "Mirroring $bucket -> $OUT/$bucket"
  mkdir -p "$OUT/$bucket"
  docker compose exec -T minio sh -c "
    mc alias set v http://localhost:9000 '$MINIO_ROOT_USER' '$MINIO_ROOT_PASSWORD' >/dev/null
    mc mirror --overwrite v/$bucket /tmp/mirror-$bucket
    tar -C /tmp -cf - mirror-$bucket
    rm -rf /tmp/mirror-$bucket
  " | tar -C "$OUT/$bucket" -xf -
}

mirror_bucket "$MINIO_RENDERS_BUCKET"
mirror_bucket "$MINIO_ASSETS_BUCKET"

# Compress for transfer / archive
tar -C "$BACKUP_DIR" -czf "$BACKUP_DIR/$TS.tar.gz" "$TS"
rm -rf "$OUT"

# Retention: keep last 7 archives
ls -1t "$BACKUP_DIR"/*.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm

echo "OK: $BACKUP_DIR/$TS.tar.gz"
