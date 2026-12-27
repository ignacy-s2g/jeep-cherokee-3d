# Plan: platforma 3D do dbania o Jeepa Cherokee Sport 1999 (4.0L)

## Kontekst

**Problem.** Auto ma 27 lat, a wiedza o nim siedzi w angielskiej instrukcji na 1948 stron, która miesza kilka silników i skrzyń oraz wersje z kierownicą po obu stronach. Zła strona daje zły płyn: dla skrzyni 30RH instrukcja odradza Dexron (s. 1410), a dla Twojej AW4 właśnie Dexron jest właściwy (s. 1521). Terminów nikt nie pilnuje, a na nadwoziu zaczyna się rdza.

**Prośba.** Interaktywna, bardzo intuicyjna platforma 3D dla osoby, która dopiero uczy się mechaniki. Odczyt parametrów z auta jest na przyszłość, z laptopa, po kablu.

**Efekt.** Po otwarciu strony na iPhonie od razu widać, co zrobić teraz, gdzie to jest w aucie i czy zrobić to w domu, czy oddać do warsztatu.

## Stan prac, 27 grudnia 2026

| Etap | Stan |
|---|---|
| 0. Próba 3D | zaliczona na iPhonie |
| 1. Terminy i przypomnienia | na stronie. Doszły komora silnika jak w wersji europejskiej, gęstsza siatka modelu, ruch kart, szkło i litery z ustawień telefonu |
| 2. Rdza | niezaczęty, dostanie osobny plan po ocenie etapu 1 |
| 3. „Co się dzieje?” | niezaczęty |
| 4. Odczyt z auta | niezaczęty, z laptopa po kablu |

**Czego jeszcze nikt nie sprawdził, bo wymaga iPhone'a:** czy obracanie i panel są płynne z gęstszym modelem, czy litery idą za ustawieniem telefonu, czy przebieg wpisany na iPhonie widać na MacBooku i czy próbne przypomnienie odzywa się po 10 minutach.

**Czego nie wiadomo o aucie:** czy ma ABS i tempomat (są w modelu, bo miało je auto ze zdjęcia), kod lakieru z tabliczki i rozmiar opon.

## Ustalenia

| Temat | Decyzja |
|---|---|
| Auto | 4.0L, automat AW4, 4x4 z reduktorem NV231, kierownica po lewej, seryjne, licznik w km |
| Nadwozie | cztery drzwi boczne, relingi z dwiema poprzeczkami, stalowe felgi z pięcioma otworami, beżowe fotele; belki zderzaków, poszerzenia i grill w kolorze auta |
| Do sprawdzenia przy aucie | kod lakieru: ze zdjęć wychodzi Deep Amethyst, kod TCN (s. 1697); rozstrzyga tabliczka w komorze silnika (s. 4). Rozmiar opon: napis na boku opony |
| Kolejność | najpierw terminy, potem rdza |
| Urządzenia | iPhone i MacBook ze wspólnymi danymi; starszy laptop z Windows najwyżej do etapu 4 |
| Przypomnienia | Kalendarz Apple na iPhonie |
| Hosting | prywatna strona w Claude, kod w tym repozytorium |
| Wygląd 3D | własny model techniczny: dobra ilustracja, nie zdjęcie |
| Zdjęcia | osiem zdjęć całego auta z 27 grudnia 2026; służą tylko do porównania, nie ma ich w repozytorium ani na stronie |

## Etap 0. Próba 3D: zaliczona 27 grudnia 2026

**Strona (widoczna tylko dla Ciebie):** https://example.com/moj-jeep

**Twoja ocena na iPhonie:** od razu widać, że to Cherokee, auto obraca się płynnie, trafiasz w części. Model zostaje i nie kupujemy gotowego nadwozia.

**Jest:** auto w garażu, widoki Nadwozie, Silnik i Prześwietlenie, 25 opisanych części, 10 lakierów z 1999 roku. Lista działa także bez 3D. Testy w Chromium: 246 dobrze, 0 źle. Wszystkie 20 plików na stronie jest takich samych jak w repozytorium.

**Domknięcie zaraz po zatwierdzeniu planu:** pełne testy i podgląd w ramce Claude na ostatecznej wersji (po ostatniej drobnej zmianie powtórzona była tylko część testów), ten plan do `docs/plan.md`, commit i push.

