---
name: react-best-practices
description: React performance rules for frontend-react/ (request waterfalls, bundle size, re-renders, rendering, hot JavaScript paths), adapted from Vercel's guide to our Vite app without a server. Load together with mealie-frontend when writing or reviewing React code that fetches data, renders long lists, adds a dependency, or feels slow. For structure, styling, API, texts and security use mealie-frontend, which wins on any conflict. Not for the old Vue code in frontend/ or for Next.js.
license: MIT
---

# React: wydajność

Reguły pochodzą z `vercel-labs/agent-skills`, skill `react-best-practices` (licencja MIT, gałąź
`react-best-practices`, commit `6e356b41`). Są dopasowane do tego projektu, więc nie nadpisuj ich wersją z internetu.

## Pierwszeństwo

1. Decyzje autora i `mealie-frontend`.
2. Ten skill.
3. Przykłady w regułach. Część jest w TypeScripcie albo z klasami Tailwinda: bierz z nich wzorzec, a kod pisz
   w JavaScripcie i na tokenach.

Najpierw czytelny kod. Reguły `CRITICAL` stosuj od razu, a `js-*`, `rerender-*` i `advanced-*` dopiero tam, gdzie
lista jest długa, kod działa przy każdym znaku albo pomiar pokazuje problem.

## Co zmieniono względem oryginału

| Oryginał | U nas | Powód |
|---|---|---|
| reguły `server-*`, API routes, komponenty `async` | usunięte | nie mamy serwera Node, dane daje FastAPI |
| SWR | TanStack Query | jedna biblioteka do danych |
| `next/dynamic` | `lazy` w routerze i `React.lazy` | Vite zamiast Next.js |
| `better-all` | zwykłe obietnice | bez dodatkowej zależności |
| skrypt przez `dangerouslySetInnerHTML` | stały skrypt w `index.html` | bezpieczeństwo |
| pamięć podręczna ciasteczek i stanu logowania | zakazana | wylogowanie i kilka kart |
| zakaz importów zbiorczych | dozwolone z bibliotek ES | Vite usuwa nieużywany kod |
| analityka ładowana później | usunięta | nie używamy analityki |
| wstępne ładowanie po najechaniu | także po dotknięciu i fokusie | telefon nie ma kursora |

## Reguły

Pliki są w `references/rules/`. Otwórz te, które dotyczą zadania.

| Przedrostek | Temat | Kiedy |
|---|---|---|
| `async-*` | zapytania jedno po drugim | ekran pobiera więcej niż jedną rzecz |
| `bundle-*` | rozmiar paczki | nowa strona, ciężki komponent, nowa zależność |
| `client-*` | wspólne zapytania i zdarzenia | nowy hook z danymi lub zdarzeniem okna |
| `rerender-*` | zbędne renderowanie | pisanie w polu lub odhaczanie zacina |
| `rendering-*` | praca przeglądarki | długie listy, animacje, warunki w JSX |
| `js-*` | gorące pętle | obliczenia na setkach pozycji |
| `advanced-*` | stabilne funkcje w efektach | efekt uruchamia się za często |

## Szybka kontrola

- [ ] niezależne dane pobierają się równolegle;
- [ ] strona ładuje się przez `lazy`, a ciężki komponent osobno;
- [ ] wartości wyliczane powstają podczas renderowania, nie w `useEffect`;
- [ ] `count > 0 ? … : null` zamiast `count && …`;
- [ ] `toSorted()` zamiast `sort()` na danych z zapytania;
- [ ] wyszukiwanie w długiej liście używa `useDeferredValue` lub opóźnienia;
- [ ] w raporcie nie ma obietnic przyspieszenia bez pomiaru.
