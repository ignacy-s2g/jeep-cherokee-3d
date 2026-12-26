# Plan: platforma 3D do dbania o Jeepa Cherokee Sport 1999 (4.0L)

## Kontekst

**Problem.** Auto ma 27 lat, a wiedza o nim siedzi w angielskiej instrukcji na 1948 stron, która miesza kilka silników i skrzyń oraz wersje z kierownicą po obu stronach. Zła strona daje zły płyn: dla skrzyni 30RH instrukcja odradza Dexron (s. 1410), a dla Twojej AW4 właśnie Dexron jest właściwy (s. 1521). Terminów nikt nie pilnuje, a na nadwoziu zaczyna się rdza.

**Prośba.** Interaktywna, bardzo intuicyjna platforma 3D dla osoby, która dopiero uczy się mechaniki. W trakcie planowania doszedł odczyt parametrów z auta: na przyszłość, z laptopa, po kablu.

**Efekt.** Po otwarciu strony na iPhonie od razu widać, co zrobić teraz, gdzie to jest w aucie i czy zrobić to w domu, czy oddać do warsztatu.

**Stan lektury instrukcji.** Tekst wszystkich 1948 stron jest przeczytany, a fragmenty powtórzone słowo w słowo jeden raz (46 stron jest pustych). 237 stron jest też obejrzanych jako obraz: strony bez tekstu oraz najważniejsze rysunki i tabele Twojego auta. Nieobejrzane zostały pozostałe rysunki, głównie rozbiórka i inne wersje; ich podpisy są przeczytane.

## Ustalenia

| Temat | Decyzja |
|---|---|
| Auto | 4.0L, automat AW4, 4x4 z reduktorem NV231, kierownica po lewej, seryjne, licznik w km |
| Nadwozie | cztery drzwi boczne, niebieski lakier, czarny grill (Twoja odpowiedź) |
| Do sprawdzenia przy aucie | odcień: zakładamy Intense Blue, kod VB3 (s. 1697); rozstrzyga tabliczka w komorze silnika (s. 5) |
| Cel nr 1 | pilnowanie terminów |
| Pierwszy temat po terminach | rdza |
| Urządzenia | iPhone i MacBook ze wspólnymi danymi; starszy laptop z Windows najwyżej do etapu 4 |
| Hosting | prywatna strona w Claude, kod w tym repozytorium |
| Wygląd 3D | własny model techniczny: dobra ilustracja, nie zdjęcie |

## Co zmieniła pełna lektura

1. **Poprzedni plan mylił się w sprawie rdzy.** Zakładał, że instrukcja o niej milczy. Terminu faktycznie nie podaje, ale pokazuje 11 uszczelnianych szwów nadwozia (s. 1796–1807), naprawę odprysku krok po kroku (s. 1696) oraz korozję przewodów hamulcowych (s. 171) i półki akumulatora (s. 297). Z tego powstaje mapa rdzy.
2. **Model 3D ma dużo lepsze źródła:** całe auto z czterema drzwiami (s. 1811), bok (s. 1777), podwozie (s. 1785–1789) i wymiary otworów (s. 1812–1819).
3. **Rysunek silnika ze s. 981 ma osprzęt paska w układzie dla kierownicy po prawej.** Dla Twojego auta właściwa jest s. 251, a rozstrzyga naklejka pod maską (s. 250).
4. **Instrukcja przeczy sama sobie w ponad 20 miejscach.** Przykład: świece 41 N·m (s. 343) albo 37 N·m (s. 1034 i 1106). Karta pokaże wartość, której używamy, i tę drugą.
5. **Ciśnienia w oponach instrukcja nie podaje** (s. 1686). Przepiszesz je z naklejki na aucie.
6. **Doszły zadania, których nie ma w harmonogramie**, np. smarowanie zamków i zawiasów albo kontrola po jeździe przez wodę (lista w etapie 1).
7. **Są pułapki przy zakupie części:** filtr oleju ma gwint calowy 3/4 × 16 (s. 1036), nakrętki kół 1/2 × 20 (s. 1694), pompa wody i wentylator muszą być w wersji „reverse” (s. 222–223), żarówki są europejskie (s. 445, nie s. 442), a płyn wspomagania to nie ATF (s. 1300). Filtra paliwa pod autem (s. 1207–1208) i zaworu PCV (s. 1936) ten silnik nie ma.
8. **Skrzynia AW4 zgłosi usterkę zwykłemu czytnikowi** kodem P0700 (s. 1922). Szczegóły odczyta tylko tester DRB III.

