---
name: mealie-frontend
description: How to write the Mealie frontend in frontend-react/ — React with JavaScript, Mantine, React Router, TanStack Query and design tokens. Covers the main navigation, folder layout, tokens and styling, components, API calls, sessions, permissions, translations, forms, safe HTML, mobile and offline use, tests. Also where to find the removed Vue frontend. Load before writing, changing or reviewing anything in frontend-react/, and when the author says "frontend", "nowy frontend", "ekran", "komponent", "wygląd", "styl", "kolory", "tokeny", "przepisz na Reacta".
---

# Mealie: frontend w React

Ten skill opisuje, jak pisać kod w `frontend-react/`. Kolejność prac i decyzje autora są w lokalnym planie
`dev/plans/` (plik `FRONTEND_PLAN`). Gdy kod i skill się różnią, ustal, co jest prawdą, i popraw jedno z nich.

**Stan:** działają logowanie hasłem, sesja, klient API, przepisy (lista z filtrami, widok, gotowanie, udostępnianie,
przeglądanie bez konta, edycja, dodawanie i import), zakupy z kolejką zmian, plan posiłków, „Dziś”, książki kucharskie, historia
gotowania, „Co ugotować”, ustawienia i administracja. Aplikację można zainstalować i otworzyć bez sieci (PWA). Obraz Dockera i CI budują już tę wersję. Nie ma jeszcze logowania OIDC.

Uruchamianie w `frontend-react/`: `pnpm install`, potem `pnpm dev` (port 3001), `pnpm lint`, `pnpm test`,
`pnpm build`. Node według `mise.toml`, co najmniej 22.22.2. `pnpm dev` przekazuje `/api` do `http://localhost:9000`
(inny adres: zmienna `MEALIE_URL`). Testowe Mealie, dostępne tylko z tego komputera:

```bash
docker run -d --name mealie-react-dev -p 127.0.0.1:9000:9000 -v mealie-react-dev-data:/app/data ghcr.io/mealie-recipes/mealie:v3.33.0
```

Wersję obrazu bierz z `pyproject.toml`. Nie testuj na domowych danych.

Wydajność opisuje osobny skill `react-best-practices`. Wczytaj go, gdy ekran pobiera dane, ma długą listę albo
dodajesz zależność. Gdy oba mówią co innego, obowiązuje ten.

## 1. Najważniejsze zasady

1. **W `frontend/` zostały tylko pliki z upstreamu**: `app/lang/messages/` (teksty Mealie) i `app/lib/api/` (źródło
   klienta API). Nie zmieniaj ich ręcznie.
2. **Backend się nie zmienia.** Jedyny wyjątek to własny moduł kategorii zakupów (`shopping_categor*`). Gdy ekran potrzebuje czegoś, czego API nie daje, zaproponuj to autorowi.
3. **Kolory i rozmiary tylko z tokenów** (§4).
4. **Obecne adresy muszą działać**: ludzie mają zapisane i udostępnione linki (§3).
5. **Najpierw telefon**, potem komputer. Wszystko działa dotykiem i z klawiatury, bez najeżdżania kursorem.
6. **Teksty zawsze przez tłumaczenia**, po polsku i angielsku (§8).

## 2. Technologie

| Obszar | Wybór |
|---|---|
| Język | JavaScript (`.js`, `.jsx`), bez TypeScriptu w nowym kodzie |
| Budowanie | Vite, pliki wynikowe w `dist/`, zasoby w `_nuxt/` (backend ustawia dla tego katalogu cache) |
| Komponenty | Mantine + CSS Modules |
| Adresy | React Router |
| Dane z serwera | TanStack Query |
| Formularze | `ui/FieldsForm.jsx`, a edycja przepisu ma własny stan |
| Tłumaczenia | `@intlify/core-base` |
| Przeciąganie | dnd-kit |
| Testy | Vitest, Testing Library, Playwright |

Nowa zależność wymaga powodu: najpierw sprawdź, czy nie ma tego Mantine albo przeglądarka. Wersje przypinaj dokładnie.

### JavaScript bez typów

- Klient API w `src/api/mealie/` to kopia `frontend/app/lib/api/` i zostaje w `.ts` razem z typami generowanymi z backendu. Vite je
  usuwa, nikt ich nie sprawdza, a edytor dalej podpowiada pola. Dzięki temu zmiany API z upstreamu można przenosić
  skryptem `node frontend-react/scripts/copy-api-client.mjs`. Nie edytuj tej kopii ręcznie: skrypt ją nadpisuje.
  Funkcje Nuxta, których używa kopia, zastępuje `src/api/nuxt.js`.
