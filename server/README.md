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

## Jak długo trwa logowanie

Z zaznaczonym „Zapamiętaj mnie” urządzenie jest zalogowane aż do wylogowania. Sesja wygasa dopiero po 400 dniach bez
otwierania aplikacji. Zgubiony telefon wylogujesz zmianą hasła w Mealie: kończy ona sesje tej osoby na wszystkich
urządzeniach.

## Model AI w domu

Funkcje AI w Mealie mogą korzystać z modelu, który działa na tym serwerze. Treści nie wychodzą wtedy z domu i nie ma
opłat. To dodatek: bez niego Mealie działa normalnie, a zamiast niego możesz wpisać w Mealie dowolną usługę zgodną
z OpenAI.

| Model | Dla kogo | Miejsce na dysku | Jeden produkt z listy |
| --- | --- | --- | --- |
| `gemma4:12b` | serwer z kartą NVIDIA, co najmniej 12 GB pamięci | 7,4 GB | ok. 0,4 s |
| `gemma4:e4b` | karta z 8 GB pamięci albo sam procesor i 8 GB wolnej pamięci RAM | 6,6 GB | ok. 0,2 s z kartą, ok. 10 s bez karty |

Czasy zmierzono na karcie RTX 5060 Ti i procesorze z 20 wątkami. Słabszy sprzęt będzie wolniejszy. Większy model
lepiej zna rzadkie polskie nazwy. Sam program Ollama zajmuje na dysku dodatkowo około 9 GB.

1. Jeśli serwer ma kartę NVIDIA, zainstaluj sterownik i
   [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html).
2. W `.env` odkomentuj `COMPOSE_FILE` (wiersz z `compose.gpu.yml` tylko dla karty), `COMPOSE_PATH_SEPARATOR`
   i `AI_MODEL`. Wpisz model z tabeli.
3. Uruchom `docker compose up -d`. Za pierwszym razem pobiera się model. Koniec pobierania poznasz po wierszu
   „The model … is ready.” w `docker compose logs ai`.
4. W Mealie otwórz ustawienia grupy, „Sztuczna inteligencja”, „Dodaj usługę AI” i wpisz:
   - nazwa: dowolna, na przykład `Dom`,
   - nazwa modelu: taka sama jak `AI_MODEL`,
   - adres usługi: `http://ai:11434/v1`,
   - klucz API: dowolny tekst, na przykład `dom`. Model go nie sprawdza, ale Mealie wymaga wpisu.
5. Wybierz „Sprawdź połączenie”. Pierwsza odpowiedź może potrwać nawet dwie minuty, bo model się wczytuje.
   Zapisz usługę i wybierz ją w polu „Do tekstów”. Oba modele czytają też zdjęcia, więc możesz ją wybrać w polu
   „Do zdjęć”.

Model zwalnia pamięć po 10 minutach bez pytań, a następne pytanie czeka kilka lub kilkanaście sekund na wczytanie.
Model nie ma otwartego portu: korzysta z niego tylko Mealie. Kopie zapasowe go nie zawierają, bo można go pobrać
jeszcze raz.

- Zmiana modelu: zmień `AI_MODEL`, uruchom `docker compose up -d` i popraw nazwę modelu w Mealie. Stary model usuniesz
  przez `docker compose exec ai ollama rm <nazwa>`.
- Wyłączenie: zakomentuj te wiersze w `.env` i uruchom `docker compose up -d --remove-orphans`. Pobrane modele usuniesz
  przez `docker volume rm mealie-home_ai`.
- Gdy model nie odpowiada: `docker compose ps` i `docker compose logs --tail 50 ai`.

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