Jedna zmiana nie wynika z lektury: przypomnienia przechodzą z etapu 2 do 1, bo bez nich lista terminów niczego nie pilnuje.

## Co warto wiedzieć przed startem

1. **Pierwszym wynikiem będzie lista „do sprawdzenia”, a nie gotowy kalendarz.** Bez historii serwisu nie da się policzyć terminów. Zaczynamy od przeglądu zerowego.
2. **Harmonogram producenta kończy się na 192 000 km lub 96 miesiącach** (s. 19 i 22). Dalej powtarzamy cykl. To nasze założenie i strona tak je oznaczy.
3. **Obchód pod kątem rdzy i wymiana płynu hamulcowego co 24 miesiące to praktyka spoza instrukcji.** Strona też to oznaczy.
4. **Największe ryzyko to nadal wygląd modelu 3D.** Dlatego powstaje pierwszy i czeka na Twoją decyzję.
5. **Strona nie działa bez internetu i sama nie wyśle powiadomienia.** Przypomnienia idą przez kalendarz, a kartę „Awaria w trasie” da się zapisać w telefonie.

## Jak to działa w użyciu

- **Start:** auto w 3D w Twoim kolorze, pod nim „Teraz” z najwyżej trzema zadaniami i szybkie pole na przebieg.
- **Zadanie i część są połączone.** Dotknięcie zadania obraca model, otwiera maskę i podświetla część. Dotknięcie części pokazuje jej zadania.
- **Widoki:** nadwozie, silnik, podwozie, prześwietlenie. **Zakładki:** Auto, Zadania, Rdza, Historia, a od etapu 3 także Pomoc.
- **Status** ma zawsze kolor i podpis: Zaległe, Wkrótce (do 1 000 km lub 30 dni), W porządku, Do sprawdzenia.
- **Miara prostoty:** od otwarcia strony do opisu „jak to zrobić” najwyżej trzy dotknięcia.
- Lista działa też bez 3D, gdyby grafika się nie uruchomiła.

## Etapy

Każdy etap kończy się nową wersją strony do obejrzenia i commitem.

### Etap 0. Próba 3D (decyzja: dalej czy zmiana drogi)

**Stan na 26 grudnia 2026:**

| Co | Stan |
|---|---|
| Notatki, plan, model 3D | gotowe, w repozytorium |
| Model: nadwozie, otwierana maska, podwozie, 19 części do wybrania pod maską | 149 805 trójkątów (limit 150 tys.), 2,76 MB (limit 3 MB) |
| Szkielet strony, wygląd, czcionka, cień pod autem, rozmiar pliku dla paska postępu | zaczęte, **jeszcze niezapisane w repozytorium** |
| Opisy części, scena 3D, testy, publikacja | do zrobienia |

**Kolejność prac:**

1. **Zapisać to, co jest** (commit i push), bo kontener może zniknąć.
2. **`app/data/parts.json`: 25 kart.** Pod maską 19, na zewnątrz 6: koło, reflektory, lampa tylna, wycieraczki, wlew paliwa, podszybie. Karta ma: nazwę po polsku i angielsku, gdzie to jest, po co, jak sprawdzić, na co uważać, stronę instrukcji i ustawienie kamery. Zdania spoza instrukcji mają podpis „nasza rada”. Pozostałe obiekty dostają samą nazwę, żeby każde dotknięcie coś mówiło.
3. **`app/js/scene.js`: scena.** Światło studyjne przenoszę ze sprawdzonego podglądu modelu.
   - Widoki: Nadwozie, Silnik (maska otwiera się sama), Prześwietlenie (blacha staje się konturem).
   - Dotknięcie trafia też obok części, do 30 px, bo uchwyt bagnetu na telefonie ma kilka pikseli.
   - Wybrana część dostaje żółtą metkę z linią, jak na rysunku w instrukcji. Zasłonięta prześwituje na żółto.
   - Obraz odświeża się tylko w ruchu, żeby telefon się nie grzał. Gdy brakuje płynności, strona sama obniża rozdzielczość.
