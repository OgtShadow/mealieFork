---
name: mealie-context
description: Compacts the working context of the Mealie fork — saves what matters from the conversation into AGENTS.md, the project skills or memory, removes stale or duplicated rules, and prepares the /compact command. Load when the author says "skompaktuj", "wyczyść kontekst", "popraw kontekst", "zoptymalizuj AGENTS.md", "zoptymalizuj CLAUDE.md", "odchudź CLAUDE.md", "zapisz kontekst", "posprzątaj kontekst", or similar.
---

# Mealie: kompaktowanie kontekstu

Cel: następna sesja, także na świeżym klonie, wie wszystko, co ważne, a AGENTS.md nie zajmuje miejsca
szczegółami potrzebnymi raz na dziesięć zadań.

Zasady projektu są w `AGENTS.md`. `CLAUDE.md` to dowiązanie do niego: nie edytuj go i nie zamieniaj na zwykły
plik. Na Windows bez obsługi dowiązań git zapisuje w nim samą nazwę celu, więc czytaj wprost `AGENTS.md`.

## 1. Zbierz z rozmowy

Przejdź rozmowę i wypisz tylko to, czego **nie widać w kodzie ani w historii gita**:

- poprawki i decyzje autora, zwłaszcza powtórzone, razem z powodem;
- pułapki: co się zepsuło, dlaczego i co pomogło;
- niezmienniki, które łatwo złamać (zakres grupy i gospodarstwa, uprawnienia, pliki generowane);
- otwarte sprawy i to, czego nie sprawdzono w przeglądarce albo na Postgresie.

Pomiń przebieg pracy, wyniki komend, hashe commitów i jednorazowe ustalenia.

## 2. Zapisz we właściwym miejscu

| Co | Gdzie |
|---|---|
| potrzebne w **każdym** zadaniu | `AGENTS.md`, jedno zdanie po angielsku |
| dotyczy jednej dziedziny | odpowiedni skill w `.claude/skills/` |
| otwarta praca, testy do wykonania | plan w `dev/plans/` (lokalny, ignorowany przez git; na świeżym klonie go nie ma) |
| zachowanie widoczne dla użytkownika | `docs/docs/documentation/` |
| o autorze, tym komputerze, sprawy prywatne | pamięć Claude, nigdy repozytorium |

Jedna informacja ma jedno miejsce. Zanim dopiszesz, poszukaj istniejącego zapisu i go popraw. Nowy skill twórz
dopiero wtedy, gdy żaden nie pasuje, i dodaj go do tabeli „Project Skills” w `AGENTS.md`.

## 3. Odchudź AGENTS.md

Dla każdej linii: *czy bez niej typowe zadanie poszłoby źle?* Jeśli nie, przenieś ją do skilla albo usuń.

- `AGENTS.md` pochodzi z upstreamu Mealie i zmienia się tam niezależnie. Każda przeróbka grozi konfliktem przy
  synchronizacji, więc swobodnie skracaj tylko to, co dopisał fork. W tekście upstreamu poprawiaj zdania
  nieprawdziwe, a większe cięcia zaproponuj autorowi.
- Cel: plik nie rośnie. Nowa zasada zastępuje starą albo jest jednym zdaniem.
- Bez list plików i testów, które da się znaleźć wyszukiwaniem, i bez opisów powtarzających skill lub
  `CONTRIBUTING.md`.
- Nie usuwaj po cichu zasad autora: przenieś je, a skreślone wymień w raporcie.

## 4. Sprawdź

1. Porównaj zapisy z kodem: nazwy klas, zadania w `mise.toml`, ścieżki, zachowania. Nieaktualne popraw, także
   w skillach, których ta rozmowa nie dotyczyła.
2. `bash .claude/skills/mealie-context/scripts/check-context.sh` wypisuje rozmiary, odwołania do nieistniejących
   plików i zadań mise oraz ślady danych prywatnych. **Repozytorium jest publiczne**, więc znaleziska usuń przed
   commitem.
3. Nie ruszaj plików innych AI (`.github/instructions/`, Copilot itp.).

## 5. Zakończ

- W raporcie po polsku: rozmiar AGENTS.md przed i po, co dokąd trafiło, co usunięto.
- Commit i push tylko, gdy autor o to prosi (skill `commit`); inaczej zapytaj na końcu.
- Samej rozmowy nie da się wyczyścić ze skilla. Podaj autorowi gotową linię do wpisania:
  `/compact Zachowaj: <bieżące zadanie, otwarte decyzje, niezacommitowane zmiany>`, a gdy nic nie jest w toku,
  zaproponuj `/clear`.