- Skoro nikt nie sprawdza typów, pilnują nas testy i proste zasady: nazwy pól bierz z typów API, a nie z pamięci;
  pola opcjonalne czytaj przez `?.` i `??`; funkcjom z logiką daj krótki komentarz JSDoc, gdy argumenty nie są
  oczywiste.
- Komponenty jako funkcje z nazwanym eksportem. Jeden główny komponent na plik.

## 3. Nawigacja i adresy

Kolejność na pasku jest stała: **Przepisy, Zakupy, Plan, Dziś**. Panelem głównym i ekranem startowym są **Przepisy**.

| Miejsce | Adres |
|---|---|
| Przepisy | `/g/:groupSlug` (a `/` przekierowuje tutaj) |
| Przepis | `/g/:groupSlug/r/:slug` |
| Udostępniony przepis | `/g/:groupSlug/shared/r/:shareId` |
| Zakupy | `/shopping-lists` (otwiera ostatnio używaną listę), `/shopping-lists/:listId` |
| Własne kategorie zakupów | `/user/shopping-categories`, produkty jednej kategorii jako tekst: `/user/shopping-categories/:categoryId`, kategorie wszystkich produktów: `/user/shopping-products` |
| Plan | `/household/mealplan/planner/view` |
| Dziś | `/today` (nowy adres) |
| Ustawienia | `/user/profile`, a z niego `/household…` i `/group…` |
| Administracja | `/admin…` |

- Telefon: pasek na dole. Komputer: ten sam pasek u góry. Reszta (książki kucharskie, dane, ustawienia,
  administracja) jest w menu konta (`app/AccountMenu.jsx`), razem z motywem i językiem. Nie dodawaj tam linków do
  stron, których jeszcze nie ma.
- Filtry i wyszukiwanie są w adresie, żeby działały „wstecz” i udostępnianie. Nazwy (`tags`, `queryFilter` i inne)
  są takie jak w starych linkach; opisuje je `lib/recipeFilters.js`. Sortowanie pamięta urządzenie.
- Bez konta działają tylko udostępniony przepis oraz przepisy, książki kucharskie, porządkowanie i „Co ugotować” grupy publicznej (`app/GuestAccess.jsx`).
- Adresy `/r/create/url` i skróty z `mealie/routes/spa/manifest.py` otwiera system telefonu. Muszą działać.
- `?edit=true` i `?parse=true` na adresie przepisu otwierają edycję, tak jak w starych linkach.
- Strony ładuj przez `lazy`. Aplikacja musi działać też pod ścieżką inną niż `/`: `SUB_PATH` podaje się przy budowaniu, a w
  kodzie służy do tego `import.meta.env.BASE_URL`.

## 4. Tokeny i styl

Źródłem prawdy jest `frontend-react/src/theme/tokens.css`. `frontend-react/src/theme/theme.js` tylko podłącza je do
Mantine, a `global.css` poprawia miejsca, których motyw Mantine nie obejmuje.

| Token | Do czego |
|---|---|
| `--color-bg`, `--color-surface`, `--color-surface-hover` | tło strony; karty, okna i pola; najechanie i elementy wyłączone |
| `--color-text`, `--color-text-muted` | tekst główny i pomocniczy |
| `--color-border`, `--color-border-strong` | linie ozdobne; krawędzie pól i checkboxów |
| `--color-primary`, `--color-primary-soft` | główna akcja i zaznaczenie; tło zaznaczenia |
| `--color-accent` | oceny i małe znaczniki, **nigdy tekst** |
| `--color-danger`, `-success`, `-warning`, `-info` | stany, każdy z tłem `-soft` |
| `--color-on-*` | tekst na wypełnieniu danym kolorem |
| `--space-1` … `--space-8` | odstępy |
| `--text-xs` … `--text-2xl` | wielkości tekstu |
| `--radius-sm`, `-md`, `-lg` | checkboxy i etykiety; przyciski i pola; karty i okna |
| `--size-touch` | najmniejszy cel dotyku, 44 px |
| `--width-text`, `--width-page` | szerokość kroków i formularzy; szerokość strony |

Zasady:

- Poza `tokens.css` nie wpisuj kolorów ani własnych odstępów, promieni i wielkości tekstu. Dozwolone wartości
  liczbowe to `0`, `100%`, proporcje i siatka (`1fr`).
