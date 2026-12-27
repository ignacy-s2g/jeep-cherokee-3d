# Notatki z instrukcji serwisowej Jeep Cherokee XJ 1999

Własny skrót z pełnej lektury angielskiej instrukcji (1948 stron PDF). Numery stron to strony pliku PDF, nie numery drukowane w nagłówkach. Pliku PDF nie ma w repozytorium.

Dotyczą auta: 4.0L benzyna, automat AW4, reduktor NV231 (4x4 dołączane), kierownica po lewej, wersja eksportowa (europejska).

**Jak czytać:**

- „Wniosek nasz” albo „rada nasza” oznacza, że tego zdania nie ma w instrukcji.
- Etap 2, 3 i 4 to etapy z [planu](plan.md).
- Przed użyciem liczby w aplikacji trzeba ją sprawdzić na podanej stronie skryptem `tools/verify_specs.py`.

**Zakres lektury:** przeczytany tekst wszystkich stron (zdania powtórzone słowo w słowo raz, 46 stron jest pustych), 237 stron obejrzanych jako obraz. Nieobejrzane zostały rysunki, których podpisy są przeczytane, głównie rozbiórka i inne wersje auta.

## Których stron nie używać

| Strony | Co tam jest |
|---|---|
| 442 | żarówki w wersji amerykańskiej (właściwa tabela: s. 445) |
| 536–537 | przykładowy schemat ze zmyślonymi numerami bezpieczników |
| 558–559, 998–1005, 1026–1029 | diesel: bezpieczniki i rysunki wiązek |
| 968–971, 979–980, 1045–1085 | silnik 2.5L |
| 973, 975, 977, 984, 986, 988 | kierownica po prawej |
| 1127–1178, 1185–1194, 1257–1294 | diesel: silnik, wydech, paliwo |
| 1337–1408 | skrzynie ręczne AX5 i AX15 |
| 1409–1498 | automat 30RH (tylko z silnikiem 2.5L, s. 1410) |
| 1642–1672 | reduktor NV242 (stały napęd 4x4) |
| 1673–1684, 1941–1948 | diesel: skrzynia, reduktor, emisja |
| 1813, 1816 | nadwozie 2-drzwiowe |

## VIN, śruby, rozruch awaryjny, zawieszenie, napęd (s. 1–160)

- s. 3, 13: VIN rozstrzyga wersję: poz. 8 `S` = 4.0L; wersja eksportowa (s. 13) poz. 5 `J` = 4x4, poz. 6 `B` = automat 4-biegowy, poz. 7 `8` = 4 drzwi, poz. 10 `X` = 1999. → start z autem: wpisz VIN zamiast odpowiadać na pytania. VIN też na ramie i podszybiu.
- s. 4–5: tabliczka nadwozia w komorze silnika po stronie kierowcy: kod lakieru (linia 2, poz. 5–8, potrzebny do zaprawek rdzy), skrzynia `DGS` = AW4, silnik `ERH` = 4.0L, rynek `B` = międzynarodowy. s. 14: tabliczka producenta na wzmocnieniu czołowym, naklejka E-mark na tylnej krawędzi drzwi kierowcy.
- s. 7–8, 11 (obrazy): jak odczytać klasę śruby z łba i jaki moment dać, gdy instrukcja go nie podaje (tabela s. 11, od M6 do M16) → karta „Śruba bez podanego momentu”. s. 9: zła śruba = uszkodzenie albo uraz; zerwany gwint naprawia się wkładką Helicoil. Tabele są metryczne i calowe, więc w aucie mogą być oba rodzaje śrub → do listy narzędzi oba komplety kluczy (wniosek nasz).
- s. 23–24: rozruch z kabli: czarny zacisk do masy silnika, nie do akumulatora; nie kręcić dłużej niż 15 s, potem 15 min przerwy; min. 12,4 V; nie przy zamarzniętym akumulatorze; max 16 V.
- s. 24–25: holowanie 4x4: laweta albo wszystkie koła nad ziemią. s. 25–26: podnośnik NIGDY pod: pochwą mostu, progiem, drążkami, wałem, miską silnika/skrzyni, zbiornikiem, wahaczem; tylko punkty podłużnic, potem kobyłki.
- s. 27: strony diesla podają inne pojemności (NV231 1,3 l; most przedni 1,2; tylne 1,6/2,3) niż s. 17 → zawsze „do dolnej krawędzi otworu”, litry tylko do zakupu.
- s. 31, 38, 44: gumowych tulei nie smarować; śruby z tulejami dokręcać na kołach. s. 33, 45: tabele objawów zawieszenia/resorów. s. 36: geometria (wyprzedzenie +7,0°, pochylenie −0,25° nieregulowane, zbieżność +0,25°). s. 43, 47: momenty zawieszenia.
- s. 41 kontra 43: stabilizator „75 N·m (40 ft. lbs.)” kontra „54 N·m (40 ft. lbs.)” → 40 ft-lb = 54 N·m, s. 41 ma błąd druku. Podobnie s. 101/137 „22 N·m (30 ft. lbs.)”. → walidator ma też sprawdzać zgodność N·m z ft-lb.
- s. 49–50: POZA HARMONOGRAMEM: smarowniczka na wielowypuście przedniego wału (smar NLGI 2 EP); krzyżaki wałów obejrzeć przy każdym serwisie; **przed konserwacją podwozia zasłonić wały i krzyżaki** (niewyważenie). s. 56: nowe obejmy i śruby krzyżaka, 19 N·m.
- s. 64, 96, 132: most zanurzony w wodzie → olej wymienić od razu (zadanie po zdarzeniu „brodzenie”).
- s. 65, 98: objawy: stuk przy wrzucaniu biegu (krzyżaki, poduszki, obroty), stuk przy małej prędkości, wycie mostu, wibracje z tyłu.
- s. 68, 101, 137: wymiana oleju w moście: nie myć wodą/parą/benzyną; silikon, pokrywa w 5 min, 41 N·m na krzyż, do dolnej krawędzi, korek 34 N·m; przepełnienie = pienienie (s. 83, 101).
- s. 95, 98, 101, 131: tylny most: metka na śrubie pokrywy, 8¼ po kształcie pokrywy; Trac-Lok: dodatek 3,5 oz (194) / 4 oz (8¼), po wymianie 10–12 wolnych ósemek; **przy Trac-Lok nie kręcić kołem silnikiem, gdy jedno koło stoi na ziemi**.
- Tabele jako obrazek: s. 66–67 obejrzane (hałas kół, wałów, ubytek oleju, hałas mostu: najpierw za mało oleju); s. 99–100 to te same tabele dla tylnego mostu: przegrzany most = za mało oleju, zły olej; porysowane koła = kręcenie jednym kołem w miejscu; ubytek oleju = też za wysoki poziom.

## Hamulce (s. 161–197)

- s. 162 tylko DOT 3; pyłu nie zdmuchiwać (azbest), wilgotna szmatka.
- s. 166 niski poziom płynu = zużyte okładziny albo wyciek, ciemnienie jest normalne.
- s. 166–168 opisy objawów pedału.
- s. 168 czerwona lampka: test, ręczny albo wyciek; lampka + niski pedał = nie jedź.
- s. 169 test serwa i pompy bez narzędzi.
- s. 170/189 tarcza min. 22,7 mm, bicie 0,102 kontra 0,12 mm; bęben +1,52 mm.
- **s. 171 węże oglądać przy każdej wymianie oleju; stalowe przewody hamulcowe okresowo pod kątem korozji („will eventually rust through”) → do obchodu rdzy.**
- s. 172 kolejność odpowietrzania PT, LT, PP, LP.
- s. 188 nigdy płyn z otwartej butelki.
- s. 177–178 zacisk tylko 15 N·m; nie wieszać na wężu; przed ruszeniem napompować pedał.
- s. 186 szczęki nitowane 0,78 mm, klejone 1,6 mm.
- s. 187 bębny regulują się same.
- s. 190–193 ABS: autotest ok. 30 km/h normalny, odpowietrzanie wymaga DRB → warsztat.