4. **`app/js/ui.js` i `app/js/main.js`:** lista w czterech grupach, od „Sprawdzisz bez narzędzi”, karta części, wybór lakieru i grilla (start: niebieski i czarny), zapamiętanie wyboru. Lista działa także bez 3D.
5. **`tests/ui.cjs`** i oglądanie zrzutów (niżej, w weryfikacji).
6. **Publikacja prywatnej strony** przez `publish_files`: pliki z `app/` bez tego przedrostka. Claude nie podaje plików `.glb` ani `.bin` (błąd 415, sprawdzone), więc model idzie jako tekst w pliku `.json`.
7. **Commit, push i stop.** Dalej decydujesz Ty.
8. **Jedna runda poprawek według Twoich zdjęć:** odcień lakieru, felgi, dodatki, osprzęt pod maską. Strona próbna nie czeka na zdjęcia.

**Zdjęcia, które wyślesz jutro.** Najbardziej pomogą te:

| Co | Jak | Po co |
|---|---|---|
| Całe auto: skos z przodu, skos z tyłu, bok | z ok. 5 m, z wysokości pasa, w dzień, w cieniu | bryła, felgi, relingi, odcień |
| Komora silnika | z góry od przodu, potem lewa i prawa strona | czy części leżą tam, gdzie w modelu |
| Trzy naklejki i tabliczki: przebieg paska, ciśnienie w oponach, tabliczka nadwozia | z bliska, ostro | przebieg paska, ciśnienie, kod lakieru |
| Każde miejsce z rdzą | jedno z daleka, jedno z bliska z monetą dla skali | punkt startowy mapy rdzy (etap 2) |

Zakryj tablicę rejestracyjną i numer VIN, nie są mi potrzebne. Zdjęcia służą mi tylko do porównania: nie trafią do repozytorium ani na stronę, chyba że o to poprosisz.

**Wygląd strony:** garaż w płaskich polach koloru: biała ściana, zielonkawa lamperia, betonowa posadzka z liniami stanowiska, w ciemnym motywie ten sam garaż nocą. Żółte jest tylko to, czego można dotknąć, tak jak uchwyty bagnetów pod prawdziwą maską.

**Twoja decyzja po obejrzeniu na iPhonie:**
- Czy od razu widać, że to Cherokee?
- Czy obraca się płynnie? Strona pokaże zmierzoną liczbę klatek na sekundę. Tryb oszczędzania baterii ogranicza iPhone'a do 30.
- Czy trafiasz w część, której chcesz dotknąć?

**Jeśli wygląd nie przejdzie:** gotowe nadwozie ze sklepu (ok. 13 USD, po sprawdzeniu licencji), a do niego nasze części. O zakupie decydujesz Ty. Reszta planu się nie zmienia.

### Etap 1. Terminy i przypomnienia

**Start z autem** (przy każdym pytaniu jest „nie wiem”):
- VIN: strona odczyta z niego napęd, skrzynię, silnik, liczbę drzwi i rocznik (s. 13). Zapisze wynik, nie numer.
- Kolor z listy lakierów rocznika 1999 (s. 1697), przebieg, ostatnie serwisy, sposób jazdy, klimatyzacja, ABS, rodzaj zegarów (s. 346).

**Przegląd zerowy przy aucie:** ciśnienie z naklejki, metka na tylnym moście (s. 95; od niej zależy ilość oleju: 1,66 albo 2,08 l, s. 17), zdjęcie naklejki z biegiem paska, kod `MX` na bloku jako dowód, że to 4.0L (s. 1087). Potem próby bez narzędzi: test zegarów (s. 350–352), serwo hamulca (s. 169), napięcie akumulatora (s. 291).

**Zadania z harmonogramu** (s. 18–22, wyliczone z tekstu instrukcji):

