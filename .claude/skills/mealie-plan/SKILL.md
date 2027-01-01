---
name: mealie-plan
description: How to plan a Mealie feature before writing code — research the code first, then write a plan document in dev/plans/ (goal, behaviour table with IDs, permissions and group/household scope, architecture split across schema, repository, service, controller and frontend, UI, commit-sized steps, effort, decision table with a recommended option each, out-of-scope list), present it in Polish with the decisions, and only start implementing after the author accepts. Load whenever the author asks to plan or design, or before any feature bigger than a single commit. Triggers: "plan", "zaplanuj", "rozplanuj", "rozpisz", "przygotuj plan", "jak to zrobić", "propozycja", "nie pracujmy w ciemno".
---

# Mealie: planowanie funkcji

Autor akceptuje plan **przed** pracą („abyśmy nie pracowali w ciemno"). Plan to dokument, który
autor czyta, edytuje i do którego wraca w trakcie — nie odpowiedź w czacie.

## 1. Zanim zaczniesz pisać

1. **Przeczytaj kod, którego funkcja dotknie** — nie planuj z pamięci. Minimum: pliki, które się
   zmienią, i najbliższy istniejący wzorzec prześledzony przez wszystkie warstwy (np. książki kucharskie:
   model, schemat, repozytorium, kontroler, klient API, composable, strona).
2. **Sprawdź, czy to już istnieje**: `docs/docs/documentation/getting-started/features.md`, plany
   w `dev/plans/` i `dev/plans/done/`. Jeśli funkcja jest tam pozycją — odwołuj się do jej ID i do
   odpowiedzi autora.
3. **Ustal, dokąd funkcja trafi**: tylko do forka czy także do upstreamu (`mealie-recipes/mealie`).
   Upstream wymaga zgody opiekuna na nową funkcję i braku otwartego PR-a o tym samym. Gdy autor tego nie
   powiedział, wpisz to jako decyzję `D1`.
4. Zasady i architektura: `AGENTS.md`; teksty UI i podpowiedzi: `CONTRIBUTING.md`; sprawdzanie
   w przeglądarce: skill `frontend-e2e`.

## 2. Gdzie zapisać

`dev/plans/<TEMAT>_PLAN.md`. Nie w `docs/`: to źródło publicznej strony z dokumentacją. Katalog
`dev/plans/` jest ignorowany przez git, więc plan zostaje na tym komputerze i może opisywać dom i serwer, ale bez
haseł i kluczy. Nie dodawaj go do commita. W odpowiedzi podaj link do pliku.

W `dev/plans/` leżą tylko dokumenty z otwartą pracą. Po wdrożeniu przenieś plan do `dev/plans/done/`, popraw
odwołania do niego, a niedokończone punkty przepisz do dokumentu, który zostaje w `dev/plans/`.

## 3. Struktura dokumentu (po polsku)

1. **Nagłówek + jedno zdanie, że to dokument roboczy**, z miejscem na blok „Stan" (patrz §5).
2. **Cel** — co użytkownik zyska, krótko; dlaczego teraz.
3. **Zachowanie** — tabela z ID (`K1`, `K2`… — litera tematu + numer), kolumny: zachowanie, uwagi.
   Każdy wiersz da się sprawdzić w przeglądarce albo przez API. Osobny akapit „czego funkcja **nie** robi".
4. **Dostęp i prywatność**:
   - zakres danych: grupa czy gospodarstwo, i czy inne gospodarstwa w grupie je widzą;
   - jakie uprawnienie (`Perm`) ma każda trasa, co widzi użytkownik bez niego (404 czy 403);
   - czy dane wychodzą na zewnątrz: publiczne przeglądanie (`mealie/routes/explore/`), linki do
     udostępniania, webhooki, dostawca AI;
   - czy trafiają do kopii zapasowej i jak zachowa się przywrócenie starszej kopii.
5. **Architektura** (tylko warstwy, których funkcja dotyka):
   - czysta logika bez bazy i HTTP + nazwy testów w `tests/unit_tests/`;
   - baza: model, migracja Alembic, wartości dla istniejących wierszy, SQLite **i** Postgres;
   - schematy według przyrostków (`Create`, `Update`, `Save`, `Out`, `Summary`), repozytorium, serwis,
     kontroler; testy w `tests/integration_tests/`, a przy danych grupy także `tests/multitenant_tests/`;
   - zdarzenia (`EventTypes`) i zadania cykliczne (`mealie/services/scheduler/tasks/`), gdy są potrzebne;
   - frontend (`frontend-react/`): hooki w `src/api/`, strona w `src/features/`, wspólne komponenty;
   - zgodność API: z Mealie korzystają zewnętrzne integracje, więc zmianę lub usunięcie pola nazwij wprost;
   - wydajność: liczba zapytań na element listy, rozmiar odpowiedzi, praca blokująca w trasach `async`.
6. **UI** — istniejące komponenty z `ui/`, `shared/` i Mantine, stany (ładowanie, pusto, błąd, brak uprawnień), telefon
   i komputer, tryb ciemny, działanie bez najeżdżania kursorem, teksty w `frontend-react/src/i18n/`, po polsku i angielsku. Wyjątki od zasad
   nazwij wprost jako decyzję autora.
7. **Kolejność prac** — numerowane kroki, **każdy = osobny, przetestowany commit** (skill `commit`). Zmiana
   schematu i pliki z `mise run dev:generate` idą w jednym kroku, tak samo model i jego migracja.
8. **Nakład** — S (jeden commit), M (kilka commitów), L (wiele warstw albo migracja danych), plus co sprawdzą
   testy automatyczne, a co trzeba obejrzeć w przeglądarce.
9. **Decyzje do podjęcia** — tabela: ID (`D1`…), pytanie, **wariant zalecany**, alternatywa
   z kosztem. Tylko pytania, których odpowiedź zmienia pracę; resztę rozstrzygnij sam
   i zapisz jako założenie.
10. **Dokumentacja po wdrożeniu** — strony w `docs/docs/documentation/`, lista testów ręcznych, `AGENTS.md`
    i skille, jeśli zmienia się to, co opisują.

## 4. Jak przedstawić plan

W czacie, po polsku, krótko: link do pliku, 3–6 zdań istoty, tabela decyzji z rekomendacjami
i pytanie o akceptację. Nie kopiuj całego dokumentu do czatu. Nie zaczynaj implementacji, dopóki
autor nie odpowie — chyba że wprost powiedział „planuj i rób".

## 5. Po akceptacji

- Wpisz decyzje autora do bloku **„Stan"** na górze pliku (data, wybrane warianty, odstępstwa).
- W trakcie pracy dopisuj tam hashe commitów i odstępstwa od planu.
- Gdy sprawdzisz funkcję w przeglądarce, zapisz, co i w jakich rozmiarach okna. „Zaakceptowane przez autora"
  wpisz dopiero, gdy autor to potwierdzi.