## Chłodzenie (s. 217–282)

- s. 218/222 ciepłe nadmuchy = pompa działa;
- s. 219 chłodnica ATF w chłodnicy wody (przeciek miesza płyny);
- s. 220 nie jeździć bez termostatu;
- s. 221 tylko glikol etylenowy, max 68 %, bez dodatków;
- **s. 222–223 pułapki przy zakupie: pompa z literą „R”, wentylator „REVERSE”**; opaski sprężyste (okulary, właściwe szczypce).
- s. 224 pęknięcia w poprzek żeber paska normalne, wzdłuż = wymiana.
- s. 225–232 tabele objawów i „to normalne” (para z grilla, skok wskazania po zgaszeniu, szum wentylatora na zimno).
- s. 233–236 test wentylatora (ponad 5 obrotów ręką na zimno = wymiana); **korek dopiero po 15 min, szmatka**; dolewać tylko do zbiorniczka na zimno.
- s. 237 spust i napełnianie.
- s. 241–243 pompa 23 N·m, termostat 20 N·m. **Zły bieg paska = pompa kręci w tył = przegrzanie.**
- s. 254 (obraz) naciąg nowego 800–900 N, używanego 623–712 N (miernik); śruba 47 N·m (s. 250–251, 255).

## Akumulator (s. 283–299)

- po prawej z przodu (s. 285); **półka i uchwyty: usunąć korozję, zamalować goły metal (s. 297) → punkt obchodu rdzy**.
- s. 291 napięcie spoczynkowe: 11,7 = 0 %, 12,0 = 25 %, 12,2 = 50 %, 12,4 = 75 %, 12,6 = 100 %.
- s. 289 oczko: zielone dobre, czarne ładować, jasne = brak elektrolitu.
- **s. 294 postój ≥ 20 dni → wyjąć bezpiecznik IOD**; pobór 5–25 mA.
- s. 297–299 minus pierwszy przy odłączaniu, klemy 8,5 N·m, uchwyt 2,2 N·m, wazelina; grupa 34, 500 A.

## Rozruch, ładowanie (s. 301–323)

- rusza tylko w P/N (s. 302); tabela s. 304; min. 9,6 V przy kręceniu; alternator 124 A (s. 323); lampka Check Gauges pilnuje napięcia, temperatury, ciśnienia oleju.

## Zapłon (s. 327–343)

- wyprzedzenie nieregulowane; czujnik wału martwy = silnik nie zapali (s. 329); **wygląd świec s. 332–334 → etap 3**; nie zostawiać zdjętego przewodu (katalizator, s. 332); świeca RC12ECC, 0,89 mm (s. 342), 41 N·m (s. 343).

## Wskaźniki (s. 345–349)

- dwa zestawy: prosty (paliwo i prędkość, same lampki) albo pełny (temperatura, ciśnienie, woltomierz, obrotomierz)
- s. 346 → pytanie na starcie, które wskaźniki są.

## Deska, audio, klakson, tempomat, kierunkowskazy, wycieraczki, światła (s. 350–429)

- **s. 350–352 test zegarów bez narzędzi**: trzymać przycisk licznika dziennego, kluczyk na On, puścić; wskazówki przechodzą 0/20/55/80 mph, 2000/5000/6000 obr., 9/14/19 V, 40/100 °C, 0/4/8,3 kg/cm², paliwo E–1/2–F.
- s. 376, 380, 385 taśma masy silnik–nadwozie (lewy tylny róg głowicy → gródź): oglądać pod kątem korozji, < 1 Ω, 27 N·m.
- s. 388 klakson trąbi sam → wyjąć przekaźnik klaksonu ze skrzynki po prawej pod deską.
- s. 393 tempomat 35–85 mph.
- s. 361 przełącznik świateł: 5 min stygnięcia.
- s. 405–406 szybkie miganie (≥ 120/min) = spalona żarówka; przerywacza nie zastępować zwykłym przekaźnikiem; częste palenie żarówek = za wysokie ładowanie.
- s. 412, 418 pióra 45,7 cm (18") przód i 33 cm (13") tył, wymiana całych, myć z soli, nie podważać ramienia śrubokrętem.
- s. 425 oprawki żarówek: korozję czyścić szczotką, posmarować; nie dotykać szkła halogenu; nie dawać mocniejszych.
- s. 426 tabela „światła przygasają”.
- s. 429–430 ustawienie reflektorów na ścianie z 7,62 m.
- s. 373 wersja eksportowa ma regulację reflektorów i tylne światło przeciwmgielne.

## Żarówki, poduszki, zamki, bezpieczniki (s. 430–493)

- **s. 445 to tabela żarówek wersji EUROPEJSKIEJ (H4, T4W, P27/7W, W3W, W5W, H3, W16W);**
- **s. 442 to amerykańska (H6054, 3157) → pułapka, brać s. 445.**
- s. 430 tolerancja reflektorów: górna krawędź od +25 do −75 mm, lewa ±50 mm.
- s. 448 lampka poduszek ok. 7 s to test, świeci dłużej = warsztat; przy kierownicy i desce zawsze minus akumulatora i 2 min czekania.
- s. 463–466 ogrzewanie tylnej szyby wyłącza się po 10 min; test ścieżek woltomierzem (6 V w połowie = dobra).
- s. 475–476 PDC po prawej, tuż za akumulatorem, mapa bezpieczników w pokrywie; druga skrzynka za prawą osłoną progu od wewnątrz, szczypce i zapasowe bezpieczniki na odwrocie klapki.
- s. 483, 486 pilot: 2 × CR2016.
- s. 491–493 immobiliser w kluczu: migająca lampka = zły klucz; nowy klucz trzeba zaprogramować.

## Kluczyk, szyby, lusterka, sygnały, konsola, bezpieczniki (s. 494–599)

- s. 494 z dwoma działającymi kluczykami nowy da się zaprogramować samemu (do 8), z jednym tylko warsztat z DRB → przy immobiliserze drugi kluczyk to zadanie.
- s. 508 blokada szyb w drzwiach kierowcy = szyby pasażerów nie działają, to nie awaria.
- s. 513 podgrzewanie lusterek włącza się z tylną szybą.
- s. 519 kiedy dzwoni: pas, gorący płyn, światła lub kluczyk przy otwartych drzwiach, rezerwa < 1/8.
- s. 524–528 konsola: U.S./Metric, autotest, „CAL” = 3 kółka w ≥ 48 s, „SC/OC” = czujnik temperatury.
- s. 543 usterki „raz działa, raz nie” to zwykle złącza i korozja;
- s. 544 najpierw odłączyć niefabryczne dodatki; naprawa przewodu: lut i koszulka z klejem. **Karta „Bezpieczniki”: pod maską s. 554–555 (benzyna;**
- **s. 558–559 to diesel), w kabinie s. 590–592.** Bezpiecznik 17 (20 A) pod maską zasila gniazdo OBD (s. 555, 579) → sprawdzić, gdy kabel milczy; 16 (15 A) pamięć radia, zegary, lampki, sterownik skrzyni (s. 577); 21 wtrysk i zapłon (s. 581); 22 pompa paliwa (s. 583).

## Schematy sterowania, skrzyni, ABS i zegarów (s. 663–735)