| Zadanie | Zwykła jazda (A) | Trudne warunki (B) |
|---|---|---|
| Olej silnikowy z filtrem, smarowanie drążków kierowniczych | 12 000 km / 6 mies. | 5 000 km |
| Smarowanie sworzni kulowych | 24 000 km / 12 mies. | 10 000 km |
| Kontrola okładzin hamulcowych | 36 000 km / 18 mies. | 19 000 km |
| Płyn w skrzyni AW4 | 48 000 km / 24 mies. | 19 000 km |
| Olej w mostach | brak terminu | 19 000 km (teren, holowanie) |
| Płyn w reduktorze NV231, świece, kontrola paska | 48 000 km / 24 mies. | 48 000 km |
| Filtr powietrza | 48 000 km / 24 mies. | kontrola 24 000, wymiana 48 000 km |
| Przewody zapłonowe | 96 000 km / 48 mies. | 96 000 km |
| Płyn chłodniczy | po 36 mies., potem 48 000 km / 24 mies. | po 82 000, potem co 48 000 km |
| Opony, akumulator, poziomy płynów, światła | co miesiąc | co miesiąc |
| Wydech, przewody hamulcowe, węże chłodzenia, rotacja kół | przy wymianie oleju | przy wymianie oleju (rotacja co drugą) |

**Zadania spoza harmonogramu, znalezione w innych rozdziałach:**

| Kiedy | Co |
|---|---|
| Co 800 km | poziom oleju silnikowego (s. 1035) |
| Przy wymianie oleju | węże hamulcowe (s. 171), krzyżaki i smarowniczka przedniego wału (s. 49–50), osłonki końcówek drążków (s. 1317) |
| Wiosną i jesienią | smarowanie zamków, zawiasów i uszczelek (s. 1713, 1752), koło zapasowe (s. 1686), wlot powietrza pod szybą bez liści (s. 1822; rytm nasz) |
| Raz w roku | przewody klimatyzacji (s. 1824), pasy (s. 1742–1743; rytm nasz) |
| Po zdarzeniu | jazda przez głęboką wodę (s. 64, 1034), zdjęcie koła (s. 1692–1694), postój od 20 dni (s. 294) |
| Poza instrukcją | płyn hamulcowy, obchód pod kątem rdzy |

**Zasady liczenia:**
- Decyduje to, co wypadnie pierwsze: kilometry albo czas (s. 18).
- Harmonogram B dotyczy m.in. tras poniżej 8 km, kurzu, holowania i terenu (s. 18). Nie podaje miesięcy, więc bierzemy je z A. To nasze założenie.
- „Nie wiem” trafia do przeglądu zerowego w kolejności: hamulce, opony, układ kierowniczy, chłodzenie, olej, reszta.
- Datę zadań liczonych w kilometrach prognozujemy z historii przebiegu.

**Karta zadania:** co to jest i po co; skąd termin; narzędzia; płyn i ilość; moment dokręcania; na co uważać przy zakupie; strona instrukcji; stopień ryzyka (w domu, z kimś doświadczonym, warsztat); co powiedzieć w warsztacie; przycisk „Zrobione” (data, przebieg, koszt, notatka, zdjęcie).
- Pełne kroki dostają prace bezpieczne bez podnoszenia auta. Pierwsza z nich to filtr powietrza (s. 1253).
- Hamulce, układ kierowniczy i praca pod podniesionym autem mają domyślnie „warsztat”.

**Przypomnienia:** przycisk dodaje wydarzenie do Kalendarza Google przez połączenie, które masz już w Claude (z pytaniem o zgodę). Zapasowo plik `.ics` do kalendarza iPhone'a.

- **Gotowe, gdy:** wpis z iPhone'a widać na MacBooku; „Zrobione” przelicza termin i da się je cofnąć; historię można zapisać do pliku i wczytać; pierwsze przypomnienie pojawia się na iPhonie.

### Etap 2. Rdza

