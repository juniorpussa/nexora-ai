#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${NX_BACKUP_DIR:?}" "${NX_GPG_FINGERPRINT:?}" "${PGUSER:?}"
[[ $NX_GPG_FINGERPRINT =~ ^[A-Fa-f0-9]{40}$ && ${NX_PROD_REF:-} =~ ^[a-z0-9]{20}$ ]]
[[ ${PGSSLMODE:-} == verify-full && ${PGPORT:-5432} == 5432 ]]
[[ $PGHOST == "db.$NX_PROD_REF.supabase.co" ||
   ( $PGHOST =~ ^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$ && $PGUSER == "postgres.$NX_PROD_REF" ) ]]
base=$(realpath -e "$NX_BACKUP_DIR")
if git -C "$base" rev-parse --is-inside-work-tree >/dev/null 2>&1; then exit 2; fi
out=$(mktemp -d "$base/$NX_PROD_REF.XXXXXXXX")
export PGDATABASE=postgres PGCONNECT_TIMEOUT=10 PGOPTIONS='-c default_transaction_read_only=on'
encrypt(){ gpg --batch --recipient "$NX_GPG_FINGERPRINT" --encrypt --output "$out/$1.gpg"; }
echo "Destino privado: $out"
pg_dump -w --lock-wait-timeout=5s -Fc | encrypt postgres.dump
pg_dumpall -w --roles-only --no-role-passwords | encrypt roles.sql
inventory(){ psql -X -w -v ON_ERROR_STOP=1 -Atc 'select json_build_array(bucket_id,name,metadata) from storage.objects order by bucket_id,name'; }
if [[ -n ${NX_STORAGE_KEY:-} ]]; then
  inventory | python3 "$(dirname "$0")/storage.py" | encrypt storage.tar
elif [[ $(psql -X -w -Atc 'select exists(select from storage.objects)') != f ]]; then
  echo 'Storage não vazio ou indisponível. Cópia incompleta.' >&2
  exit 1
fi
inventory | encrypt objects.jsonl
(cd "$out" && sha256sum *.gpg > SHA256SUMS)
echo 'Cópia lógica concluída. Faltam conferir restauração, arquivos do Storage e configurações Auth.'