- s. 672 gniazdo OBD: 16 zasilanie (bezpiecznik 17 pod maską), 4 i 5 masa, 7 ISO 9141K (silnik, skrzynia, ABS), 6 SCI;
- s. 673 piny 3 i 11 magistrala CCD (zegary, poduszki, konsola, immobiliser, skrzynia, silnik).
- s. 721–722 wskaźniki paliwa, temperatury i oleju dostają dane ze sterownika silnika magistralą → gdy padną wszystkie naraz, szukać zasilania/magistrali, nie czujników.
- s. 727–728 czerwona lampka hamulca: ręczny albo włącznik ciśnienia; lampka „Part Time” z włącznika na reduktorze.

## Tabela „Nie działa X → sprawdź bezpiecznik” (s. 653–863; K = kabina, M = pod maską; tylko benzyna, LHD, eksport)

- nie kręci K19 + M10 (s. 653); dźwignia nie wychodzi z P K25 + włącznik stopu (s. 695); tempomat M23 (s. 700); ABS M12, M13, K25, K9 (s. 704–706); zegary M16 + K9 (s. 720); klakson K21, zapalniczka K2, gniazdko K1 (s. 738); dmuchawa M6 + K25 (s. 744); poduszki K26, K27 (s. 750); lampki w kabinie M16 (s. 758); radio M16 + K17 (s. 764–771); szyba tylna M11 + K12, lusterka grzane K14 (s. 776); konsola K9 + M16 (s. 780); **mijania lewe K4, prawe K5; drogowe lewe K3, prawe K16 (s. 791, 804)**; przeciwmgielne przód przekaźnik M + K7 (s. 801); postojowe lewe K7, prawe K23, stop M23 (s. 806); cofania K10 + czujnik zakresu skrzyni (s. 809); przeciwmgielne tył K18, tylko przy światłach mijania lub przednich przeciwmgielnych (s. 812); kierunkowskazy K12 + M20 (s. 819); wycieraczki przód automat K30, tył K22 (s. 826, 828); szyby automat K28 (s. 838); zamki K15 (s. 844); lusterka K18 (s. 851). Automaty 28–30 wracają same po ostygnięciu.

## Silnik, zasady ogólne (s. 1031–1039)

- **s. 1034 po zalaniu silnika wodą nie kręcić rozrusznikiem** (wykręcić świece, obrócić ręcznie kluczem) → karta awaryjna i zadanie po brodzeniu.
- s. 1034 zużyty olej szkodzi skórze, oddać do utylizacji.
- s. 1035 poziom oleju: silnik rozgrzany ok. 5 min, wyłączony ok. 10 min, bagnet dwa razy, dolewać dopiero poniżej ADD, co ok. 800 km; przelanie = pienienie i spadek ciśnienia.
- **s. 1036 pułapka przy zakupie: filtr oleju z gwintem calowym 3/4 × 16; metryczny = wyciek i uszkodzenie silnika.**
- s. 1038 nieszczelny dolot: strużka wody w podejrzane miejsce zmienia obroty.
- s. 1038–1039 uszczelka głowicy: pęcherzyki w płynie, pienienie, przegrzewanie, ubytek płynu.
- **s. 1041–1044 tabele objawów silnika → etap 3**: nie kręci (akumulator, skorodowane klemy, rozrusznik, zatarty osprzęt paska), kręci i nie zapala (iskra, paliwo, sprężanie), brak mocy, gaśnie/faluje na biegu jałowym (nagar na przepustnicy, silniczek krokowy, świece, dolot), szarpie przy przyspieszaniu, stukają zawory (**najpierw poziom oleju: za dużo i za mało**), niskie ciśnienie oleju (najpierw poziom, potem czujnik i filtr), wycieki, zużycie oleju (najpierw odma, czyli rurka z dyszą, bo zaworu PCV ten silnik nie ma, s. 1936).
- s. 1045–1085 to silnik 2.5L: nie używać.

## Silnik 4.0L (s. 1086–1126)

- s. 1086 kolejność zapłonu 1-5-3-6-2-4, cylinder 1 z przodu;
- **s. 1086–1087 kod daty na bloku po prawej, między cylindrami 2 i 3: `MX` = 4.0L → sprawdzenie, czy silnik nie był podmieniany.**
- s. 1089 ciśnienie oleju min. 90 kPa przy 600 obr.
- s. 1103–1104 uszczelka pokrywy zaworów jest gumowa i wielorazowa, śruby tylko 10 N·m.
- s. 1102–1103 kolektory mają jedną wspólną uszczelkę, 31–33 N·m.
- s. 1113–1116 miska olejowa i tylny uszczelniacz wału: podnoszenie silnika → warsztat.

## Wydech, rama, paliwo (s. 1179–1209)

- **s. 1179 osłon cieplnych wydechu nie pokrywać środkiem antykorozyjnym ani masą podwoziową (przegrzana podłoga, dym), dozwolona lekka mgiełka przy krawędzi → do zadań rdzy, razem z zasłanianiem wałów (s. 49).**
- s. 1179–1180 skorodowany wydech wymieniać, nie łatać; tabela „głośny wydech”; nie wieszać rury na przewodzie sondy.
- s. 1180–1183 rozłączanie rur grzaniem palnikiem → warsztat.
- **s. 1204 zaczepy holownicze wersji eksportowej: tylko do ratowania auta w terenie, nie do holowania po drodze; w przednim użyć przedniego otworu, skośny jest tylko do transportu; odsunąć ludzi od liny.**
- s. 1196–1202 momenty haków, zderzaków i osłon podwozia.
- **s. 1205–1206 benzyna: liczba oktanowa 87 (skala amerykańska), dopuszczone domieszki z 10 % etanolu, zakazany metanol i dodatki podnoszące liczbę oktanową;** migająca lampka silnika = natychmiast do serwisu.
- **s. 1207–1208 filtr paliwa siedzi w module pompy w zbiorniku i nie ma terminu wymiany; filtra pod autem nie ma → pułapka przy zakupie.**
- s. 1209 zbiornik jest z tworzywa (nie rdzewieje, jego osłona tak).
- s. 1211 długie kręcenie przy ciepłym silniku po krótkim postoju = ucieka ciśnienie paliwa (wtryskiwacz albo zawór pompy) → etap 3.
- s. 1223 zbiornik wisi na dwóch stalowych taśmach, osłona cieplna przy rurze musi wrócić na miejsce → punkt obchodu rdzy.
- s. 1226 zbiornik 76 l.
- **s. 1229 test bez narzędzi: po włączeniu zapłonu pompa paliwa pracuje ok. 3 s (słychać przy wlewie); brak sygnału czujnika wału przez 3 s kręcenia odcina wtrysk.**
- s. 1239 obrotów jałowych nie ustawiać śrubą przepustnicy (steruje komputer).
- **s. 1240–1242 lista oględzin przed szukaniem usterki wtrysku → pierwszy krok w etapie 3 dla „gaśnie, faluje, nie zapala”**: klemy, przekaźniki pod maską (korozja), przewód cewki i kopułka, punkty masy, węże podciśnienia i odma, filtr powietrza, gumowe kolanko czujnika MAP, wtyczki przepustnicy, sond i pompy paliwa przy zbiorniku, przewody paliwa, wydech.
- s. 1246 opór czujnika temperatury (20 °C: 11,4–13,6 kΩ; 90 °C: 860–970 Ω).
- s. 1252 nowy sterownik silnika wymaga wpisania VIN i przebiegu testerem DRB.
- **s. 1253 filtr powietrza: opaska rury, trzy klipsy, wyczyścić wnętrze obudowy, nowy wkład, sprawdzić osadzenie pokrywy → najlepsze pierwsze zadanie dla początkującej osoby.**
- s. 1253 nowa sonda ma już pastę na gwincie, nie dokładać.
- s. 1254–1255 momenty: czujnik temperatury płynu 11, powietrza 28, prędkości 2,2 N·m.
- **s. 1259, 1270 filtr paliwa z odstojnikiem wody pod maską ma tylko diesel → pułapka przy zakupie.**

