#!/usr/bin/env bash
# Run from the Compose directory on an encrypted filesystem. No pruning.
set -euo pipefail
umask 077
: "${RESTIC_REPOSITORY:?set offsite repository}"
: "${RESTIC_PASSWORD_FILE:?set external password file}"
: "${PROTOTYPE_EXPORT:?set path containing a consistent n8n and MariaDB export}"
test -s "$PROTOTYPE_EXPORT/mariadb.sql"
test -s "$PROTOTYPE_EXPORT/n8n.tar"
mkdir -p data
stage=$(mktemp -d data/backup.XXXXXXXX)
trap 'rm -f -- "$stage/invo.dump"; rmdir -- "$stage"' EXIT
docker compose exec -T db pg_dump -U postgres -d invo -Fc > "$stage/invo.dump"
docker compose exec -T db pg_restore --list < "$stage/invo.dump" > /dev/null
restic backup --tag invo-ai-001 "$stage/invo.dump" "$PROTOTYPE_EXPORT" secrets
restic check