**Zdjęcia.** Najbardziej pomogą te:

| Co | Jak | Po co |
|---|---|---|
| Całe auto: skos z przodu, skos z tyłu, bok | z ok. 5 m, z wysokości pasa, w dzień, w cieniu | bryła, felgi, relingi, odcień |
| Komora silnika | z góry od przodu, potem lewa i prawa strona | czy części leżą tam, gdzie w modelu |
| Naklejki i tabliczki: przebieg paska, ciśnienie w oponach, tabliczka nadwozia | z bliska, ostro | przebieg paska, ciśnienie, kod lakieru |
| Każde miejsce z rdzą | jedno z daleka, jedno z bliska z monetą dla skali | punkt startowy mapy rdzy (etap 2) |

Zakryj tablicę rejestracyjną i numer VIN, nie są mi potrzebne. Zdjęcia służą tylko do porównania: nie trafią do repozytorium ani na stronę, chyba że o to poprosisz.

**Runda poprawek po zdjęciach: zrobiona 27 grudnia 2026.** Położenie aparatu policzone dla czterech zdjęć (bok, przód, tył, skos), potem obrys modelu nałożony na zdjęcie. Znane wymiary, np. tablica 520 × 114 mm i reflektor 200 × 142 mm, trafiają średnio co do 11–12 mm, a na skosie co do 22 mm.

| Różnica względem auta | Poprawka |
|---|---|
| lakier VB3, czarny grill | TCN, grill w kolorze auta; odcień w cieniu i w świetle różni się od średniej ze zdjęć o mniej niż 10° |
| boczne listwy 9 cm za nisko, boczny kierunkowskaz 45 cm za daleko z tyłu | przesunięte na miejsce ze zdjęcia |
| tylna szyba, klapa i pas z reflektorami za wąskie | poszerzone; klapa zachodzi na bok auta |
| lampy tylne z trzema pasami | cztery: czerwony, pomarańczowy, biały, duży czerwony |
| zderzaki i poszerzenia prawie czarne | belki i poszerzenia w lakierze, narożniki i listwy z szarego plastiku |
| brak relingów, inne felgi, szare fotele, kanciaste lusterka | dodane albo zbudowane od nowa |