- **Mapa rdzy:** dotykasz miejsca na nadwoziu lub podwoziu i dodajesz zdjęcie, datę i stopień (odprysk, pęcherze, dziura). Zdjęcia tego samego miejsca da się porównać w czasie.
- **Obchód z kamerą, która prowadzi po aucie:** co miesiąc 5 miejsc widocznych bez narzędzi, wiosną i jesienią pełna lista. Są na niej szwy ze s. 1796–1807, zamknięta skrzynka progu (s. 1791–1792), styk słupka z progiem pod błotnikiem (s. 1759), półka akumulatora (s. 297), przewody hamulcowe (s. 171), wydech (s. 1179–1180) i taśmy zbiornika paliwa (s. 1223). Instrukcja pokazuje, gdzie fabryka uszczelniała; że tam zbiera się rdza, to nasz wniosek.
- **„Mokra podłoga?”** Prosta ścieżka: przeciek z zewnątrz (s. 1712–1713), skropliny klimatyzacji albo nagrzewnica (s. 1855–1856).
- **Porada zależna od stopnia.** Odprysk: zaprawka krok po kroku (s. 1696). Dziura w przednim błotniku: wymiana, bo jest przykręcony (s. 1721). Podłużnice, mocowania zawieszenia i przekładni kierowniczej: od razu warsztat, bo to elementy nośne.
- **Karta „zanim warsztat zacznie”:** przy konserwacji zasłonić wały i krzyżaki (s. 49), nie pokrywać osłon cieplnych wydechu (s. 1179), przed spawaniem lewego progu odsunąć wiązkę przewodów (s. 991).
- **Gotowe, gdy:** pierwsze ognisko rdzy z Twojego auta ma pinezkę, zdjęcie i poradę.

### Etap 3. „Co się dzieje?”

- **Objawy:** wybierasz np. „grzeje się” albo „stuka z przodu”, a podejrzane części świecą się w 3D, od najłatwiejszej do sprawdzenia. Źródłem są tabele instrukcji: hamulce (s. 166–168), chłodzenie (s. 225–232), rozruch (s. 304), silnik (s. 1041–1044, 1240–1242), kierownica (s. 1296–1298), skrzynia (s. 1517–1518), reduktor (s. 1617), opony (s. 1687–1688), ogrzewanie i klimatyzacja (s. 1832–1838).
- **Karty:** „Awaria w trasie” (kable, holowanie, podnoszenie: s. 23–26; silnik po zassaniu wody: s. 1034), „Bezpieczniki” (s. 554–555, 590–592), „Lampki i dzwonki” (symbole: s. 5; znaczenie: s. 168, 448, 519, 1915), „Kiedy włączać 4x4” (tylko na luźnej lub śliskiej drodze, s. 1616), „Śruba bez podanego momentu” (s. 11).
- Następne poradniki krok po kroku dobieramy według tego, co wyjdzie w przeglądzie zerowym.
- **Gotowe, gdy:** dziesięć pierwszych objawów prowadzi do części i pierwszego sprawdzenia, a zapisana karta „Awaria w trasie” otwiera się na iPhonie bez internetu.

### Etap 4. Odczyt z auta z laptopa (na przyszłość, teraz nie budujemy)