## Układ kierowniczy (s. 1295–1336)

- s. 1296 syczenie wspomagania przy parkowaniu i na końcu skrętu jest normalne.
- **s. 1296–1298 tabele objawów kierownicy → etap 3**: hałas, ciężko chodzi, nie wraca, luz, ściąga; zawsze najpierw ciśnienie w oponach, poziom płynu, pasek, smarowanie.
- **s. 1300 płyn wspomagania to NIE olej ATF, nie przelewać → pułapka przy zakupie**; nie trzymać kierownicy na oporze dłużej niż 2–3 s.
- s. 1300–1301 poziom: silnik zgaszony, wytrzeć korek, bagnet na COLD; spieniony płyn = odczekać kilka minut.
- s. 1295 w 4.0L zbiorniczek jest na pompie.
- s. 1307 przekładnia do podłużnicy 95 N·m, ramię 251 N·m → miejsce mocowania przekładni do punktów obchodu (wniosek nasz).
- **s. 1317 osłonki gumowe końcówek drążków oglądać przy każdej wymianie oleju** (pęknięta, sucha lub zardzewiały sworzeń = nowa końcówka); **po wymianie czegokolwiek w kierownicy ustawić zbieżność**.
- s. 1318 końcówki zdejmuje się ściągaczem → warsztat.
- s. 1325–1335 to diesel i druga wersja kolumny: nic nowego.

## Skrzynia AW4 (s. 1499–1615)

- s. 1500 tabliczka na obudowie; płyn Dexron IIE/Mercon, zwykły Dexron II tylko awaryjnie.
- s. 1501 czwarty bieg tylko w D.
- s. 1502 błędy skrzyni czyta tylko tester DRB.
- **s. 1512 dwie chłodnice płynu: w chłodnicy wody i dodatkowa przed nią po stronie kierowcy → punkt oględzin.**
- **s. 1514 próba bez narzędzi „elektryka czy mechanika”**: wyjąć bezpiecznik sterownika skrzyni; wtedy 1-2 = tylko jedynka, 3 = trójka, D = czwórka; jeśli tak jest, winna elektryka.
- **s. 1516 próba stoperem**: z N do D bieg wchodzi najwyżej w 1,2 s, do R w 1,5 s; próba pełnego gazu na hamulcu („stall”) → warsztat.
- **s. 1517–1518 tabela usterek → etap 3**: spalony płyn = najpierw niski poziom, potem chłodnica (olej w płynie chłodniczym = nowa chłodnica); długi postój w korku w upale: co jakiś czas N i 1000 obr.; nie zasłaniać chłodnicy; olej z rurki bagnetu = przelane.
- **s. 1521 poziom: po ok. 25 km jazdy, silnik pracuje, przejść wszystkie biegi, wrócić na P, do kreski FULL, nie przelewać; kolor od ciemnoczerwonego do różowego dobry, brązowy lub czarny i zapach spalenizny = wymiana i kontrola.** Po wymianie wlać ok. 1,9 l (2 qt), resztę dolać na gorąco.
- s. 1529–1532 miska na masie uszczelniającej, nie na uszczelce: 7 N·m, korek 20 N·m z nową uszczelką; sitko myje się w rozpuszczalniku, wymienia tylko jego uszczelkę → „filtr” ze sklepu nie jest konieczny.
- s. 1532 sterownik skrzyni pod deską po stronie kierowcy.
- s. 1527–1528 rozrusznik musi działać tylko w P i N.
- s. 1605–1613: dane AW4, normalna temperatura płynu 50–80 °C, momenty s. 1613 (miska 6–8, korek 19–21, wspornik rurki wlewu 50–64 N·m).

## Reduktor NV231 (s. 1616–1641)

- **s. 1616 4x4 i 4 Lo tylko poza twardą drogą; wyjątek: mokro, ślisko, lód, śnieg.**
- s. 1617 Dexron II albo ATF Plus 3, do dolnej krawędzi otworu, auto w poziomie, oba korki w tylnej obudowie, 20–34 N·m (s. 1639).
- **s. 1617 tabela objawów → etap 3**: ciężko przełącza (za szybko, albo jazda w 4x4 po suchym: zatrzymać się, N, dopiero potem zakres), hałas (najpierw płyn), wyskakuje z 4 Lo (dźwignia, drążek), wyciek (przelane, zatkane odpowietrzenie, uszczelniacze), dziwne zużycie opon (4x4 po suchym).
- s. 1639 regulacja drążka w położeniu 4 Lo.

## Opony i koła (s. 1685–1694)

- **s. 1686 instrukcja nie podaje ciśnienia w oponach, odsyła do tabliczki na aucie → pole na starcie „przepisz z naklejki”.**
- s. 1686–1687 mierzyć na zimno (3 h postoju), co miesiąc, zapas co najmniej 2 razy w roku.
- s. 1686 zawsze cztery jednakowe opony; większe niż fabryczne mogą uszkodzić napęd.
- s. 1687 znacznik zużycia 1,6 mm.
- **s. 1687–1688 co mówi bieżnik → etap 3**: starte boki = za mało powietrza, środek = za dużo, jedna strona = pochylenie, piórkowanie = zbieżność.
- s. 1689 łatać tylko w bieżniku; rdzę z krawędzi felgi usunąć i zamalować.
- s. 1691 felg nie prostować i nie spawać, używanych nie kupować.
- **s. 1692–1694 przed założeniem koła oczyścić piastę z rdzy, nie smarować śrub, dokręcać na krzyż w kilku krokach do 115–150 N·m.**

## Lakier i szyby (s. 1695–1703)

- **s. 1696 zaprawka krok po kroku: zdrapać luźny lakier i rdzę, odtłuścić, wypełnić podkładem, kolor, bezbarwny; każda warstwa ma wyschnąć na twardo, robić od razu po odprysku → porada dla najlżejszego stopnia rdzy.**
- s. 1696 kod lakieru także na naklejce w drzwiach kierowcy;
- **s. 1697 tabela kolorów z rocznika 1999 z kodami producentów farb → wybór koloru na starcie, model 3D w kolorze auta.**
- s. 1695 spawanie blach przy tapicerce grozi pożarem → warsztat.
- s. 1698 szyba czołowa trzyma dach; po wymianie auto stoi 24 h.

## Nadwozie, woda i smarowanie (s. 1704–1717)

