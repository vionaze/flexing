#!/usr/bin/env bash
# Backup harian database KOL feyber_kols ke /root/backups/feyber-kols.
# Jalankan sebagai root di VPS. Restore: pg_restore --clean --no-owner -d feyber_kols <file>
set -euo pipefail

DB_NAME="${DB_NAME:-feyber_kols}"
BACKUP_DIR="${BACKUP_DIR:-/root/backups/feyber-kols}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

umask 077
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

timestamp="$(date +%Y%m%d-%H%M%S)"
tmp="$BACKUP_DIR/feyber-kols-$timestamp.dump.tmp"
out="$BACKUP_DIR/feyber-kols-$timestamp.dump"

trap 'rm -f "$tmp"' EXIT
sudo -u postgres pg_dump -Fc --no-owner --no-privileges "$DB_NAME" > "$tmp"
chmod 600 "$tmp"
mv "$tmp" "$out"
trap - EXIT

find "$BACKUP_DIR" -type f -name 'feyber-kols-*.dump' -mtime "+$RETENTION_DAYS" -delete
echo "backup: $out"
