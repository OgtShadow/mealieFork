---
name: mealie-przeglad
description: Reviews the whole Mealie app, backend and frontend, for optimisations and hidden defects — reads the code area by area against the performance and data-scoping rules, fixes and commits what does not change behaviour, and only lists as proposals whatever would noticeably change how the app works. Load when the author says "zrób przegląd", "przegląd kodu", "przegląd aplikacji", "zoptymalizuj kod", "poszukaj optymalizacji", "/mealie-przeglad". Not for reviewing a single diff or pull request.
---

# Mealie: przegląd aplikacji

„Zrób przegląd” to zgoda na poprawki bez zmiany działania i na ich commity. Zmian, które użytkownik zauważy,
nie wprowadzaj: opisz je i zostaw autorowi do wyboru.

## 1. Przygotowanie

1. Przeczytaj poprzednie przeglądy w `dev/plans/` i `dev/plans/done/` (pliki `CODE_REVIEW_*`). Nie zgłaszaj
   ponownie spraw zamkniętych ani odrzuconych; sprawdź za to otwarte propozycje.
2. Przeczytaj `AGENTS.md`; przy UI załaduj też skill `frontend-e2e`.
3. `git status`: cudze niezacommitowane zmiany zostają nietknięte. `git log` od ostatniego przeglądu pokazuje, co
   jest nowe i wymaga największej uwagi.

## 2. Szukanie

Kodu jest około 100 tysięcy linii, więc idź obszarami: przepisy, listy zakupów, plan posiłków, import i AI,
użytkownicy i uprawnienia, wspólna infrastruktura. W obszarze przeczytaj całą drogę od trasy do komponentu, nie
tylko wyniki grepa. Gdy autor nie wskazał zakresu, zacznij od obszarów zmienionych od ostatniego przeglądu,
a pominięte wymień w raporcie. Każde znalezisko musi wskazać ścieżkę, którą poprawia:

| Ścieżka | Na co patrzeć |
|---|---|
| Listy i wyszukiwanie | zapytanie na każdy element (brak relacji w `loader_options` schematu), pełny schemat tam, gdzie wystarczy `Summary`, filtrowanie w Pythonie zamiast w SQL |
| Zapis przepisu i list zakupów | zapytania i commity w pętli, powtórne wczytywanie tego samego obiektu |
| Import, AI, obrazy, PDF | blokujące operacje w funkcjach `async`, brak limitu czasu lub rozmiaru, całe pliki w pamięci |
| Zadania cykliczne i zdarzenia | praca po wszystkich grupach bez potrzeby, sesje trzymane otwarte, jeden błąd przerywający resztę |
| Start i nawigacja we frontendzie | powtórne pobieranie danych, które są w store, zapytania jedno po drugim zamiast równolegle |
| Pisanie i przewijanie | zapytanie po każdym znaku bez opóźnienia, ciężkie `computed` i głębokie `watch` na dużych listach |

Przy okazji zapisuj błędy, martwy kod i odstępstwa od `AGENTS.md`, a zwłaszcza:

- repozytorium z `group_id=None` lub `household_id=None` tam, gdzie dane powinny być ograniczone;
- trasę zapisu bez uprawnienia albo z odpowiedzią ujawniającą cudze dane;
- stan w module composable lub store, którego nie czyści wylogowanie (`clearAllStores`, `clearComposableCaches`);
- zapytania działające tylko na SQLite albo tylko na Postgresie.

Pomiń pliki generowane, tłumaczenia inne niż `en-US.json` i wydane migracje. Bez zysku na żadnej ścieżce niczego
nie zmieniaj: każda różnica względem upstreamu utrudnia synchronizację forka. Brak znalezisk to też dobry wynik.

## 3. Podział

| Rodzaj | Co robisz |
|---|---|
| Ten sam wynik, mniej pracy | popraw i zacommituj |
| Oczywisty błąd, mała poprawka | popraw i zacommituj, nazwij w raporcie |
| Inny wygląd, dane, kształt odpowiedzi API, moment odświeżania, uprawnienie, migracja albo zależność | tylko propozycja z zaleceniem |
| Wymaga pomiaru na dużej bazie, żeby ocenić, czy pomaga albo nie szkodzi | propozycja, chyba że równoważność widać z kodu |

Lukę bezpieczeństwa zgłoś autorowi w czacie i nie opisuj jej w publicznym pliku, commicie ani PR-ze, dopóki autor nie
zdecyduje; dla upstreamu obowiązuje `SECURITY.md`. W razie wątpliwości: propozycja.

## 4. Poprawki

1. Jedna sprawa = jeden commit (skill `commit`). Najpierw upewnij się, że wynik jest ten sam: istniejący test
   obejmuje regułę albo dopisz test.
2. Przed commitami: `mise run py:check` i `mise run ui:check`, zależnie od tego, czego dotyczy zmiana. Zmiany
   w zapytaniach sprawdź także na Postgresie.
3. Przeglądarka: domyślnie sprawdź zmienione ekrany według skilla `frontend-e2e`. Gdy autor mówi, żeby nie testować,
   albo środowisko nie działa, wypisz w raporcie, co zostało do obejrzenia.
4. Bez pomiaru przed i po nie podawaj zysku w liczbach. Napisz, co przestało się wykonywać.

## 5. Raport

- Plik `dev/plans/CODE_REVIEW_<numer>.md` w układzie poprzednich: data i co sprawdzono; **Poprawione** (problem,
  ścieżka, commit); **Do decyzji autora** (`P1`…, skutek, zalecenie); **Niesprawdzone**. Po zamknięciu propozycji
  przenieś go do `dev/plans/done/`. Katalog jest ignorowany przez git, więc raportu nie commituj.
- W czacie krótko: co poprawiono, czego nie sprawdzono, propozycje z zaleceniem i pytanie, które wdrożyć.