- Wybieraj token według **roli**, nie wyglądu. Czerwony przycisk usuwania to `danger`, nie „ten czerwony”.
- Gdy brakuje tokenu, dodaj go do `tokens.css` w obu trybach, a do sprawdzanych par w skrypcie dopisz jego kontrast.
  Nie twórz tokenu dla jednego miejsca.
- Tryb ciemny wynika z tokenów. Jeśli piszesz osobną regułę dla trybu ciemnego, najpewniej brakuje tokenu.
- Kolor główny wybiera użytkownik w „Wygląd” (`theme/color.js`): bazylia, śliwka, pomarańczowy albo błękitny. Każdy ma w
  `tokens.css` własny blok `[data-color]` dla obu trybów. Nowy kolor dopisz tam, do `COLORS` i do obu plików tekstów.
  Skrypt sprawdza kontrast każdego z nich.
- Nie używaj odcieni Mantine (`blue.6`, `c="gray"`, `--mantine-color-*`). Z nazw kolorów dozwolone są `brand`,
  `danger`, `success`, `warning`, `info` i `dimmed`.
- Kolor etykiety zakupów ustawia użytkownik, więc to dane, a nie styl. Tekst na nim dobieraj według jasności tła.
- Punkty zmiany układu są w `theme.js`, bo zmienne CSS nie działają w `@media`.

Po każdej zmianie stylu:

```bash
node frontend-react/scripts/check-tokens.mjs
```

Skrypt sprawdza kontrast, kompletność obu trybów, surowe kolory w kodzie i nazwy tokenów. Nie wykryje źle dobranej
roli ani brzydkiego układu, więc ekran i tak trzeba obejrzeć. Linię z uzasadnionym wyjątkiem oznacz komentarzem
`token-check-ignore`.

### Wygląd

- Jeden główny przycisk (wypełniony) na ekran. Pozostałe: `light`, `outline` lub `subtle`.
- Usuwanie jest w kolorze `danger` i zawsze z potwierdzeniem albo możliwością cofnięcia.
- Karty tylko dla rzeczy, które się otwiera lub przesuwa. Zwykłe sekcje oddziela odstęp i nagłówek.
- Strona ustawień to `SettingsLayout` z częściami `Section`. Nową dopisz do `shared/settingsPages.js`: stamtąd bierze ją
  lista ustawień i menu z boku. Listy rzeczy do otwarcia to `PageList` i `OpenList`, a przełącznik to `SwitchRow`.
- Cienie tylko pod menu i oknami. Animacja tylko wtedy, gdy pokazuje zmianę stanu.
- Zdjęcie potrawy ma stałe proporcje i miejsce zastępcze w `--color-primary-soft`, żeby układ nie skakał.
- Tryb gotowania: tekst co najmniej `--text-lg`, ekran nie gaśnie, a kroki odhacza się dużym polem.

## 5. Układ katalogów

```text
frontend-react/src/
  app/        start aplikacji, router, dostawcy, nawigacja
  api/        klient API, hooki z zapytaniami, adresy przepisów
  features/   recipes, cookbooks, shopping, mealplan, today, settings, admin
  shared/     komponenty Mealie używane przez kilka funkcji, np. karta przepisu
  ui/         komponenty bez wiedzy o Mealie
  i18n/       tłumaczenia i formatowanie
  lib/        czysta logika, bez Reacta
  theme/      tokeny i motyw
```

- `features/<nazwa>/` trzyma razem stronę, komponenty, hooki i testy. Jedna funkcja nie importuje wnętrza drugiej;
  wspólne rzeczy przenieś do `shared/`, `ui/`, `lib/` lub `api/`.
- Do `ui/` coś trafia dopiero, gdy używają tego dwa miejsca. Nie opakowuj komponentu Mantine tylko po to, żeby
  zmienić jego nazwę; domyślny wygląd ustaw w `theme.js`.
- Gotowe w `ui/`: `PageTitle` (nagłówek strony i tytuł karty przeglądarki), `PageState` (ładowanie, błąd, brak
  dostępu), `Message` (pusty stan), `ErrorText` (błąd przy akcji), `ConfirmDialog` (pytanie przed
  usunięciem), `CopyButton` (kopiowanie, także bez https), `OrderList` (ustawianie kolejności), `RowMenu` (menu wiersza), `Icon`.