- **s. 1712–1713 woda w kabinie: zatkane odpływy, brakujące zaślepki, nieszczelne zgrzewy → do obchodu rdzy „mokra podłoga?” (wniosek nasz: woda pod dywanem = rdza podłogi).** Próby bez narzędzi: wąż ogrodowy z pomocą drugiej osoby (bez lamp na prąd), ślad wody prowadzi do najwyższego punktu; w bagażniku światło z zewnątrz; dmuchawa na max przy zamkniętych drzwiach i piana z płynu na zewnątrz = bąbelki w miejscu przecieku.
- **s. 1713 smarowanie nadwozia „chroni przed rdzą”: zamek maski okresowo, wkładki zamków 2 razy w roku (jesień i wiosna), uszczelki silikonem ze szmatki → nowe łatwe zadanie domowe.**
- s. 1713 świst wiatru: taśma maskująca na kolejne szczeliny.
- s. 1705–1706 fotele: śruby podłogi 27 i 40 N·m (dostęp do podłogi).
- **s. 1721–1722 przednie błotniki są przykręcone, nie przyspawane → przy dziurze w błotniku porada „wymiana elementu”, a nie „spawanie”.**
- s. 1720–1721 pod nakładką błotnika i za nadkolem (kołki rozporowe, przy montażu nowe) widać rdzę, której nie widać z zewnątrz → punkty obchodu.
- s. 1718 kratkę podszybia przykręca się na nową masę uszczelniającą (droga wody do kabiny).
- s. 1723–1724 folia w drzwiach na masie butylowej: rozdarta = woda w kabinie.
- **s. 1742–1743 pasy obejrzeć: przecięty, wystrzępiony albo niezwijający się = wymiana → do rocznego przeglądu domowego.**
- s. 1744–1745 cały dywan schodzi dopiero po wyjęciu progów, foteli i konsoli; za wykładziną bagażnika jest wygłuszenie nadkoli → do obejrzenia podłogi wystarczy zdjąć listwę progową i podnieść brzeg (wniosek nasz).
- s. 1737 śruby bagażnika dachowego uszczelnia się masą.
- s. 1748 siłownika klapy nie odpinać przy zamkniętej klapie (gaz pod ciśnieniem).
- s. 1751 regulacja drzwi podkładkami, zawiasy drzwi 3 N·m.
- **s. 1752 tabela smarowania nadwozia: zamki drzwi i maski smar wodoodporny NLGI GC-LB 2 EP, zawiasy maski i siłowniki klapy olej silnikowy, zamek klapy i szyby biały smar w sprayu, wkładki zamków dwa razy w roku, mechanizm ręcznego.**
- **s. 1822 wlot powietrza przy szybie czołowej trzymać bez liści, śniegu i lodu (liście = pleśń i zapach w kabinie) → łatwe zadanie na jesień, razem z odpływami podszybia.**
- s. 1823 układ klimatyzacji otwiera tylko warsztat.

## Ogrzewanie i klimatyzacja (s. 1821–1914)

- s. 1824 przewody elastyczne klimatyzacji obejrzeć raz w roku, co najmniej 80 mm od kolektora wydechowego; siatki na owady przed chłodnicą nie zakładać.
- **s. 1826 na najwyższym biegu dmuchawa omija opornik → „dmucha tylko na najwyższym” = opornik pod schowkiem (wniosek nasz) → etap 3.**
- s. 1826, 1828 „to normalne”: sprężarka włącza się do 30 s po naciśnięciu, a poniżej ok. −1 °C nie włącza się wcale.
- s. 1828–1829 tylko R-134a i olej PAG SP-20.
- s. 1830–1831 kierunek nawiewu przestawia podciśnienie z silnika (zbiorniczek za prawą końcówką przedniego zderzaka) → „pod górę nawiew sam zmienia kierunek” = nieszczelne podciśnienie (wniosek nasz).
- **s. 1831–1832 próba klimatyzacji termometrem**: obieg zamknięty, najzimniej, najwyższy bieg, 1000 obr., po 5 min w środkowej kratce ma być −3 do 3 °C przy 21 °C na dworze, 1–7 przy 27, 3–9 przy 32, 6–13 przy 38.
- s. 1832 sprężarka klika 10 razy na minutę lub częściej = mało czynnika.
- s. 1833 za ciepło: zatkany skraplacz, wentylator, ślizgający się pasek.
- s. 1834 dmuchawa: nie działa wcale = bezpiecznik, przekaźnik, opornik, włącznik; nie na wszystkich biegach = opornik albo włącznik.
- **s. 1838 „słabo grzeje” → etap 3**: na rozgrzanym silniku oba węże nagrzewnicy mają być gorące, powrotny tylko trochę chłodniejszy; dużo chłodniejszy = zatkana nagrzewnica albo wąż; oba letnie = najpierw układ chłodzenia; sprawdzić też zatkany wlot przy szybie. Na nogi ma lecieć co najmniej 62–64 °C przy 15–21 °C na dworze.
- s. 1839 tłusty ślad na przewodach klimatyzacji = miejsce wycieku.
- **s. 1843 ilość czynnika 0,567 kg (do karty dla warsztatu).**
- s. 1845 wymiana dmuchawy w aucie z klimatyzacją wymaga odzyskania czynnika → warsztat;
- s. 1846 opornik (2 śruby, pod osłoną na nogi pasażera, s. 1861) i przekaźnik za schowkiem można wymienić bez tego.
- **s. 1854–1856 nagrzewnica i parownik siedzą w obudowie pod deską: trzeba wyjąć deskę, odzyskać czynnik i spuścić płyn → tylko warsztat, droga robota.**
- s. 1855–1856 skropliny klimatyzacji spływają rurką przez gródź: **latem mokro pod nogami pasażera = zatkana rurka (woda czysta) albo nagrzewnica (słodki zapach, ubywa płynu) → „mokra podłoga?” w etapie 2 (wniosek nasz).**
- s. 1851 po wyjęciu chłodnicy uszczelki powietrza muszą wrócić na miejsce.
- s. 1867–1914 to drugi raz ten sam rozdział, w wersji eksportowej (ta dotyczy tego auta): te same liczby, ale temperaturą steruje linka zamiast silniczka (s. 1904) → „pokrętło nie zmienia temperatury” = najpierw linka.

## Kontrolka Check Engine i kody (s. 1915–1948)

- s. 1915–1916 zapala się na chwilę po włączeniu zapłonu (test), świeci stale przy usterce emisji lub pracy awaryjnej, przy wypadaniu zapłonów miga albo świeci; gaśnie sama po 3 kolejnych jazdach bez usterki, kod znika po 40 cyklach rozgrzania; zdjęcie przewodu świecy w czasie próby samo zapisuje kod.
- s. 1915 kod wskazuje obwód, a nie zepsutą część.
- **s. 1917–1926 lista kodów jest wspólna dla wielu aut koncernu (diesel, V6, flex fuel): do aplikacji trafią tylko kody możliwe w 4.0L, bez sond 2/x, APPS i pompy wtryskowej.**
- **s. 1922 kod P0700 = sterownik skrzyni AW4 zgłosił usterkę: tani czytnik pokaże, że usterka jest, ale szczegóły odczyta tylko tester DRB → poprawić w etapie 4 zdanie „nie odczyta skrzyni”.** Kody z opisem prostej przyczyny: P1281 silnik za długo zimny = termostat (s. 1924); P1294 i P1299 nieszczelność dolotu albo silniczek krokowy (s. 1925); P0320, P0340, P1391 czujniki wału i wałka (s. 1920, 1925); P0301–P0306 cylinder, który nie pali (s. 1920); P0442, P0455, P0456 nieszczelny układ par paliwa (s. 1921, zacząć od korka wlewu: wniosek nasz); P0522 za niskie ciśnienie oleju (s. 1922: najpierw bagnet).
- s. 1927 P1684 = akumulator był odłączony w ostatnich 50 rozruchach (nie usterka), P1685 = zły kluczyk.
- s. 1931–1932 kontrolka gaśnie po 3 dobrych jazdach; sterownik NIE wykrywa: ciśnienia paliwa, zużytych świec i przewodów, sprężania, nieszczelnego wydechu, brudnego filtra powietrza, zużycia oleju, słabej masy.
- **s. 1936 silnik 4.0L nie ma zaworu PCV, tylko rurkę z dyszą z tyłu pokrywy zaworów i wąż od filtra powietrza z przodu → pułapka przy zakupie; zatkana dysza = olej w filtrze powietrza (wniosek nasz), czyścić, nie wymieniać.**
- s. 1934 pochłaniacz par paliwa pod autem po lewej, przed tylnym mostem, bezobsługowy.
- s. 1941–1948 to diesel: nie używać.

## Mapa rdzy z rysunków uszczelnień (s. 1796–1807)