**Komora silnika: zbudowana od nowa 27 grudnia 2026.** Poprzedni układ pochodził z rysunków w instrukcji, czyli z wersji amerykańskiej, i nie zgadzał się z Twoim autem. Nowy idzie za zdjęciem wersji europejskiej, wskazanym przez Ciebie jako podobne, i za czterema zdjęciami 4.0L z lat 1997–2001. Doszły m.in. rezonator nad silnikiem, blok ABS, siłownik tempomatu, osłony wentylatorów, węże i podpórka maski. Źródła i dokładność są w [notatkach](notatki-z-instrukcji.md#komora-silnika-ze-zdjęć-nie-z-instrukcji).

**Gęstsza siatka: 27 grudnia 2026.** Model ma 331 tys. trójkątów zamiast 167 tys. Gładkie krawędzie, na których z bliska widać kanty (załamanie ponad 18°), to 7,6% długości zamiast 15,7%. Model wczytuje się spakowany: 3,5 MB zamiast 4,5 MB. Szukanie części pod palcem trwa w teście najwyżej 2 ms, wcześniej do 5 ms. Przy okazji zniknęły: blacha przebijająca pas przedni pod reflektorem, szpara nad tylną lampą, kanciaste lusterka i linia na poszerzeniu nadkola.

**Karty, ruch i dotyk: 27 grudnia 2026.** Karty i kroki przewodnika wjeżdżają z prawej i tą samą drogą wracają. Cofnięcie w połowie zawraca kartę z miejsca, w którym jest, bez skoku. Zakładki i przejście z części na część się przenikają. Okno „Kolor” wyrasta z przycisku, a powiadomienie wysuwa się zza paska zakładek. Przyciski zmieniają wygląd w chwili dotknięcia, wiersze listy po 60 ms, żeby nie migały przy przewijaniu, a część na aucie po 80 ms dostaje żółty kontur. Odsunięcie palca niczego nie otwiera. Przy włączonym „Ogranicz ruch” nic się nie przesuwa, zostaje samo przenikanie. Pilnuje tego `tests/karty.cjs`.

**Szkło, litery i kontrast: 27 grudnia 2026.** Przez pasek widoków i przyciski na scenie widać rozmyte auto. Gdy obraz zwalnia, strona najpierw zdejmuje rozmycie, a potem zmniejsza ostrość. Co nic nie dało, wraca. Litery idą za wielkością tekstu ustawioną w iPhonie albo w przeglądarce: w panelu najwyżej dwa razy większe niż zwykle, na scenie i w zakładkach najwyżej o ćwierć, żeby nie zasłoniły auta. Gdy panel robi się za wąski na duże litery, pola i tabelki schodzą jedno pod drugie. Przy „Zwiększ kontrast” tła są pełne, drugi plan ma kolor zwykłego tekstu, a pola i przyciski mają obwódkę. Safari nie zna ustawienia [„Zmniejsz przezroczystość”](https://caniuse.com/wf-prefers-reduced-transparency), więc na iPhonie pełne tła daje tylko „Zwiększ kontrast”. Pilnuje tego `tests/litery.cjs`: każdy ekran przy tekście większym o 35% i dwa razy, na telefonie w pionie i w poziomie oraz na laptopie. Kontrast napisów na szkle liczy się dla najgorszego przypadku, czyli czerni i bieli pod spodem. W rogu sceny na telefonie jest jeden napis naraz, najpierw podpowiedź, a po pierwszym dotknięciu tytuł, bo dwa wchodziły na dach auta, gdy aplikacja Claude zabierała część wysokości ekranu.

## Etap 1. Terminy i przypomnienia

**Start na telefonie (liczby przykładowe):**

```
┌──────────────────────────────┐
│  auto w 3D: świecą części    │
│  z trzech pierwszych zadań   │
│  [Nadwozie] [Silnik] [Spód]  │
├──────────────────────────────┤
│ Teraz                        │
│  Kontrola miesięczna  Zacznij│
│  Hamulce            Sprawdź  │
│  Olej i filtr       Zaległe  │
│ Przebieg  187 400 km  Zmień  │
├──────────────────────────────┤
│  Auto     Zadania   Historia │
└──────────────────────────────┘
```

Dotknięcie zadania obraca auto i podświetla część. Dotknięcie części pokazuje jej zadania. Od otwarcia strony do opisu „jak to zrobić” są najwyżej trzy dotknięcia. Prześwietlenie staje się przełącznikiem na scenie, bo czwarty przycisk nie mieści się na telefonie.

### Kolejność prac

1. **Próba na telefonie, bo na niej stoi cała reszta.** Do obecnej strony dochodzą pole przebiegu i próbne przypomnienie, które ma się odezwać po 10 minutach. Sprawdzasz, czy przebieg wpisany na iPhonie widać na MacBooku i czy iPhone przyjmuje plik do kalendarza i pokazuje powiadomienie. Na wynik nie czekam z punktami 2–4, bo od niego nie zależą.
2. **Model: części pod autem.** Mosty, skrzynia z reduktorem, wały, wydech i zbiornik powstają w `model/podwozie.py` osobno, a potem są sklejane w jeden obiekt, więc dziś nie da się ich wskazać. Rozdzielam je, z silnika wydzielam miskę oleju i dodaję widok „Spód” (`WIDOKI` w `app/js/scene.js`), w którym auto unosi się jak na podnośniku. Limit od 27 grudnia 2026: 350 tys. trójkątów i 4 MB na stronie.
3. **Liczenie terminów i odczyt VIN:** czyste funkcje w `app/js/schedule.js` i `app/js/vin.js`, z testami, zanim powstaną ekrany.
4. **Treść zadań:** `app/data/tasks.json` i `app/data/specs.json` razem z `tools/verify_specs.py`, który szuka każdego cytatu na wskazanej stronie PDF.
5. **Ekrany** w `app/js/tasks.js`: Teraz, Zadania, karta zadania, „Zrobione”, Historia, start z autem i przewodnik 3D. Używam gotowych `el`, `zdanie`, `strony` i `rysujKarte` z `app/js/ui.js` oraz `wybierz` ze sceny. Ramka „Oceń tę próbę” znika.
6. **Testy, nowa wersja strony, Twoje sprawdzenie na iPhonie.**

### Przewodnik 3D

Kontrola miesięczna i przegląd zerowy prowadzą po kolei. Kamera podjeżdża do części, karta mówi, co sprawdzić, a Ty wybierasz „W porządku” albo „Coś nie gra”. Uwaga zostaje w „Teraz”, dopóki jej nie zamkniesz. W etapie 2 ten sam mechanizm poprowadzi obchód pod kątem rdzy.

Kontrola miesięczna ma osiem punktów: opony, akumulator, płyn chłodniczy, płyn hamulcowy, wspomaganie, skrzynia i światła (s. 18) oraz olej silnikowy (s. 1035).

### Start z autem i przegląd zerowy

Przy każdym pytaniu jest „nie wiem”. Pytania: przebieg, sposób jazdy, ostatnie serwisy (olej, hamulce, płyn chłodniczy, skrzynia, świece, opony), klimatyzacja, ABS, rodzaj zegarów (s. 346).

VIN jest opcjonalny. Strona odczyta z niego napęd, skrzynię, liczbę drzwi, silnik i rocznik (pozycje 5–8 i 10, s. 13) i zapisze wynik, nie numer.

**Przegląd zerowy przy aucie:** ciśnienie z naklejki, metka na tylnym moście (s. 95; od niej zależy ilość oleju: 1,66 albo 2,08 l, s. 17), zdjęcie naklejki z biegiem paska, kod `MX` na bloku jako dowód, że to 4.0L (s. 1087). Potem próby bez narzędzi: test zegarów (s. 350–352), serwo hamulca (s. 169), napięcie akumulatora (s. 291).

Pierwszym wynikiem będzie więc lista „do sprawdzenia”, a nie gotowy kalendarz. Bez historii serwisu terminów nie da się policzyć.

### Zadania z harmonogramu (s. 18–22)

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
| Kontrola miesięczna: opony, akumulator, poziomy płynów, światła | co miesiąc | co miesiąc |
| Wydech, przewody hamulcowe, węże chłodzenia, rotacja kół | przy wymianie oleju | przy wymianie oleju (rotacja co drugą) |

### Zadania z innych rozdziałów

| Kiedy | Co |
|---|---|
| Przy tankowaniu | poziom oleju silnikowego, najrzadziej co 800 km (s. 18 i 1035), płyn do spryskiwaczy (s. 18). To nawyk: strona o nim mówi, ale go nie liczy, bo przy rzadko wpisywanym przebiegu byłby zawsze „Zaległy” |
| Przy wymianie oleju | węże hamulcowe (s. 171), krzyżaki i smarowniczka przedniego wału (s. 49–50), osłonki końcówek drążków (s. 1317) |
| Wiosną i jesienią | smarowanie zamków, zawiasów i uszczelek (s. 1713, 1752), koło zapasowe (s. 1686), wlot powietrza pod szybą bez liści (s. 1822; rytm nasz) |
| Raz w roku | przewody klimatyzacji (s. 1824), pasy (s. 1742–1743; rytm nasz) |
| Po zdarzeniu | jazda przez głęboką wodę (s. 64, 1034), zdjęcie koła (s. 1692–1694), postój od 20 dni (s. 294) |
| Poza instrukcją | płyn hamulcowy co 24 miesiące, obchód pod kątem rdzy |

### Zasady liczenia

- Decyduje to, co wypadnie pierwsze: kilometry albo czas (s. 18).
- Status ma zawsze kolor i podpis: Zaległe, Wkrótce, W porządku, Do sprawdzenia.
- **Poprawka:** „Wkrótce” zaczyna się na ostatnich 20% odstępu, najwcześniej 1 000 km lub 35 dni przed terminem. Dzięki temu każde zadanie pokaże się przed terminem przynajmniej przy jednej kontroli miesięcznej, a zadania comiesięczne nie świecą się bez przerwy, co robił poprzedni sztywny próg 30 dni.
- „Teraz” pokazuje najwyżej trzy zadania. Najpierw hamulce, opony i układ kierowniczy, potem chłodzenie, olej i reszta. Kontrola miesięczna jest jednym zadaniem.
- Datę z kilometrów prognozujemy dopiero z dwóch odczytów przebiegu oddalonych o co najmniej 14 dni i wtedy „Wkrótce” działa też od tej daty. Wcześniej strona pokazuje tylko, ile kilometrów zostało.
- Harmonogram B dotyczy m.in. tras poniżej 8 km, kurzu, holowania i terenu (s. 18). Nie podaje miesięcy, więc bierzemy je z A.
- Harmonogram kończy się na 192 000 km lub 96 miesiącach (s. 19 i 22). Dalej powtarzamy cykl.
- Założenia spoza instrukcji (miesiące w B, powtarzanie cyklu, płyn hamulcowy, rytm obchodu) strona oznacza jako nasze.

### Karta zadania

Co to jest i po co, skąd termin, narzędzia, płyn i ilość, moment dokręcania, strona instrukcji, stopień ryzyka (w domu, z kimś doświadczonym, warsztat), co powiedzieć w warsztacie, przycisk „Zrobione”.

- „Zrobione” wymaga dwóch dotknięć: data dzisiejsza i ostatni przebieg są już wpisane. Koszt, notatka i zdjęcie są opcjonalne. Wpis da się cofnąć.
- Pełne kroki dostają prace bezpieczne, bez podnoszenia auta. Pierwsza z nich to filtr powietrza (s. 1253). Hamulce, układ kierowniczy i praca pod podniesionym autem mają domyślnie „warsztat”.
- **Uwagi przy zakupie:** filtr oleju ma gwint calowy 3/4 × 16 (s. 1036), nakrętki kół 1/2 × 20 (s. 1694), pompa wody i wentylator muszą być w wersji „reverse” (s. 222–223), żarówki są europejskie (s. 445, nie s. 442), płyn wspomagania to nie ATF (s. 1300). Filtra paliwa pod autem (s. 1207–1208) i zaworu PCV (s. 1936) ten silnik nie ma.
- Instrukcja przeczy sama sobie w ponad 20 miejscach, np. świece 41 N·m (s. 343) albo 37 N·m (s. 1034 i 1106). Karta pokazuje wartość, której używamy, i tę drugą. Ciśnienia w oponach nie podaje wcale (s. 1686).

### Zapis danych

| Dokument w `db` | Zawartość |
|---|---|
| `car/profile` | wersja i wyposażenie auta, sposób jazdy, lakier, grill, czy przypomnienie jest już w kalendarzu |
| `odometer/{id}` | kilometry, dzień |
| `services/{id}` | zadanie, dzień, kilometry, wynik („w porządku” albo uwaga), koszt, notatka, zdjęcia |

- Jeden dokument na wpis, więc dwa urządzenia nie nadpisują sobie danych. Zdjęcia idą do `assets`, zmniejszone do 1600 px.
- Czytać i pisać może tylko właściciel strony (reguły `read` i `write`: `owner`). Historia nie pokaże się więc nikomu, nawet gdyby strona została kiedyś udostępniona.
- Gdy zapis nie odpowiada przez 10 sekund, strona mówi to wprost i nic nie zapisuje po cichu w przeglądarce, żeby dane się nie rozjechały.
- Strona nie wpisuje żadnych danych startowych sama. Tekst wpisany w formularzu przetrwa pojawienie się nowej wersji.
- Historię da się zapisać do pliku i wczytać z powrotem.

### Przypomnienia

- **Jedno stałe wydarzenie:** strona przygotowuje plik `.ics` „Jeep: kontrola miesięczna”, w każdą pierwszą sobotę miesiąca o 10:00, z powiadomieniem i linkiem do strony. Dodajesz je do Kalendarza Apple raz, a dzień i godzinę zmienisz potem w kalendarzu.
- **Dlaczego jedno, a nie osobne do każdego zadania:** strona nie może zmienić ani usunąć wydarzenia w Kalendarzu Apple, więc osobne przypomnienia zostawałyby w nim po „Zrobione”. Stałe wydarzenie się nie dezaktualizuje, a po otwarciu strona pokazuje, co jest na teraz.
- **Gdyby iPhone nie przyjął pliku ze strony:** dodajesz go raz na MacBooku, a kalendarz iCloud przenosi go na telefon.
- Sama strona nie wyśle powiadomienia i nie działa bez internetu.

**Gotowe, gdy:** wpis z iPhone'a widać na MacBooku; „Zrobione” przelicza termin i da się je cofnąć; kontrola miesięczna prowadzi po modelu przez osiem punktów; historię można zapisać do pliku i wczytać; comiesięczne przypomnienie pojawia się na iPhonie.

## Etap 2. Rdza

- **Mapa rdzy:** dotykasz miejsca na nadwoziu lub podwoziu i dodajesz zdjęcie, datę i stopień (odprysk, pęcherze, dziura). Zdjęcia tego samego miejsca da się porównać w czasie.
- **Obchód z kamerą, która prowadzi po aucie:** co miesiąc 5 miejsc widocznych bez narzędzi, wiosną i jesienią pełna lista. Są na niej szwy ze s. 1796–1807, zamknięta skrzynka progu (s. 1791–1792), styk słupka z progiem pod błotnikiem (s. 1759), półka akumulatora (s. 297), przewody hamulcowe (s. 171), wydech (s. 1179–1180) i taśmy zbiornika paliwa (s. 1223). Instrukcja pokazuje, gdzie fabryka uszczelniała; że tam zbiera się rdza, to nasz wniosek.
- **„Mokra podłoga?”** Prosta ścieżka: przeciek z zewnątrz (s. 1712–1713), skropliny klimatyzacji albo nagrzewnica (s. 1855–1856).
- **Porada zależna od stopnia.** Odprysk: zaprawka krok po kroku (s. 1696). Dziura w przednim błotniku: wymiana, bo jest przykręcony (s. 1721). Podłużnice, mocowania zawieszenia i przekładni kierowniczej: od razu warsztat, bo to elementy nośne.
- **Karta „zanim warsztat zacznie”:** przy konserwacji zasłonić wały i krzyżaki (s. 49), nie pokrywać osłon cieplnych wydechu (s. 1179), przed spawaniem lewego progu odsunąć wiązkę przewodów (s. 991).
- **Gotowe, gdy:** pierwsze ognisko rdzy z Twojego auta ma pinezkę, zdjęcie i poradę.

## Etap 3. „Co się dzieje?”

- **Objawy:** wybierasz np. „grzeje się” albo „stuka z przodu”, a podejrzane części świecą się w 3D, od najłatwiejszej do sprawdzenia. Źródłem są tabele instrukcji: hamulce (s. 166–168), chłodzenie (s. 225–232), rozruch (s. 304), silnik (s. 1041–1044, 1240–1242), kierownica (s. 1296–1298), skrzynia (s. 1517–1518), reduktor (s. 1617), opony (s. 1687–1688), ogrzewanie i klimatyzacja (s. 1832–1838).
- **Karty:** „Awaria w trasie” (kable, holowanie, podnoszenie: s. 23–26; silnik po zassaniu wody: s. 1034), „Bezpieczniki” (s. 554–555, 590–592), „Lampki i dzwonki” (symbole: s. 5; znaczenie: s. 168, 448, 519, 1915), „Kiedy włączać 4x4” (tylko na luźnej lub śliskiej drodze, s. 1616), „Śruba bez podanego momentu” (s. 11).
- Następne poradniki krok po kroku dobieramy według tego, co wyjdzie w przeglądzie zerowym.
- **Gotowe, gdy:** dziesięć pierwszych objawów prowadzi do części i pierwszego sprawdzenia, a zapisana karta „Awaria w trasie” otwiera się na iPhonie bez internetu.

## Etap 4. Odczyt z auta z laptopa (na przyszłość, teraz nie budujemy)

- **Droga:** strona zainstalowana jako aplikacja z programu Claude na MacBooku, kabel USB, złącze pod deską na lewo od kolumny kierownicy (s. 1238). iPhone nie połączy się z autem, ale pokaże zapisane odczyty.
- **Odczyta:** obroty, temperaturę płynu, napięcie, obciążenie silnika, korekty paliwa, sondy lambda i kody błędów. Kod dostanie proste wyjaśnienie i część w 3D. Lista kodów (s. 1917–1929) obejmuje też inne auta koncernu, więc bierzemy tylko te możliwe w 4.0L z AW4. Kod wskazuje obwód, a nie zepsutą część (s. 1915).
- **Nie odczyta** ABS, poduszek ani szczegółów usterki skrzyni: AW4 zgłasza zwykłemu czytnikowi tylko P0700 (s. 1922). Przebiegu najpewniej też nie, bo licznik jest w zestawie wskaźników (s. 346). Brak błędów nie oznacza sprawnego auta: sterownik nie wykrywa m.in. zużytych świec, niskiego ciśnienia paliwa i brudnego filtra powietrza (s. 1932).
- **Kolejność:** najpierw bezpłatna próba na MacBooku, czy aplikacja widzi porty; dopiero potem zakup; potem pierwsze pytanie do sterownika o listę dostępnych parametrów.
- **Wymagania na kabel:** zgodny z ELM327, protokół ISO 9141-2 (s. 903), układ FTDI, prawo zwrotu. Kandydat do sprawdzenia: OBDLink SX. **Nie kupuj kabla „KKL” ani „VAG 409.1”**, to prosty przewód do aut grupy VW. MacBook z samym USB-C potrzebuje przejściówki, a laptop z Windows musi mieć co najmniej Windows 10.
- **Technicznie:** `app/js/obd.js`, możliwość `desktop` z uprawnieniem `full-access` proszona dopiero po kliknięciu „Połącz z autem”, krótki mostek do portu (powłoka na macOS, PowerShell na Windows), testy na własnym symulatorze adaptera. Tylko odczyt, bez kasowania błędów. Gdy kabel milczy, najpierw bezpiecznik 17 pod maską (s. 555). Kabel wyjmujemy po użyciu, bo pin 16 ma stałe zasilanie (s. 903).

## Pliki

| Plik | Rola |
|---|---|
| `app/index.html`, `app/css/app.css` | szkielet i wygląd; w etapie 1 dolny pasek i widoki na scenie |
| `app/js/main.js` | start i nawigacja; w etapie 1 spina zapis, zadania i scenę |
| `app/js/scene.js` | model, światło, wybór części; w etapie 1 widok „Spód” i części z zadań |
| `app/js/ruch.js`, `gesty.js` | sprężyny i ślizg liczone wzorem, obracanie i przybliżanie auta |
| `app/js/arkusz.js`, `przejscia.js`, `nacisk.js` | panel na telefonie, ruch kart i okien, reakcja przycisków na dotyk |
| `app/js/ui.js` | lista części, karta części, lakiery |
| `app/js/schedule.js`, `vin.js`, `store.js`, `tasks.js` | **nowe w etapie 1:** terminy, VIN, zapis, ekrany zadań |
| `app/data/parts.json` | karty części; w etapie 1 dochodzą części pod autem i powiązane zadania |
| `app/data/tasks.json`, `specs.json` | **nowe w etapie 1:** zadania oraz wartości ze stroną, cytatem i drugą wartością |
| `app/data/rust.json`, `help.json` | etapy 2 i 3 |
| `model/*.py`, `model/xj.glb` | budowa modelu (bpy 5.3.1, Python 3.13); strona dostaje go jako `app/model/xj.json` |
| `tools/verify_specs.py`, `tests/*.test.js` | **nowe w etapie 1:** porównanie z PDF, testy terminów i VIN |
| `tests/ui.cjs`, `tests/serwer.cjs` | testy strony; w etapie 1 udawany zapis danych i plików |
| `tests/gesty.cjs`, `arkusz.cjs`, `karty.cjs` | gesty, panel i ruch kart sprawdzane klatka po klatce przy zatrzymanym zegarze |
| `tests/litery.cjs` | wszystkie ekrany przy dużych literach, większy kontrast, szkło i oszczędzanie przy wolnym obrazie |
| `docs/notatki-z-instrukcji.md` | notatki z pełnej lektury, z numerami stron |

## Zasady wykonania

- Zwykłe moduły JS bez bundlera, biblioteki jako własne pliki. Strona w Claude podaje tylko znane typy plików (`.glb` i `.bin` kończą się błędem 415) i pilnuje tego test.
- Nowe możliwości strony najpierw deklaruję, potem aktualizuję stronę: `db` (reguły jak wyżej), `downloads` (plik do kalendarza i kopia historii), `assets` (zdjęcia), `ui` (więcej miejsca na telefonie). Strona nie dostaje dostępu do Twoich połączeń w Claude, bo Kalendarz Apple go nie potrzebuje.
- Tylko dane dla 4.0L, AW4, NV231 i kierownicy po lewej. Każda wartość ma numer strony, a nasze wnioski są oznaczone jako nasze.
- PDF i jego strony nie trafiają do repozytorium ani na stronę (prawa autorskie). Używamy faktów z numerem strony i własnych opisów.
- Każdy etap kończy się nową wersją strony i commitem na gałęzi `claude/peaceful-hypatia-6dprpw`, bez pull requesta.

## Weryfikacja

1. **Terminy i VIN:** `node --test tests/`. Przypadki: km przed czasem, czas przed km, nieznana historia, przebieg ponad 192 000 km, zmiana A na B, cofnięcie „Zrobione”, zadanie po zdarzeniu, jeden odczyt przebiegu, zadanie comiesięczne tuż po wykonaniu (ma być „W porządku”), zadanie półroczne przy kontrolach w pierwsze soboty (musi się pokazać przed terminem), VIN błędny i VIN innej wersji. Osobny test sprawdza plik `.ics` z normą RFC 5545.
2. **Liczby:** `python3 -I tools/verify_specs.py <ścieżka do PDF>`.
   - Każda wartość ma na wskazanej stronie dosłowny cytat. Sama liczba nie wystarcza: odstęp elektrod świec jest na s. 335 zapisany jako „.89 mm”.
   - Pary N·m i ft-lb muszą się zgadzać. Na s. 41 jest błąd druku: 75 N·m obok 40 ft-lb.
   - Skrypt odrzuca strony innych wersji (diesel, 2.5L, kierownica po prawej, 30RH, NV242, skrzynie ręczne), przykładowy schemat ze s. 536–537 i amerykańską tabelę żarówek ze s. 442.
   - Wartości odczytane z rysunku mają osobne oznaczenie i sprawdzam je wzrokowo.
3. **Strona:** `node tests/ui.cjs` na telefonie i laptopie, w jasnym i ciemnym motywie. Do obecnych sprawdzeń dochodzą: start z autem, przewodnik 3D od pierwszego do ostatniego punktu, duże litery i większy kontrast, „Zrobione” i cofnięcie, dwa okna z tymi samymi danymi, brak odpowiedzi zapisu, zapis i wczytanie historii. Zrzuty oglądam przed każdą nową wersją.
4. **Ramka Claude:** podgląd z włączonymi możliwościami i próbną bazą, żeby sprawdzić reguły zapisu, zanim trafią na Twoją stronę.
5. **Prawdziwa strona:** wpis próbny, odczyt po mojej stronie, usunięcie próby. Potem Twoje sprawdzenie na iPhonie, bo Safari nie mam.

## Poza zakresem

Praca bez internetu, powiadomienia wysyłane przez samą stronę, wyszukiwarka po całym PDF, inne wersje XJ, kasowanie błędów, udostępnianie strony innym.

## Źródła zewnętrzne

- Wymiary: [CarExpert](https://www.carexpert.com.au/jeep/cherokee/1999/base/exterior-and-dimensions), [Edmunds](https://www.edmunds.com/jeep/cherokee/1999/features-specs/?style=6185)
- Typowe słabe punkty i rdza XJ: [DrivingLine](https://drivingline.com/articles/jeep-cherokee-xj-buyers-guide), [1A Auto](https://blog.1aauto.com/?p=19627), [motoryk](https://motoryk.com/bikes/jeep/cherokee-classic-xj-4-0l-4wd/problems)
- Odczyt z auta: [OBDLink SX](https://www.obdlink.com/products/obdlink-sx/), [problemy tanich ELM327 z XJ](https://www.cherokeeforum.com/f2/elm-327-a-110638/), [wymagania programu Claude](https://support.claude.com/en/articles/10065433), [Bluetooth w przeglądarkach](https://caniuse.com/web-bluetooth)