- Zwykły formularz to `FieldsForm` z listą pól: sam sprawdza pola, pokazuje błędy i z `guard` ostrzega przed wyjściem.
  Zwykła lista z dodawaniem, zmianą i usuwaniem to `CrudList` z hookami `createResource` z `api/resource.js`. Nowy
  rodzaj danych dopisz do `features/settings/dataKinds.js`. Własny formularz ostrzega przez `useUnsaved` z `ui/unsaved.js`.
- Gdy strona pokazuje element, który właśnie usuwa albo przemianowuje, przejdź dalej przed odświeżeniem danych
  (argument `leave` w `useSave` i `useRemove`). Inaczej strona zniknie, zanim zdąży przejść.
- Edycja przepisu trzyma formularz jako teksty i nazwy (`lib/recipeDraft.js`). Nowe produkty, jednostki i tagi powstają
  dopiero przy zapisie, a prawa do edycji podaje `useRecipeRights` z `api/recipeEdit.js`.
- Gotowe w `shared/`: `SettingsLayout` i `Section` (strony ustawień), `Allowed` (strona dla osób z uprawnieniem),
  `RuleFields` (warunki wyboru przepisów), `RecipeResults` (lista stronami), `RecipeSelect`, `RecipeGrid`, `RecipeImage`, `RecipeMeta`, `Days` i `DayRow` (dni planu), `PlanEntryDialog`
  (dodawanie i zmiana posiłku), `AddRecipesDialog` (dodawanie do listy zakupów), `ListSelect`, `SafeMarkdown` i `SafeInlineMarkdown`.
- Strony dopisuj do `pages` w `app/router.jsx`: awaria jednej nie zabiera wtedy nawigacji. Test całej aplikacji
  zaczynaj od `openApp()` z `test/app.jsx` i `fakeServer()` z `test/server.js`.
- Obliczenia (skalowanie, ułamki, łączenie pozycji) to czyste funkcje w `lib/`, z testami, poza komponentami.
- Przeliczanie miar (`lib/unitConversion.js`) służy tylko do pokazywania. Zakupy, edycja i zapis dostają składniki z
  przepisu. Tabelę `lib/unitSystems.js` tworzy `mise run dev:generate`, więc nie zmieniaj jej ręcznie.

## 6. Dane z serwera

Klient API nie rzuca błędów, tylko zwraca `{ data, error }`. TanStack Query potrzebuje wyjątku, więc każde wywołanie
przechodzi przez `unwrap`:

```js
export async function unwrap(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
```

```jsx
export function usePlanDay(date) {
  return useQuery({
    queryKey: ["mealplan", "day", date],
    queryFn: () => unwrap(api.mealplans.getAll(1, -1, { start_date: date, end_date: date })),
  });
}
```

- Danych z serwera nie kopiuj do `useState`. Wyjątkiem jest formularz edycji.
- Klucze zapytań zaczynają się od dziedziny (`recipes`, `shopping`, `mealplan`). Po zapisie unieważnij dziedzinę,
  której dotyczył.
- Nie pobieraj całej listy (`perPage: -1`), gdy ekran pokazuje jej część.
- Zmianę pokazuj od razu, przed odpowiedzią serwera, tylko tam, gdzie liczy się szybkość (odhaczanie zakupów),
  i cofaj ją po błędzie.
- Kategoria na liście zakupów nie jest zapisana w produkcie. Każdy widzi własny układ: liczy go `useCategories(list)` z
  `api/shoppingCategories.js`, a bez własnych kategorii układ idzie według etykiet. Nie czytaj `item.label` w nowych widokach listy.
  Poprawki kategorii czekają w tej samej kolejce co zmiany produktów (`type: "rule"`). Źle rozpoznany produkt dopisz do
  `lib/departments.js` i do testu. Listę wszystkich znanych produktów (z przepisów, list, poprawek i katalogu `lib/catalog.js`) daje `useProducts()`.
- `useEffect` służy do synchronizacji z czymś poza Reactem. Nie pobieraj nim danych i nie licz nim wartości, którą
  da się wyliczyć podczas renderowania.

Każdy ekran z danymi ma cztery stany: ładowanie (szkielet w kształcie treści), pusto (co zrobić dalej), błąd
(z przyciskiem ponowienia) i brak uprawnień.

## 7. Sesja, uprawnienia, bezpieczeństwo

- Logowanie, odświeżanie i wylogowanie są w jednym miejscu: `app/session.js`. Zasady: jedno wspólne odświeżenie przy
  równoległych błędach 401, jedna ponowna próba, brak pętli przy logowaniu.
