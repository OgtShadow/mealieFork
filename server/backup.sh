#!/usr/bin/env bash
# Saves all data of Mealie to one file. Mealie stops for a few seconds.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/mealie-$(date +%Y-%m-%d-%H%M%S).tar.gz"

trap 'rm -f "$file.part"; docker compose start mealie > /dev/null' EXIT
docker compose stop mealie > /dev/null
save_data "$file"
echo "Kopia gotowa: $file"

# The names have dates, so their order is the order of time
find "$BACKUP_DIR" -maxdepth 1 -name 'mealie-*.tar.gz' | sort -r | tail -n "+$((BACKUP_KEEP + 1))" | while read -r old; do
  rm -- "$old"
  echo "Usunięto starą kopię: $old"
done
