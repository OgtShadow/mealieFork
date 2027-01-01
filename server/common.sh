# Shared by the other scripts. Do not run it on its own.
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")"

if [ ! -f .env ]; then
  echo "Brakuje pliku .env. Skopiuj .env.example do .env i wpisz swoje ustawienia." >&2
  exit 1
fi

# Reads one value from .env without running the file
setting() {
  local value
  value=$(sed -n "s/^$1=//p" .env | tail -n 1 | tr -d '\r')
  echo "${value:-$2}"
}

BACKUP_DIR=$(setting BACKUP_DIR ./backups)
BACKUP_KEEP=$(setting BACKUP_KEEP 14)

# Runs a command on the data without starting Mealie
on_data() {
  docker compose run --rm --no-deps -T --entrypoint "$1" mealie "${@:2}"
}

# Writes all data to the file $1. Mealie must not run, or the database could change on the way.
save_data() {
  on_data tar -C /app/data -czf - . > "$1.part"
  tar -tzf "$1.part" ./mealie.db > /dev/null
  mv "$1.part" "$1"
}