- Ekran logowania pokazuje metody zwrócone przez `/api/app/about` (hasło, OIDC) i nie zakłada żadnej na stałe. Pola
  mają `autocomplete` `username` i `current-password`, żeby działały managery haseł.
- „Zapamiętaj mnie” trzyma sesję do wylogowania: `syncWithCookie` odnawia token starszy niż godzina, gdy ktoś wraca do
  aplikacji. Bez tego pola sesja kończy się z przeglądarką.
- Sekrety nigdy nie trafiają do frontendu ani repozytorium: wszystko, co wejdzie do paczki Vite, jest publiczne.
- Wylogowanie czyści pamięć TanStack Query i lokalne kolejki. Następna osoba na tym samym urządzeniu nie może
  zobaczyć cudzych danych.
- Uprawnienia (`canOrganize`, `canManage`, `canManageHousehold`, `canInvite`, `admin`) tylko ukrywają akcje.
  Prawdziwą kontrolę robi backend, więc 403 też trzeba obsłużyć.
- Przepis z innego gospodarstwa w grupie może być widoczny, ale nie do edycji. Zasady są w `use-recipe-permissions.ts`.
- Ciasteczko sesji czyta JavaScript, więc wstrzyknięty HTML oznacza przejęcie konta. HTML od użytkownika pokazuj
  wyłącznie przez `SafeMarkdown` (akapity) i `SafeInlineMarkdown` (jedna linia) z `shared/SafeMarkdown.jsx`.
  `dangerouslySetInnerHTML` nie może pojawić się nigdzie indziej.
- Adres powrotu po logowaniu przechodzi przez `isSafeRedirectTarget` z `lib/redirect.js`.
- Dane użytkownika bierz z `useUser()` w `api/user.js`; dla gościa jest puste. Ekrany przepisów widzi też gość,
  więc klienta API, slug grupy i informację, czy to własna grupa (`own`), biorą z `useSource()` w `api/source.js`.
- Żadnych zasobów z zewnętrznych serwerów: czcionek, skryptów, analityki.

## 8. Teksty

- Teksty Mealie czytamy z `frontend/app/lang/messages/`. Najpierw poszukaj istniejącego klucza. Tych plików nie
  zmieniamy na potrzeby nowego frontendu.
- Nowe teksty forka trafiają do osobnych plików `pl` i `en` w `i18n/`, zawsze do obu naraz, z kluczami od `home.`.
- Liczbę mnogą zapisuj formami oddzielonymi `|`. Teksty `home.*` mają
  po polsku cztery formy: zero | 1 produkt | 2 produkty | 5 produktów, a po angielsku trzy. Formę wybiera
  `i18n/plural.js`. Teksty Mealie mają najwyżej trzy (0 | 1 | wiele), więc po polsku bywają niegramatyczne.
- Daty i liczby formatuj przez `Intl` w języku użytkownika. Ułamki i jednostki przez przeniesioną logikę Mealie.
- Pisz tak, jak mówi się w domu: „Dodaj do zakupów”, nie „Utwórz pozycję listy”. Przycisk nazywa to, co się stanie.
  Błąd mówi, co się stało i co zrobić.

## 9. Formularze i dostępność

- Każde pole ma widoczną etykietę; sam placeholder nie wystarcza. Błąd jest przy polu.
- Liczby przyjmują przecinek i kropkę oraz ułamki (`1/2`).
- Ostrzegaj przed wyjściem z niezapisanego formularza. Przycisk zapisu blokuj na czas wysyłania.
- Akcja to `button`, przejście to link. Przycisk z samą ikoną ma `aria-label`.
- Po otwarciu okna fokus jest w środku, po zamknięciu wraca. Mantine to robi, nie psuj tego.
- Kolor nigdy nie jest jedyną informacją: błąd ma tekst, a odhaczona pozycja znaczek i przekreślenie.
- Przeciąganie zawsze ma zamiennik, na przykład „Przenieś wyżej”.

## 10. Zakupy bez internetu

W sklepie zasięg znika, więc to najważniejsze miejsce na błędy.

- Wpis planu z `endDate` dotyczy całego tygodnia, a nie dni po kolei. Dni i wpisy wybieraj funkcjami z
  `lib/mealPlan.js`. Pierwszy dzień tygodnia jest w ustawieniach gospodarstwa (`useHousehold()`).
- Nowy wpis ma `food: { name }` bez `id`, tak jak go wpisano. Przy wysyłaniu `api/shoppingProducts.js` oddziela ilość, szuka produktu
  Mealie (także w innej formie) albo go tworzy. Bez prawa do porządkowania nieznany produkt zostaje notatką.
