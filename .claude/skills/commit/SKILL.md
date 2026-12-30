---
name: commit
description: Commit workflow for the Mealie fork — message format (Conventional Commits prefix plus a verb-first English summary), checks and generated files before committing, documentation in the same commit, pushing to origin, and keeping fork-only files out of upstream pull requests. Load whenever the author asks to commit, push or merge ("zacommituj", "commit", "wypchnij", "zmerguj").
---

# commit treść

Każdy commit powinien mieć jasny i zwięzły opis wprowadzanych zmian w języku angielskim. Maksymalnie kilka słów na każdą zmianę. Sam commit ma zawsze odpowiadać na pytanie: This commit will: <wprowadzić zmiany, które są opisane w treści commita>.

Projekt używa Conventional Commits, więc przed opisem stoi typ. Opis po typie jest w czasie teraźniejszym i zaczyna się od czasownika małą literą, np. „add”, „fix”, „update”.

| Typ | Kiedy |
|---|---|
| `feat:` | nowe zachowanie dla użytkownika |
| `fix:` | poprawka błędu |
| `docs:` | dokumentacja |
| `chore:` | zależności, porządki, testy bez zmiany zachowania |
| `dev:` | narzędzia deweloperskie, CI, skille |

Innych typów CI nie przyjmuje w tytule PR-a (`.github/workflows/pull-request-lint.yml`). Refaktor bez zmiany działania to `chore:`.

przykładowe commity:
- feat: add meal plan export
- fix: keep a share link valid through its expiration date
- docs: update the backup guide
- chore: remove the deprecated recipe helper
- dev: adapt the project skills to Mealie

Treść commita i PR-a pisana przez AI trzyma się sekcji „Writing Style” w `CONTRIBUTING.md`: proste słowa, strona czynna, krótkie zdania, bez form `-ing` jako rzeczowników.

# sposób commitowania

Commituj i wypychaj tylko wtedy, gdy autor o to poprosi. Repozytorium jest publiczne: przed commitem sprawdź, czy w zmianach nie ma danych prywatnych, kluczy, plików `.env` ani zawartości `dev/data/`. Nie dodawaj plików innych AI (`.github/instructions/`, Copilot).

Commity powinny być robione z każdym nowym przetestowanym fragmentem lub funkcjonalnością. Nie należy łączyć wielu niezależnych zmian w jednym commicie.

Robisz je z mojego konta, puszczając komendy przy pomocy terminala lub odpowiednich narzędzi do zarządzania git. Git uruchamiaj w katalogu, w którym leży `AGENTS.md`.

1. Zaktualizuj lokalną gałąź (`git pull --ff-only`) i upewnij się, że nie ma konfliktów ze zdalnymi zmianami. Jeżeli pojawią się konflikty, rozwiąż je przed wykonaniem commita.
2. Uruchom kontrole z sekcji niżej.
3. Zacommituj i od razu wypchnij aktywną gałąź na `origin` (`git push origin <gałąź>`).
4. Dopiero potem zmerguj aktywną gałąź do `mealie-next`, chyba że polecenie mówi inaczej. Gdy pracujesz bezpośrednio na `mealie-next`, merge odpada — wystarczy wypchnięcie. Gałęzi przeznaczonej na PR do upstreamu nie merguj.

# kontrole przed commitem

| Zmiana | Co uruchomić |
|---|---|
| `mealie/`, `tests/` | `mise run py:check` |
| `frontend/` | `mise run ui:check` |
| `frontend-react/` | `node frontend-react/scripts/check-tokens.mjs`, a w `frontend-react/`: `pnpm lint`, `pnpm test` i `pnpm build` |
| schematy Pydantic, ścieżki API, `en-US.json` | `mise run dev:generate`, a wygenerowane pliki dodaj do **tego samego** commita |
| modele w `mealie/db/models/` | migracja Alembic w tym samym commicie, przejrzana ręcznie, działająca na SQLite i Postgresie |

- Z tłumaczeń commituj tylko `en-US.json`; resztą zarządza Crowdin.
- Hook pre-commit może poprawić pliki i przerwać commit. Przejrzyj poprawki, dodaj je i zacommituj ponownie, bez `--no-verify`.
- Gdy czegoś nie dało się uruchomić, napisz to w raporcie. Nie pisz, że przeszło.

# dokumentacja w tym samym commicie

Zanim zrobisz commit, zaktualizuj dokumenty, których dotyczy zmiana, i dodaj je do **tego samego** commita co kod:

- `docs/docs/documentation/`, gdy zmienia się to, co widzi użytkownik albo administrator instancji (funkcje, zmienne środowiskowe, instalacja);
- `docs/docs/contributors/developers-guide/migration-guide.md`, gdy zmiana psuje albo wycofuje coś w API;
- `AGENTS.md` i skille, gdy zmieniły się zasady, architektura albo kontrakt, który opisują.

Zasady:

- Wpisuj tylko to, co naprawdę zrobiono i sprawdzono. Gdy żaden dokument nie wymaga zmiany, nie dopisuj nic na siłę.
- Plany w `dev/plans/` są lokalne i ignorowane przez git: nie dodawaj ich do commita (także przez `git add -f`) i nie odwołuj się do nich w treści commita ani PR-a. Po commicie wpisz jego hash i odstępstwa do bloku „Stan” planu, z którego zmiana wynika.
- Pliki dodawaj po nazwie, nie `git add -A`. Zmiany autora niezwiązane z zadaniem zostaw i wymień w raporcie.
- `docs/` jest publiczne: sprawdzenie danych prywatnych obejmuje też dokumenty.

# PR do upstreamu

`origin` to fork, a upstream to `mealie-recipes/mealie`. PR do upstreamu otwieraj tylko na wyraźne polecenie i według sekcji „Pull Request Best Practices” w `AGENTS.md`.

- Gałąź odchodzi od `mealie-next` upstreamu, nie forka, żeby nie zabrać zmian, które są tylko w forku.
- Pliki forka nie trafiają do takiego PR-a: `frontend-react/`, skille `mealie-*`, `react-best-practices` i `commit`, sekcja „Project Skills” w `AGENTS.md`, wpis `dev/plans/` w `.gitignore`.
