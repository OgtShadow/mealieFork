#!/bin/bash
# Kontrola AGENTS.md i skilli: rozmiary, martwe odwołania, ślady danych prywatnych.
cd "$(dirname "$0")/../../../.." || exit 1
files=(AGENTS.md .claude/skills/*/SKILL.md)
bad=0

echo "== Rozmiary (linie, bajty)"
wc -lc "${files[@]}"

echo "== Odwołania do nieistniejących plików"
tracked=$(git ls-files --cached --others --exclude-standard)
while read -r name; do
    case "$name" in
        # Adresy URL, pliki lokalne lub szablony nazw
        /*|*XXX*|*TEMAT*|CLAUDE.local.md) continue ;;
    esac
    if ! awk -v n="$name" '{ p = "/" $0; s = "/" n } substr(p, length(p) - length(s) + 1) == s { f = 1 } END { exit !f }' <<< "$tracked"; then
        echo "brak: $name  ($(grep -lF "$name" "${files[@]}" | tr '\n' ' '))"
        bad=1
    fi
done < <(grep -ohE '`[A-Za-z0-9_./-]+\.(py|ts|vue|mjs|js|json|md|yml|yaml|toml|sh)`' "${files[@]}" | tr -d '`' | sort -u)

echo "== Nieistniejące zadania mise"
while read -r task; do
    grep -qE "^\[tasks\.\"?$task\"?\]" mise.toml || { echo "brak zadania: $task"; bad=1; }
done < <(grep -ohE 'mise run [a-z0-9:-]+' "${files[@]}" | sed 's/^mise run //' | sort -u)

echo "== Skille spoza tabeli w AGENTS.md"
for dir in .claude/skills/*/; do
    name=$(basename "$dir")
    grep -qF "\`$name\`" AGENTS.md || { echo "brak w tabeli: $name"; bad=1; }
done

echo "== Możliwe dane prywatne"
# Domyślne konto deweloperskie Mealie jest publiczne, więc go nie zgłaszaj.
if grep -rnE '[Uu]sers[\\/]+[A-Za-z0-9]|/home/[a-z]|[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}|(api[_-]?key|token|password)[[:space:]]*[:=]' \
    AGENTS.md .claude/skills --exclude=check-context.sh \
    | sed -E 's/changeme@example\.com//g; s/password[:=] ?.?MyPassword//g' \
    | grep -E ':[0-9]+:.*([Uu]sers[\\/]+[A-Za-z0-9]|/home/[a-z]|[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}|(api[_-]?key|token|password)[[:space:]]*[:=])'; then
    bad=1
fi

[ $bad = 0 ] && echo "OK"
exit $bad
