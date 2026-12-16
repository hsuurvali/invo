#!/usr/bin/env bash
# Compose file secrets are bind-mounted. Limit traversal on the host.
set -euo pipefail
umask 077
mkdir -p secrets
chmod 700 secrets
for key in admin_password db_password grafana_password; do
  if [[ ! -e "secrets/$key" ]]; then
    openssl rand -hex 32 > "secrets/$key"
    chmod 444 "secrets/$key"
  fi
done