- **Droga:** strona zainstalowana jako aplikacja z programu Claude na MacBooku, kabel USB, złącze pod deską na lewo od kolumny kierownicy (s. 1238). iPhone nie połączy się z autem, ale pokaże zapisane odczyty.
- **Odczyta:** obroty, temperaturę płynu, napięcie, obciążenie silnika, korekty paliwa, sondy lambda i kody błędów. Kod dostanie proste wyjaśnienie i część w 3D. Lista kodów (s. 1917–1929) obejmuje też inne auta koncernu, więc bierzemy tylko te możliwe w 4.0L z AW4. Kod wskazuje obwód, a nie zepsutą część (s. 1915).
- **Nie odczyta** ABS, poduszek ani szczegółów usterki skrzyni. Przebiegu najpewniej też nie, bo licznik jest w zestawie wskaźników (s. 346). Brak błędów nie oznacza sprawnego auta: sterownik nie wykrywa m.in. zużytych świec, niskiego ciśnienia paliwa i brudnego filtra powietrza (s. 1932).
- **Kolejność:** najpierw bezpłatna próba na MacBooku, czy aplikacja widzi porty; dopiero potem zakup; potem pierwsze pytanie do sterownika o listę dostępnych parametrów.
- **Wymagania na kabel:** zgodny z ELM327, protokół ISO 9141-2 (s. 903), układ FTDI, prawo zwrotu. Kandydat do sprawdzenia: OBDLink SX. **Nie kupuj kabla „KKL” ani „VAG 409.1”**, to prosty przewód do aut grupy VW. MacBook z samym USB-C potrzebuje przejściówki, a laptop z Windows musi mieć co najmniej Windows 10.
- **Technicznie:** `app/js/obd.js`, możliwość `desktop` z uprawnieniem `full-access` proszona dopiero po kliknięciu „Połącz z autem”, krótki mostek do portu (powłoka na macOS, PowerShell na Windows), testy na własnym symulatorze adaptera. Tylko odczyt, bez kasowania błędów. Gdy kabel milczy, najpierw bezpiecznik 17 pod maską (s. 555). Kabel wyjmujemy po użyciu, bo pin 16 ma stałe zasilanie (s. 903).

## Pliki

Układ docelowy. W repozytorium są już pliki etapu 0; reszta powstaje etapami.

```
docs/notatki-z-instrukcji.md   notatki z pełnej lektury, z numerami stron
app/index.html, app/css/app.css
app/js/main.js        start, nawigacja, spięcie modułów
app/js/scene.js       model, kamera, kolor, wybór części, maska, prześwietlenie
app/js/ui.js          lista, karty, formularze
app/js/schedule.js    liczenie terminów: czyste funkcje, bez dostępu do strony
app/js/vin.js         odczyt wersji z numeru VIN: czyste funkcje
app/js/store.js       zapis: baza strony albo wersja lokalna do testów
app/data/parts.json   25 części w etapie 0, potem ok. 45: nazwa PL i EN, gdzie jest, po co, kamera, zadania
app/data/tasks.json   zadania, terminy A i B, zdarzenia, kroki, ryzyko, uwagi przy zakupie
app/data/specs.json   wartości ze stroną, dosłownym cytatem i drugą wartością, gdy jest
app/data/rust.json    punkty obchodu (etap 2)
app/data/help.json    objawy i karty (etap 3)
app/model/            xj.json (model jako base64), cien.png (cień pod autem), info.json (rozmiar do paska postępu)
model/xj.glb          ten sam model do podglądu w innych programach
app/fonts/            czcionka Barlow (licencja OFL)
app/vendor/           three.js 0.187.0 z GLTFLoader i OrbitControls
model/build_xj.py     budowa modelu (bpy 5.3.1, Python 3.13) z geo.py, nadwozie.py, komora.py,
                      podwozie.py, sprawdz.py i zmniejsz.py
tools/verify_specs.py porównanie wartości z tekstem PDF
tests/schedule.test.js, tests/vin.test.js, tests/ui.cjs
README.md, .gitignore (*.pdf)
```

**Dane na stronie (`db`, jeden dokument na wpis):** `car/profile`, `odometer/{id}`, `services/{id}`, `rust/{id}` i `rust/{id}/photos/{id}`. Zdjęcia idą do `assets`, zmniejszone do 1600 px. Potrzebne możliwości strony: `db`, `assets`, `downloads`, `ui` i `mcp` (kalendarz).

**Zasady wykonania:**
- Zwykłe moduły JS bez bundlera. Biblioteki jako własne pliki, bez CDN, bo etap 4 da stronie dostęp do komputera.
- Żadnych danych startowych zapisywanych przy otwarciu strony. Wpisany tekst przetrwa publikację nowej wersji.
- Tylko dane dla 4.0L, AW4, NV231 i kierownicy po lewej. Każda wartość ma numer strony, a nasze wnioski są oznaczone jako nasze.
- PDF i jego strony nie trafiają do repozytorium ani na stronę (prawa autorskie). Używamy faktów z numerem strony i własnych opisów.
- Przed pisaniem strony: przewodnik artifactów (tematy `pages` i `design`) i skill `frontend-design`.
- Praca na gałęzi `claude/peaceful-hypatia-6dprpw`, bez pull requesta.