Założenie „gdzie fabryka dała masę uszczelniającą, tam po latach wchodzi woda” to wniosek nasz.

1. podszybie i jego narożniki (s. 1797);
2. grodź–podłoga przy stopach, z narożnikami (s. 1798);
3. podłoga–próg na całej długości (s. 1799);
4. przednia–tylna podłoga pod kanapą (s. 1799);
5. tylne nadkole wewnętrzne–podłoga bagażnika (s. 1800);
6. krawędź nadkola tylnego i róg przy progu (s. 1801; tytuł strony mówi „front”, rysunek pokazuje tył);
7. próg przy przednim słupku (s. 1802);
8. próg przy środkowym słupku i dół tylnych drzwi przy nadkolu (s. 1803, 4 drzwi);
9. rynienki dachu (s. 1804–1805);
10. wnęka wlewu paliwa (s. 1806);
11. ramka klapy i blacha pod tylnymi lampami (s. 1807).

s. 1796: masę wciskać w styk blach, nie kłaść obok.

## Rysunki kształtu do modelu 3D

- s. 1753–1755 podszybie i gródź z obu stron;
- s. 1756–1759 słupek przedni, na **s. 1759 styk słupka z progiem, schowany pod przednim błotnikiem (punkt obchodu przy zdjętym nadkolu, wniosek nasz)**;
- s. 1760 słupek środkowy;
- s. 1761 tylny róg nadwozia od środka;
- s. 1762 wlew paliwa w lewym tylnym boku;
- s. 1763 podłoga bagażnika;
- s. 1766–1767 dach z przetłoczeniami;
- **s. 1768–1771 podłużnice przednie z otworami i wspornikami**;
- s. 1773–1774 pas przedni i nadkole wewnętrzne z półką akumulatora;
- **s. 1775 sylwetka przedniego błotnika**;
- **s. 1777 rzut boczny tyłu na wprost (krawędź nadkola, linie przetłoczeń, okno)**;
- s. 1776, 1779–1784 słupki, progi, listwa dachu;
- **s. 1785–1787 całe podłużnice z poprzeczkami i uchwytami resorów, s. 1788–1789 rzut podłogi (przód i tył)**;
- s. 1790 poprzeczka pod przednimi fotelami;
- **s. 1791–1792 próg jako osobna zamknięta skrzynka, zgrzana z podłogą na dolnej krawędzi (woda stoi w środku: punkt obchodu, wniosek nasz)**;
- s. 1793–1795 tunel, mocowania foteli, tył podłogi z nadkolem → podwozie da się zbudować z rysunków producenta, a nie ze zdjęć.

## Wymiary producenta do modelu 3D

- **s. 1811 całe auto w wersji 4-drzwiowej w dwóch widokach perspektywicznych** + szczeliny 5,6–8,1 mm;
- s. 1812 szyba czołowa: przekątne 1455;
- s. 1814 otwór drzwi przednich (4 drzwi): 970, 1300, 905 (opisy E i F są w tekście zamienione względem rysunku, brać rysunek);
- s. 1815 otwór drzwi tylnych: wysokość 958, przekątne 980 i 1117, szerokość 705;
- s. 1817 okno boczne tylne: wysokość 388, przekątne 703 i 857;
- s. 1818 komora silnika z góry: szerokość 1360 z przodu, 1485,5 z tyłu, przekątne 1613,6;
- s. 1819 otwór klapy: wysokość 860,5, przekątne 1442, szerokość 1255,5; do tego wymiary ramy ze s. 1201.
- s. 1813 i 1816 to wersja 2-drzwiowa: nie używać.
- s. 1808–1810 klej konstrukcyjny: wnęka wlewu, łuk tylnego nadkola, belki dachu.

## Gdzie co leży, 4.0L z kierownicą po lewej

- s. 967 przedni pas od tyłu i gniazda żarówek (reflektor, dwie żarówki postoju i kierunkowskazu);
- **s. 974 komora lewa**: serwo i pompa hamulcowa przy grodzi, sterownik silnika na lewym nadkolu, masa G106 obok niego, klakson za lewym rogiem zderzaka, wtyczka wentylatora przy korku chłodnicy, sterownik ABS;
- **s. 976 komora prawa**: skrzynka bezpieczników na prawym nadkolu, silnik dmuchawy w grodzi, zawór par paliwa w prawym tylnym rogu, lampka pod maską, drugi klakson i czujnik temperatury zewnętrznej z przodu;
- s. 972 zbiornik spryskiwaczy z dwiema pompkami, silnik wycieraczek na podszybiu, osuszacz klimatyzacji;
- s. 978 pod deską: sterownik skrzyni obok pedałów, włącznik stopu na pedale, skrzynka bezpieczników przy prawych nogach pasażera.
- **s. 981 silnik 4.0L z obu stron**: po lewej (kierowca) kolektor dolotowy, przepustnica, wtryskiwacze 1–6, czujnik temperatury na obudowie termostatu; po prawej (pasażer) aparat zapłonowy, filtr oleju z czujnikiem ciśnienia, rozrusznik, alternator, cewka. **UWAGA, osprzęt paska brać ze s. 251, nie ze s. 981:** w tej wersji (4.0L, klimatyzacja, kierownica po lewej, rys. 44) patrząc od przodu auta: sprężarka klimatyzacji u góry po stronie pasażera, pod nią alternator najniżej, wentylator na osobnym kole obok pompy wody (środek), pompa wspomagania u góry po stronie kierowcy, pod nią rolka napinająca; rys. 981 pokazuje sprężarkę nisko po lewej, czyli układ z kierownicą po prawej (s. 252, rys. 45).
- s. 250: gdy naklejka pod maską pokazuje inny bieg paska, wygrywa naklejka → zdjęcie naklejki w przeglądzie zerowym.
- s. 252 śruba napinania przy pompie wspomagania;
- s. 249 chłodnica z wentylatorem elektrycznym (4 śruby).
- **s. 982** akumulator z masą G100, półka z czujnikiem temperatury pod akumulatorem (przy malowaniu półki nie zalać czujnika: wniosek nasz), silniczek krokowy na przepustnicy, czujnik wału przy skrzyni od lewej, masy G101 i G103 przy cewce.
- s. 983 deska od tyłu: gniazdo OBD i przerywacz po stronie kierowcy;
- s. 985 przełączniki;
- s. 987 konsola, masa G200 na podłodze, sterownik poduszek na tunelu;
- s. 990 kolumna kierownicy z blokadą dźwigni P.
- **s. 991 wiązka przewodów biegnie w kabinie po podłodze wzdłuż lewego progu → przed spawaniem progu lub podłogi trzeba ją odsunąć (do „co powiedzieć w warsztacie”, wniosek nasz).**
- s. 993 wtyczki tylnych lamp i masa G302 za lewą lampą, wiązka po wierzchu nadkola;
- s. 994 drzwi od środka;
- s. 995 skrzynka bezpieczników w kabinie;
- s. 996 klapa od środka (silnik wycieraczki, zamek, ogrzewanie szyby);
- s. 997 kształt skrzyni i reduktora z czujnikiem prędkości.
- s. 998–1005 diesel: nie używać.
- s. 968–971, 979–980 (2.5L), 973, 975, 977, 984, 986, 988 (kierownica po prawej): nie używać.

## Komora silnika ze zdjęć (nie z instrukcji)

Instrukcja pokazuje części na rozstrzelonych rysunkach i opisuje wersję amerykańską, więc położenie w modelu bierze się ze zdjęć. Same zdjęcia nie trafiają do repozytorium ani na stronę: należą do autorów.

**Skąd:**

