# Mealie na domowym serwerze

Instrukcja dla osoby, która opiekuje się serwerem. Zakłada Linuksa z Dockerem, wtyczką Docker Compose i Gitem.
Wszystkie polecenia uruchamiaj w tym katalogu (`server/`).

## Pierwsze uruchomienie

1. Pobierz repozytorium na serwer i przejdź do katalogu `server/`.
2. Skopiuj ustawienia: `cp .env.example .env`. W `.env` wpisz adres, pod którym otwierasz Mealie (`BASE_URL`), oraz
   miejsce na kopie zapasowe, najlepiej na innym dysku.
3. Zbuduj i uruchom: `docker compose up -d --build --wait`. Pierwsze budowanie trwa kilkanaście minut.
4. Otwórz `BASE_URL`. Zaloguj się jako `changeme@example.com` z hasłem `MyPassword` i **od razu zmień oba**, zanim
   dasz adres domownikom.

Nie otwieraj portu Mealie w routerze. Spoza domu łącz się przez VPN.

## Logowanie przez Google

Google wymaga adresu `https` z prawdziwą domeną. Adres IP i nazwy takie jak `server.local` nie zadziałają (wyjątkiem jest
`localhost`). Domena nie musi być dostępna z internetu, wystarczy, że otwiera się w domu albo przez VPN.

1. W [Google Cloud Console](https://console.cloud.google.com/) utwórz projekt i ustaw ekran zgody: typ „External”.
   Dopóki aplikacja ma stan „Testing”, dodaj adresy domowników jako użytkowników testowych.
2. Utwórz identyfikator klienta OAuth typu „Web application”. Jako „Authorized redirect URI” wpisz `BASE_URL` z
   dopiskiem `/login`, np. `https://mealie.example.com/login`.
3. W `.env` ustaw `GOOGLE_LOGIN=true` i wpisz `GOOGLE_CLIENT_ID` oraz `GOOGLE_CLIENT_SECRET`. Uruchom
   `docker compose up -d --wait`.
4. W administracji Mealie dodaj każdego domownika z **tym samym adresem e-mail**, którego używa w Google. Obce konta
   Google nie wejdą, bo zakładanie kont przez Google jest wyłączone.

Logowanie hasłem nadal działa, także gdy Google jest niedostępne.

## Jak długo trwa logowanie

Z zaznaczonym „Zapamiętaj mnie” urządzenie jest zalogowane aż do wylogowania. Sesja wygasa dopiero po 400 dniach bez
otwierania aplikacji. Zgubiony telefon wylogujesz zmianą hasła w Mealie: kończy ona sesje tej osoby na wszystkich
urządzeniach. Jeśli ta osoba loguje się przez Google, wyloguj też telefon z konta Google.

## Kopie zapasowe

`./backup.sh` zapisuje bazę, zdjęcia i pliki w jednym archiwum i usuwa najstarsze kopie ponad limit z `.env`.
Mealie nie działa przez tych kilka sekund. Codzienną kopię o 3:00 ustawisz przez `crontab -e`:

```cron
0 3 * * * /pelna/sciezka/server/backup.sh >> /pelna/sciezka/server/backups/backup.log 2>&1
```

Archiwum zawiera dane i hasła (zaszyfrowane) wszystkich kont, więc trzymaj je w bezpiecznym miejscu.

Przywracanie: `./restore.sh backups/mealie-….tar.gz`. Skrypt pyta o zgodę i najpierw zapisuje obecne dane.

## Aktualizacja

`./update.sh` pobiera zmiany, buduje nową wersję, robi kopię i dopiero wtedy uruchamia nową wersję.

## Powrót do poprzedniej wersji

Nowa wersja może zmienić bazę, dlatego razem z programem przywróć kopię zrobioną tuż przed aktualizacją:

```bash
docker tag mealie-home:previous mealie-home:latest
./restore.sh backups/mealie-….tar.gz
```

To, co dodano po aktualizacji, zostanie w pliku `przed-przywroceniem-….tar.gz`.

## Gdy coś nie działa

- Stan: `docker compose ps`. Dziennik: `docker compose logs --tail 100`.
- Instalacja na telefonie i start bez sieci wymagają adresu `https`. Przez `http` reszta działa normalnie.