## Weryfikacja

1. **Terminy i VIN:** `node --test tests/`. Przypadki: km przed czasem, czas przed km, nieznana historia, przebieg ponad 192 000 km, zmiana A na B, cofnięcie „Zrobione”, zadanie po zdarzeniu, brak nowych przebiegów, VIN błędny i VIN innej wersji.
2. **Liczby:** `python3 -I tools/verify_specs.py <ścieżka do PDF>`.
   - Każda wartość ma na wskazanej stronie dosłowny cytat. Sama liczba nie wystarcza: odstęp elektrod świec jest na s. 335 zapisany jako „.89 mm”.
   - Pary N·m i ft-lb muszą się zgadzać. Na s. 41 jest błąd druku: 75 N·m obok 40 ft-lb.
   - Skrypt odrzuca strony innych wersji (diesel, 2.5L, kierownica po prawej, 30RH, NV242, skrzynie ręczne), przykładowy schemat ze s. 536–537 i amerykańską tabelę żarówek ze s. 442.
   - Wartości odczytane z rysunku mają osobne oznaczenie i sprawdzam je wzrokowo.
3. **Strona:** `node tests/ui.cjs` (Playwright i Chromium) w rozmiarze telefonu (390 × 844) i laptopa (1440 × 900), w jasnym i ciemnym motywie. W etapie 0 sprawdza, że:
   - każda z 25 kart otwiera się z listy i po dotknięciu części na modelu;
   - z ustawionej kamery część naprawdę widać (promień z kamery trafia w nią, a nie w coś przed nią);
   - konsola jest bez błędów, a lista działa przy wyłączonym 3D;
   - wybór lakieru i grilla zostaje po odświeżeniu, a przy włączonym „ogranicz ruch” nie ma animacji.

   Zrzuty ekranu oglądam przed publikacją.
4. **Dane:** po publikacji zapis próbny w jednym widoku, odczyt w drugim i przez `db_list`, potem usunięcie próby.
5. **iPhone:** tutaj mam tylko Chromium, więc Safari sprawdzasz na swoim telefonie po każdym etapie.

**Sprawdzone:** skrypt buduje plik GLB, a three.js pokazuje go w Chromium; sylwetka z boku pasuje do rysunku ze s. 26; nic nie wystaje przez zamkniętą maskę; terminy A i B wyliczone skryptem; strony cytowane w planie i fakty do kart etapu 0 porównane z tekstem PDF lub obejrzane.

**Jeszcze niesprawdzone:** gotowa strona; publikacja pliku `.glb`; płynność na iPhonie; wpis do kalendarza ze strony; aplikacja na MacBooku.

## Poza zakresem

Praca bez internetu, powiadomienia wysyłane przez samą stronę, wyszukiwarka po całym PDF, inne wersje XJ, kasowanie błędów, publiczne udostępnianie (zobaczyłaby je każda osoba z linkiem, razem z historią i zdjęciami).

## Źródła zewnętrzne

- Wymiary: [CarExpert](https://www.carexpert.com.au/jeep/cherokee/1999/base/exterior-and-dimensions), [Edmunds](https://www.edmunds.com/jeep/cherokee/1999/features-specs/?style=6185)
- Typowe słabe punkty i rdza XJ: [DrivingLine](https://drivingline.com/articles/jeep-cherokee-xj-buyers-guide), [1A Auto](https://blog.1aauto.com/?p=19627), [motoryk](https://motoryk.com/bikes/jeep/cherokee-classic-xj-4-0l-4wd/problems)
- Zapasowe nadwozie: [CGTrader](https://www.cgtrader.com/3d-models/car/suv/classic-jeep-cherokee-xj-suv)
- Odczyt z auta: [OBDLink SX](https://www.obdlink.com/products/obdlink-sx/), [problemy tanich ELM327 z XJ](https://www.cherokeeforum.com/f2/elm-327-a-110638/), [wymagania programu Claude](https://support.claude.com/en/articles/10065433), [Bluetooth w przeglądarkach](https://caniuse.com/web-bluetooth)