- Zmiany produktów idą tylko przez `useItemActions()` z `api/shopping.js`: trafiają do kolejki w `localStorage`
  (`shoppingQueue.js`), widać je od razu (`applyChanges`), a wysyła je `shoppingSync.js`.
- Kolejka trzyma tylko zmienione pola. Przed zapisem pobieramy aktualny produkt, bo serwer podmienia go w całości,
  a druga osoba mogła go właśnie zmienić.
- Brak połączenia poznajemy po nieudanym zapytaniu, nie po `navigator.onLine`: telefon w sklepie ma internet, ale może
  nie widzieć domowego serwera.
- Pokaż, że zmiany czekają albo że serwer je odrzucił. Nie udawaj, że są zapisane, i nie gub ich po cichu.
- Zmiany samych list i dodawanie przepisów wymagają połączenia.
- Serwer domowy może działać po `http`, a wtedy nie ma `crypto.randomUUID` ani schowka. Identyfikatory dawaj z
  `lib/uuid.js`.

### Uruchamianie bez sieci (PWA)

- Service worker zapisuje na urządzeniu tylko kod aplikacji, nigdy odpowiedzi API: stary stan produktu zepsułby
  kolejkę zmian. Dane do zakupów trzyma osobno `app/offlineCopy.js` i kasuje je przy wylogowaniu lub zmianie osoby.
- Przeglądarka pozwala na to tylko przez https i na `localhost`. Przez zwykłe `http` aplikacja działa, ale potrzebuje
  połączenia przy starcie.
- Nowa wersja włącza się przy starcie aplikacji (`app/serviceWorker.js`), a nie w trakcie, żeby nie zgubić formularza.
- Manifest (nazwa, ikony, skróty, „Udostępnij”) podaje backend: `mealie/routes/spa/manifest.py`. Ikony są w `public/icons/`.
- Nowy adres backendu otwierany w przeglądarce dopisz do `navigateFallbackDenylist` w `vite.config.js`.

### Druk

Na papierze znikają przyciski, formularze i okna (`theme/global.css`), a tokeny zmieniają się na czarno-białe. Resztę
układu opisuje `@media print` w stylach strony.

## 11. Funkcje ze starej wersji

Stary frontend w Vue jest tylko w historii Gita. Ostatni commit, który go ma, to `5861eead3`:

```bash
git ls-tree -r --name-only 5861eead3 frontend/app | grep -i timeline
git show 5861eead3:frontend/app/pages/group/index.vue
```

1. Przeczytaj starą stronę, jej komponenty, composables i testy. Wypisz zachowania, także te niewidoczne:
   uprawnienia, skróty klawiszowe, zapamiętane ustawienia, druk.
2. Ustal, co zostaje, co upraszczamy, co pomijamy. Pominięcie funkcji to decyzja autora.
3. Przenieś czystą logikę z testami, a resztę napisz na nowo.

Według zaleceń przyjętych przez autora nie przenosimy ogłoszeń, publicznej rejestracji i stron debugowania.

Po pobraniu zmian z upstreamu konflikty w `frontend/` poza `app/lang/messages/` i `app/lib/api/` rozwiązuj przez
usunięcie plików. Potem uruchom `node frontend-react/scripts/copy-api-client.mjs`.

## 12. Testy i kontrola przed oddaniem

- Testuj zachowanie widoczne dla użytkownika: szukaj elementów po roli i tekście, nie po klasach.
- Test obowiązkowo dostają: logika w `lib/`, sesja, kolejka zakupów, uprawnienia i każdy naprawiony błąd.
- W Playwright (`tests/e2e/`) są tylko główne ścieżki: logowanie, znalezienie przepisu, lista zakupów, odhaczenie bez sieci.

Przed oddaniem ekranu:

- [ ] szerokości 390 i 1280 px, tryb jasny i ciemny;
- [ ] ładowanie, pusto, błąd i brak uprawnień;
- [ ] sama klawiatura; długie polskie nazwy; tekst powiększony do 200%;
- [ ] brak błędów w konsoli;
- [ ] `node frontend-react/scripts/check-tokens.mjs`, linter i testy przechodzą;
- [ ] stary adres otwiera właściwy ekran.

Obsługę przeglądarki opisuje skill `frontend-e2e`, a commity skill `commit`. W raporcie napisz wprost, czego nie sprawdzono.
