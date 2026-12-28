# Jeep Cherokee 3D

Strona, która pomaga dbać o Jeepa Cherokee Sport z 1999 roku (4.0L, automat, 4x4). Klikasz część na modelu 3D i widzisz, co z nią zrobić, kiedy i jak.

![Widok auta z listą zadań](docs/zdjecia/nadwozie.png)

## Co potrafi

- pokazuje auto z zewnątrz, komorę silnika i spód, z opisem części
- liczy terminy serwisu z przebiegu i dat
- prowadzi przez kontrolę miesięczną krok po kroku, na modelu
- zapisuje historię serwisów ze zdjęciami i robi przypomnienie do Kalendarza

![Komora silnika](docs/zdjecia/silnik.png)

![Trzy widoki na telefonie](docs/zdjecia/telefon.png)

Dane na zrzutach są zmyślone. Sama strona działa prywatnie, na koncie właściciela w Claude. W planie: mapa rdzy, objawy i odczyt parametrów z auta.

## Kto co zrobił

Pomysł, wymagania, decyzje, zdjęcia auta, próby na iPhonie i wyłapane błędy są moje. Kod, model 3D, testy i notatki z instrukcji napisał Claude według moich wskazówek.

| Moja decyzja | Co z niej wynikło |
|---|---|
| Odrzucony pierwszy plan: „przeczytaj każdą stronę” | lektura całej instrukcji serwisowej (1948 stron) i lista jej sprzeczności |
| Najpierw terminy, potem rdza | zakres i kolejność etapów |
| Próba na iPhonie przed dalszą pracą | zostaje własny model 3D, bez kupowania gotowego |
| Osiem zdjęć auta do porównania | poprawione listwy, lusterka, lampy i kierunkowskazy |
| „To nie jest mój silnik” | komora silnika zbudowana od nowa według wersji europejskiej |

Historia zmian pokazuje pracę krok po kroku.

- [Plan](docs/plan.md): etapy, decyzje, sposób sprawdzania
- [Notatki z instrukcji serwisowej](docs/notatki-z-instrukcji.md): fakty z numerami stron PDF

## Gdzie co jest

| Katalog | Zawartość |
|---|---|
| `app/` | strona: zwykłe moduły JS, bez budowania. Publikuje się ją w całości, z `index.html` na górze |
| `app/data/parts.json` | karty części: opis, kroki, numery stron, ustawienie kamery |
| `app/data/tasks.json` | zadania: odstępy, kroki, co powiedzieć w warsztacie, punkty przeglądów |
| `app/data/specs.json` | płyny, ilości i momenty dokręcania, każda wartość z numerem strony |
| `app/js/schedule.js`, `vin.js`, `ics.js` | liczenie terminów, odczyt VIN i plik do Kalendarza, bez dotykania strony |
| `app/js/store.js` | zapis w bazie strony w Claude, wspólny dla telefonu i komputera |
| `app/js/scene.js`, `gesty.js`, `ruch.js` | scena 3D, obracanie i przybliżanie palcem, sprężyny i ślizg |
| `app/js/rozpakuj.js`, `kawalki.js` | rozpakowanie modelu i szybkie szukanie części pod palcem |
| `app/js/arkusz.js` | panel na telefonie: arkusz, który idzie za palcem i staje na trzech wysokościach |
| `app/js/przejscia.js`, `nacisk.js` | ruch kart, zakładek, okna koloru i powiadomień; przyciski, które reagują pod palcem |
| `app/js/tasks.js`, `forms.js`, `history.js`, `photos.js` | ekrany: zadania i przewodnik, formularze, historia i dane auta, zdjęcia |
| `model/` | skrypty, które budują model 3D, i gotowy `xj.glb` do podglądu |
| `tests/` | testy liczenia i strony w Chromium. `udawany-claude.js` zastępuje bazę, pliki i zdjęcia z Claude |
| `tools/` | porównanie liczb z instrukcją, położenie części w komorze zmierzone na zdjęciach (`pomiary_komory.json`), źródło paczki three.js |

## Polecenia

```
node --test tests/*.test.js       # terminy, VIN, plik do Kalendarza, zapis, dane, sprężyny, model i położenie części w komorze
node tests/ui.cjs                 # cała strona, kilka minut (Playwright i Chromium)
node tests/ui.cjs ekrany_a        # jedna część, nazwy są na końcu tests/ui.cjs; bez nazwy idą po cztery naraz
python3 -I tools/verify_specs.py instrukcja.pdf   # czy każda liczba ma cytat na podanej stronie PDF
python model/build_xj.py          # nowy model (Python 3.13, bpy 5.3.1, numpy)
```

## Wielkość liter

Wszystkie rozmiary w `app/css/app.css` liczą się od jednej zmiennej `--l`, zwykle 17 px. Ma ją z wielkości tekstu ustawionej w iPhonie albo w przeglądarce, od 15 do 34 px, a na scenie i w zakładkach najwyżej 21 px. Nowy rozmiar zapisuje się jako ułamek, np. 15 px to `calc(var(--l)*15/17)`. Kolumny schodzą jedna pod drugą według szerokości panelu liczonej w literach (`@container`, 17em i 15em), a nie według szerokości ekranu.

## Model

O tym, na ile odcinków dzieli się każda krągłość, decyduje `odcinki` w `model/geo.py`: bok może odejść od łuku najwyżej o 0,3 mm. Skrypt na końcu podaje, na jakiej części długości gładkich krawędzi widać jeszcze kanty. Limity to 350 tys. trójkątów i 4 MB na stronie.

Strony w Claude nie podają plików `.glb` ani `.bin`, dlatego skrypt zapisuje model także spakowany i jako tekst w `app/model/xj.json`.

## Zapis danych

Przebieg, wpisy i zdjęcia są w bazie strony w Claude, nie w repozytorium. Czyta je i zapisuje tylko osoba, do której należy strona. Kopię w pliku, bez zdjęć, robi się na stronie, w zakładce Historia.

## Prawa autorskie

Instrukcja serwisowa w PDF jest chroniona i nie trafia do repozytorium ani na stronę. Są tu tylko fakty z numerem strony i własne opisy. three.js (MIT) i czcionka Barlow (OFL) mają swoje licencje obok plików.

Kod jest do wglądu, bez zgody na dalsze użycie. Projekt nie jest związany z producentem auta.
