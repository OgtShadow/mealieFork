#!/usr/bin/env bash
# Installs the newest version from Git. The old version works until the new one is ready.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

# Bash reads a script while it runs, and git pull can change this file. A function is read at once.
main() {
  git pull --ff-only
  local newest installed
  newest=$(git rev-parse --short HEAD)
  installed=$(docker image inspect -f '{{range .Config.Env}}{{println .}}{{end}}' mealie-home:latest | sed -n 's/^GIT_COMMIT_HASH=//p')
  if [ "$installed" = "$newest" ]; then
    echo "Nie ma nowej wersji."
    exit
  fi

  # Under its own name, because Docker can remove an old image that lost its name
  MEALIE_TAG=next COMMIT=$newest docker compose build
  # The new version can change the database, and the old one may not read it later
  ./backup.sh
  docker tag mealie-home:latest mealie-home:previous
  docker tag mealie-home:next mealie-home:latest
  docker image rm mealie-home:next > /dev/null
  # Mealie first: it must not wait for the model, which can still download
  docker compose up -d --wait mealie
  docker compose up -d
  echo "Zaktualizowano. Gdyby coś nie działało, zobacz „Powrót do poprzedniej wersji” w README.md."
}
main "$@"; exit