- [zdjęcia komory 4.0L rok po roku](https://comancheclub.com/topic/71986-engine-bay-reference-pics-through-the-years/): 1997, 1998, 1999 i 2001, kierownica po lewej;
- zdjęcie wersji europejskiej przysłane przez osobę, do której należy auto („wygląda w miarę podobnie”): stąd rezonator, blok ABS, siłownik tempomatu i rurki klimatyzacji.

**Jak:** miejsce, z którego zrobiono każde zdjęcie, jest policzone z punktów widocznych na kilku zdjęciach naraz, a skala z wymiarów komory (s. 1818). Punkty są w `tools/pomiary_komory.json`, a `tests/komora.test.js` pilnuje, żeby model nie odszedł od nich o więcej niż 4 cm. Dokładność samych pomiarów: rezonator 1–2 cm, reszta 2–4 cm, przy grodzi do 6 cm.

**Rezonator powietrza:**

- Duże czarne pudło nad silnikiem. Instrukcja nie wspomina o nim ani słowem.
- [Katalog części](https://www.factorychryslerparts.com/products/RESONATOR-Air-Cleaner-RESONATOR--Air-Induction--EUROPE-European/4485275/53030797.html) podaje go jako część na Europę do silnika 4.0, numer 53030797.
- Filtra w nim nie ma. Wkład jest w skrzynce przy błotniku kierowcy (s. 1253), obie części łączy karbowana rura.
- Służy do wyciszenia zasysania. Gumowy kołnierz pod spodem, na przepustnicy, potrafi się rozerwać i [może wtedy wpuszczać powietrze obok filtra](https://www.cherokeeforum.com/f2/air-intake-resonator-197840/): to opis właściciela, nie instrukcja.
- W autach amerykańskich go nie było, tam rura idzie prosto na przepustnicę ([wątek o eksportowym 4.0 z 1999 roku](https://naxja.org/threads/big-black-box-resonator.979571/)).

**Do potwierdzenia na zdjęciu tego auta:** blok ABS i siłownik tempomatu (nie każde auto je ma), kolor korka wspomagania (żółty w aucie z 1999 roku, czarny na zdjęciu wersji europejskiej), kształt osłony wentylatora elektrycznego (na zdjęciu wersji europejskiej jest połamana, w modelu cała).

## Dopiski z pozostałych rysunków

- **s. 342 przewody na kopułce 4.0L patrząc z góry: jedynka najdalej od silnika, dalej zgodnie z ruchem wskazówek 5-3-6-2-4**; opór przewodu 3–12 kΩ na stopę (ok. 10–39 kΩ na metr) → karta przewodów: zdjęcie przed pracą, przekładać po jednym (rada nasza).
- **s. 351 test prostego zestawu zegarów trwa 20 s, co 2 s następne położenie: 0, 40, 80, 120, 210, 120, 80, 40, 0, 0 km/h; paliwo E, E, ½, ½, F, F, ½, ½, E, E; licznik od 000000 do 999999** → karta „porównaj z wzorem”.
- s. 431 przeciwmgielne: najjaśniejsze miejsce 100 mm poniżej wysokości lampy, z 7,62 m.
- s. 489 odbiornik pilota siedzi w konsoli sufitowej.
- s. 501 immobiliser przy stacyjce.
- **s. 536–537 to przykładowy schemat ze zmyślonymi numerami bezpieczników (17 i 14 po 5 A) → walidator ma pomijać te strony.**
- **s. 1841–1842 i 1882–1883 podciśnienie nawiewu: czarny przewód zasila, żółty i niebieski szyba, brązowy nogi, czerwony środek, zielony obieg zamknięty; bez podciśnienia wszystkie siłowniki wracają na szybę → „dmucha tylko na szybę” = brak podciśnienia (wniosek nasz) → etap 3.**
- s. 1203 koło zapasowe na wysięgniku przy klapie (wersja opcjonalna), najlepszy rysunek tyłu auta do modelu.
- s. 1512 przewody chłodnicy skrzyni biegną pod silnikiem po stronie filtra oleju → obejrzeć w obchodzie rdzy (wniosek nasz).
- s. 540 tabela symboli na schematach.
- s. 1088 pokrywa zaworów 4.0L: korek wlewu oleju pośrodku, króćce odmy z przodu i z tyłu (kształt do modelu).
- **s. 1694 nakrętki kół są calowe (1/2 × 20, stożek 60°) → pułapka przy zakupie**; koło podskakuje = niewyważenie statyczne, drga na boki = dynamiczne → etap 3.
- **s. 1715 maska: zawiasy przy szybie, dwa zamki po bokach z przodu, hak bezpieczeństwa z przodu, linka po stronie kierowcy → ruch maski w modelu 3D i punkty smarowania.**
- s. 1047 (2.5L), 1172, 1176–1178, 1293 (diesel): nie używać;
- s. 1306, 1316, 1320, 1541–1602, 1614–1615 to wnętrze przekładni i skrzyni oraz przyrządy warsztatowe: nic dla planu.

## Sprzeczności w instrukcji (walidator ma pokazać obie strony)

Każdy wpis podaje dwie (lub trzy) strony, które mówią co innego.

- 1513 kontra 1521 poziom w AW4 mierzyć w N i w P (bierzemy s. 1521, pełna procedura)
- 17/27/1617 ilość płynu w NV231 1,0 / 1,3 / 1,2 l (kupić 1,5 l, lać do krawędzi otworu)
- 1634 kontra 1639 tylna pokrywa NV231 20–27 i 35–46 N·m
- 107/126 (19 kontra 16,25 N·m)
- 170/189 bicie
- 180/189 cylinderek 20 kontra 10 N·m
- 157/180 tarcza kotwiczna 64 kontra 115
- 255/321/323 śruby alternatora
- 242/253 nakrętki wentylatora
- 238/255 chłodnica ATF
- 221/237 korek chłodnicy
- 343 kontra 1034/1106 świece 41 i 37 N·m
- 1106 śruba głowicy nr 11 „13 N·m (100 ft. lbs.)” (błąd druku, 100 ft-lb = 135 N·m)
- 1117 kontra 1114/1125 śruby miski olejowej 14 i 9,5 N·m
- 1120 kontra 1126 pompa wody 31 i 23 N·m (rozdział chłodzenia: 23)
- 1125 śruba adaptera filtra oleju „102 N·m (50 ft. lbs.)”
- 1087/1123 sprężanie 8,7 i 8,8
- 1180–1183 kontra 1253/1255 sonda lambda 27 i 30 N·m
- 1319 końcówki drążków przy zwrotnicy 47 N·m w tekście i 74 N·m w tabeli
- 1313/1315 korek tłoka przekładni 150 i 102 N·m
- 17 kontra 1500/1606 płyn AW4 7,8 i 8,0 l
- 1606 „DEXRON II” kontra 1500/1521 Dexron IIE/Mercon
- 1613/1618/1639 nakrętki reduktora 30–41, 35 i 35–47 N·m
- 1822 kontra 1828 wyłącznik niskiego ciśnienia klimatyzacji

## Dane w tabelach

### Bezpieczniki pod maską (skrzynka PDC, s. 554–555)

| Nr | A | Co zasila |
|---|---|---|
| 2, 3 | 40 | stacyjka |
| 4 | 50 | skrzynka w kabinie |
| 5 | 40 | wentylator chłodnicy |
| 6 | 40 | dmuchawa |
| 7 | 30 | włącznik świateł |
| 9 | 20 | sprzęgło sprężarki klimatyzacji |
| 10 | 20 | przekaźnik rozrusznika |
| 11 | 30 | ogrzewanie tylnej szyby |
| 12, 13 | 40, 20 | ABS |
| 16 | 15 | pamięć radia, zegary, lampki w kabinie, sterownik skrzyni |
| 17 | 20 | włącznik świateł, gniazdo OBD, antena |
| 19 | 25 | przekaźnik ASD |
| 20 | 15 | przerywacz kierunkowskazów |
| 21 | 20 | cewka, wtryskiwacze, sterownik silnika |
| 22 | 15 | pompa paliwa |
| 23 | 15 | światła stop, tempomat |
| 24 | 15 | sondy lambda |
| 25 | 15 | przeciwmgielne |
| 26 | 20 | wzmacniacz radia |
| 27 | 10 | immobiliser |

Numery 1, 8, 14, 15 i 18 są puste.

### Bezpieczniki w kabinie (s. 590–592)

| Nr | A | Co zasila |
|---|---|---|
| 1 | 25 | gniazdko |
| 2 | 25 | zapalniczka |
| 3, 16 | 10 | drogowe lewe, drogowe prawe |
| 4, 5 | 10 | mijania lewe, mijania prawe |
| 6 | 5 | podświetlenie deski |
| 7, 23 | 10 | postojowe lewe, postojowe prawe |
| 9 | 10 | zegary, immobiliser |
| 10 | 15 | światła cofania, czujnik zakresu skrzyni, przekaźniki |
| 11 | 20 | sterownik silnika, sterownik skrzyni, przekaźnik pompy paliwa |
| 12 | 10 | kierunkowskazy |
| 14 | 10 | grzane lusterka |
| 15 | 25 | zamki |
| 17 | 15 | radio |
| 18 | 10 | lusterka, grzane fotele, przeciwmgielne tylne |
| 19 | 10 | rozrusznik |
| 20 | 15 | przyczepa, konsola sufitowa |
| 21 | 15 | klakson |
| 22 | 20 | wycieraczka tylna |
| 25 | 15 | ABS, blokada dźwigni, klimatyzacja |
| 26, 27 | 10 | poduszki powietrzne |
| 28 | 25 | szyby (automat) |
| 29 | 25 | fotele elektryczne (automat) |
| 30 | 20 | wycieraczki przednie (automat) |

Numery 8, 13 i 24 są puste. Automaty same wracają po ostygnięciu.

### Lakiery rocznika 1999 (s. 1697)

| Nazwa fabryczna | Kod |
|---|---|
| Flame Red | PR4 |
| Chili Pepper Red | VEA |
| Medium Fern Pearl | RJP |
| Forest Green Pearl | SG8 |
| Intense Blue Pearl | VB3 |
| Desert Sand | WTD |
| Deep Amethyst Pearl | TCN |
| Black | DX8 |
| Gunmetal Pearl | TQ7 |
| Stone White | SW1 |

Wnętrze: Agate AZ, Camel / Dark Green KG.

### Momenty nadwozia (s. 1819)

Fotel przedni do podłogi: śruba 27, nakrętka 40 N·m. Kotwy pasów 43. Zawiasy drzwi 3. Zamek drzwi 11, zaczep zamka 28. Oparcie kanapy 33 N·m.

### Skrzynia AW4 (s. 1605–1613, tabele są obrazkami)

- s. 1606: przełożenia 2,804 / 1,531 / 1,000 / 0,753, wsteczny 2,393. Pojemność 8,0 l. Stall 2100–2400 obr./min. Opóźnienie włączenia biegu: D 1,2 s, R 1,5 s. Cewka elektrozaworu 11–15 Ω.
- s. 1515, 1606: ciśnienie główne w D 421–481 kPa na biegu jałowym i 1196–1442 kPa przy pełnym gazie, w R 519–618 i 1471–1814 kPa.
- s. 1520: przez chłodnicę płynu ma przepłynąć ok. 0,95 l (1 qt) w 20 s.
- s. 1613, momenty w N·m: obudowa przekładni hydrokinetycznej 32–36 (śruba 10 mm) i 55–59 (12 mm), złączki przewodów chłodnicy 18–23, sitko 9–11, obejmy krzyżaka wału 16–23, tylna poduszka do skrzyni 60–81, skrzynia do silnika 50–64, nakrętki reduktora 30–41, wspornik linki gazu 7–11.

**Objawy ze s. 1517–1518:**

| Objaw | Możliwe przyczyny w kolejności z tabeli |
|---|---|
| nie rusza wcale | linka dźwigni, blok zaworów, zapadka P, przekładnia hydrokinetyczna, pęknięta tarcza, zatkane sitko, skrzynia |
| bieg nie zgadza się z dźwignią | linka dźwigni, zawór ręczny |
| szarpie przy włączaniu | linka gazu, blok zaworów, akumulatory ciśnienia, skrzynia |
| opóźnia albo „szuka” biegów | sterowanie elektroniczne, blok zaworów, elektrozawór |
| ślizga się albo drży przy przyspieszaniu | linka dźwigni, linka gazu, blok zaworów, elektrozawór, skrzynia |
| nie włącza blokady przekładni hydrokinetycznej | elektronika, blok zaworów, elektrozawór, skrzynia |
| nie redukuje po wciśnięciu gazu | elektrozawór, elektronika, blok zaworów |
| nie hamuje silnikiem w 1-2 | elektrozawór, elektronika, blok zaworów, skrzynia |
| nie trzyma w P | linka dźwigni, krzywka i sprężyna zapadki |
| płyn przebarwiony, pachnie spalenizną | niski poziom, zatkana lub pęknięta chłodnica, holowanie bez dodatkowej chłodnicy, długi postój w upale, zasłonięty nawiew |
| płyn wychodzi rurką bagnetu | przelanie, zatkane odpowietrzenie, zatkana chłodnica |

### Reduktor NV231 (s. 1639, momenty w N·m)

Korki spustu i wlewu 20–34, włącznik lampki 20–34, połówki obudowy 27–34, nakrętka przedniej złączki 122–176, tylna pokrywa 35–46, nakrętki mocujące 35–47. s. 1618: śruby poprzeczki 41.

### Klimatyzacja

s. 1828–1829, 1843: czynnik R-134a, 0,567 kg, olej PAG SP-20. s. 1826: sterownik może opóźnić sprężarkę do 30 s.

### Wartości do prób elektrycznych (etapy 3 i 4)

- s. 1211–1212: ciśnienie paliwa 339 ± 34 kPa; po zgaszeniu co najmniej ok. 207 kPa (30 psi) przez 5 min.
- s. 1214: czujnik poziomu paliwa 20 Ω pełny, 270 Ω pusty; wtryskiwacz 12 ± 1,2 Ω.
- s. 1237: klimatyzacja wyłącza się powyżej 125 °C płynu.
- s. 1239: wentylator elektryczny włącza się przy 103 °C, wyłącza przy 98 °C; ładowanie 12,9–15,0 V.
- s. 1245: czujnik MAP 4–5 V przy włączonym zapłonie, 1,5–2,1 V na rozgrzanym biegu jałowym; grzałka sondy 4,5–7 Ω.
- s. 1248: czujnik przepustnicy 0,26–0,95 V na biegu jałowym, poniżej 4,49 V przy pełnym gazie.
- s. 1933: obciążenie silnika 2–8 % na biegu jałowym, 9–17 % przy 2500 obr./min.

### Kody możliwe w tym aucie (wybór ze s. 1917–1929, do potwierdzenia przy etapie 4)

P0201–P0206, P0300–P0306, P0320, P0340, P0351, P0420, P0441, P0442, P0443, P0455, P0456, P0460, P0462, P0463, P0500, P0505, P0522, P0523, P0601, P0622, P0645, P0700, P0703, P0743, P0756, P1281, P1282, P1294–P1299, P1388, P1389, P1391, P1398, P1486, P1491–P1495, P1594–P1597, P1681–P1687, P1694, P1698, P1899.
