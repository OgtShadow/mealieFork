#!/usr/bin/env bash
# Replaces all data of Mealie with a backup: ./restore.sh backups/mealie-....tar.gz
archive=$(realpath -- "${1:?Podaj plik kopii, np. ./restore.sh backups/mealie-2027-01-01-030000.tar.gz}")
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

tar -tzf "$archive" ./mealie.db > /dev/null || { echo "To nie jest kopia Mealie: $archive" >&2; exit 1; }

read -r -p "Obecne dane zostaną zastąpione kopią $(basename "$archive"). Wpisz TAK: " answer
[ "$answer" = TAK ] || { echo "Przerwano, nic się nie zmieniło."; exit 1; }

mkdir -p "$BACKUP_DIR"
docker compose stop mealie > /dev/null
# Another name than in backup.sh, so that it is never removed as an old backup
before="$BACKUP_DIR/przed-przywroceniem-$(date +%Y-%m-%d-%H%M%S).tar.gz"
save_data "$before"
echo "Dotychczasowe dane są w $before"

on_data find /app/data -mindepth 1 -delete
on_data tar -C /app/data -xzf - < "$archive"
docker compose up -d --wait mealie
echo "Przywrócono kopię."
