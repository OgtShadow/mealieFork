#!/usr/bin/env bash
# Runs in the container of the model: starts Ollama and downloads the model when it is not there yet.
set -euo pipefail
ollama serve &
server=$!
trap 'kill "$server"' TERM INT
until ollama list > /dev/null 2>&1; do sleep 1; done
if ! ollama show "$AI_MODEL" > /dev/null 2>&1; then
  echo "Downloading $AI_MODEL. This can take a long time."
  # Without the internet the container still runs, and the next start tries again
  if ! ollama pull "$AI_MODEL" > /tmp/pull.log 2>&1; then
    tail -n 1 /tmp/pull.log
    echo "The download failed. Check the name in AI_MODEL and the internet connection."
  fi
fi
if ollama show "$AI_MODEL" > /dev/null 2>&1; then echo "The model $AI_MODEL is ready."; fi
wait "$server"
