#!/usr/bin/env python3
"""Porównuje liczby na stronie z instrukcją serwisową.

    python3 -I tools/verify_specs.py <ścieżka do PDF>

Sprawdza pięć rzeczy:
  1. każdy cytat z tools/cytaty.json stoi dosłownie na podanej stronie PDF,
  2. każda liczba z app/data/specs.json jest w cytacie, a liczby z kart stoją na podanych stronach,
  3. pary N·m i ft-lb (albo in-lb) w cytatach się zgadzają,
  4. odstępy w app/data/tasks.json wynikają z harmonogramów A i B (s. 18–22),
  5. żadna karta nie powołuje się na strony innych wersji auta.
Potrzebuje programu pdftotext (pakiet poppler). PDF nie trafia do repozytorium.
"""
import json
import pathlib
import re
import subprocess
import sys

KATALOG = pathlib.Path(__file__).resolve().parent.parent
czytaj = lambda sciezka: json.loads((KATALOG / sciezka).read_text(encoding='utf-8'))

# Strony, które opisują inne wersje: diesel, 2.5L, 30RH, NV242, skrzynie ręczne, kierownicę po prawej,
# przykładowy schemat (536–537) i amerykańską tabelę żarówek (442). Karta świateł cytuje s. 442 jako ostrzeżenie.
OBCE = [(442, 442), (536, 537), (558, 559), (968, 971), (973, 973), (975, 975), (977, 977), (979, 980), (984, 984), (986, 986),
        (988, 988), (998, 1005), (1026, 1029), (1045, 1085), (1127, 1178), (1185, 1194), (1257, 1294), (1337, 1498), (1642, 1684),
        (1813, 1813), (1816, 1816), (1941, 1948)]
WYJATKI = {('lampy_przod', 442)}
# Instrukcja podaje 87 oktanów w skali amerykańskiej (s. 1205). To około 91–92 w skali europejskiej, więc u nas zwykła 95.
PRZELICZONE = {('wlew_paliwa', 95.0)}

# Wartości z rysunku albo wykresu: skrypt ich nie przeczyta, więc podajemy, kto i co sprawdził.
Z_RYSUNKU = {'olej_rodzaj': 'wykres lepkości na s. 1035, sprawdzony wzrokowo'}
SLOWA = {'three': 3, 'five': 5, 'ten': 10, 'twenty': 20}

bledy = []
blad = lambda *t: bledy.append(' '.join(map(str, t)))


def wzor(t):
    """Jeden zapis tekstu: bez wielokrotnych odstępów, linii kropek, dzielenia wyrazów i różnych myślników."""
    t = re.sub(r'(?<=[a-z])-\n(?=[a-z])', '', t)
    t = re.sub(r'(?:\s*\.){3,}\s*', ' … ', t)
    return ' '.join(re.sub('[“”]', '"', re.sub('[–—−]', '-', t)).split())


def liczby(t):
    """Liczby z tekstu polskiego albo angielskiego jako zbiór wartości."""
    t = re.sub(r'(?<=\d)[ \u00a0](?=\d{3}(?!\d))', '', t)                   # 12 000
    t = re.sub(r'(?<=\d),(?=\d{3}(?!\d))', '', t)                          # 7,500
    t = re.sub(r'(?<=\d),(?=\d)', '.', t)                                  # 5,7
    wynik = {float(x) for x in re.findall(r'(?<![\w.])\d*\.?\d+(?!\d*[A-Z]{2})', t)}         # bez nazw, np. 30RH
    return wynik | {n for s, n in SLOWA.items() if re.search(rf'\b{s}\b', t, re.I)}


def teksty(x, czesci):
    """Zdania z karty bez tych, które oznaczyliśmy jako nasze."""
    if isinstance(x, str):
        return [x]
    if isinstance(x, list):
        return [t for y in x for t in teksty(y, czesci)]
    if isinstance(x, dict):
        if x.get('nasze') is True and 't' in x:
            return []
        return [t for k in czesci if k in x for t in teksty(x[k], czesci)]
    return []


def sprawdz_cytaty(tekst, cytaty, dane):
    ile = 0
    for skad, strony in [*cytaty['dane'].items(), ('strony', cytaty['strony'])]:
        for strona, lista in strony.items():
            for cytat in lista:
                ile += 1
                if wzor(cytat) not in tekst[int(strona)]:
                    blad(f'cytat ({skad}, s. {strona}) nie stoi na tej stronie: {cytat[:70]}')
                for nm, od, do, jedn in re.findall(r'(\d+(?:\.\d+)?)(?:-\d+)? N·m \((\d+)(?:-(\d+))? (ft|in)\. ?lbs', wzor(cytat)):
                    licz = float(od) * (1.35582 if jedn == 'ft' else .112985)
                    if abs(licz - float(nm)) > max(1.0, .03 * licz):
                        blad(f'para momentów się nie zgadza (s. {strona}): {cytat}')
    for klucz, d in dane.items():
        for w in [d, d.get('inna'), d.get('trzecia')]:
            if not w:
                continue
            zrodlo = cytaty['dane'].get(klucz, {})
            brak = [s for s in w['strony'] if not zrodlo.get(str(s))]
            if brak:
                blad(f'{klucz}: brak cytatu ze strony {brak}')
            tresc = ' '.join(c for s in w['strony'] for c in zrodlo.get(str(s), []))
            if klucz not in Z_RYSUNKU and (nie := liczby(w['wartosc']) - liczby(wzor(tresc)) - {n for n in liczby(w['wartosc']) if n < 10 and n == int(n)}):
                blad(f'{klucz}: liczb {nie} nie ma w cytacie')
    return ile


def sprawdz_karty(tekst, zadania, dane, czesci):
    pola = ('co', 'skadUwaga', 'skadUwagaB', 'kroki', 'powiedz', 'uwaga', 't', 'pytanie', 'skrot', 'gdzie', 'poco')
    wg_id = {c['id']: c for c in czesci['czesci']}
    ile = 0

    def karta(nazwa, x, strony, dodatkowe=()):
        nonlocal ile
        for s in strony:
            if any(a <= s <= b for a, b in OBCE) and (nazwa, s) not in WYJATKI:
                blad(f'{nazwa}: strona {s} opisuje inną wersję auta')
        sa = set().union(*(liczby(tekst[s]) for s in {*strony, *dodatkowe}), {1999.0, 4.0})
        zaokraglone = {float(f(n)) for n in sa for f in (int, round)}
        for t in teksty(x, pola):
            t = re.sub(r's\. \d+[–\d, ]*', '', t)                         # numery stron w tekście
            nie = {n for n in liczby(t) if (n >= 10 or n != int(n)) and n not in sa and n not in zaokraglone and (nazwa, n) not in PRZELICZONE}
            ile += len(liczby(t))
            if nie:
                blad(f'{nazwa}: liczb {sorted(nie)} nie ma na stronach {sorted({*strony, *dodatkowe})}: „{t[:80]}”')

    for z in zadania['zadania']:
        wspolne = [s for k in z.get('dane', []) for w in ('inna', 'trzecia', None) for s in (dane[k] if w is None else dane[k].get(w, {})).get('strony', [])]
        harmonogram = [18, 19, 20, 21, 22]
        karta(z['id'], z, z['strony'], wspolne + harmonogram)
        for p in z.get('punkty', []):
            karta(f"{z['id']}.{p['id']}", p, p.get('strony') or wg_id[p['czesc']]['strony'])
        for p in z.get('przyOkazji', []):
            karta(f"{z['id']}: {p['t']}", p, p['strony'])
    for n in zadania['nawyki']:
        karta('nawyk', n, n['strony'])
    for c in czesci['czesci']:
        if bool(c.get('strony')) == bool(c.get('zrodlo')):               # rezonatora w instrukcji nie ma
            blad(f"{c['id']}: karta ma mieć strony z instrukcji albo inne źródło")
        karta(c['id'], c, c.get('strony', []))
    return ile


# Punkt harmonogramu, z którego pochodzi odstęp zadania.
PUNKTY = {'olej': 'Change engine oil', 'sworznie': 'ball joints', 'hamulce': 'brake linings', 'skrzynia': 'automatic transmission',
          'mosty': 'axles', 'reduktor': 'transfer case', 'swiece': 'spark plugs', 'pasek': 'drive belt',
          'filtr_powietrza': 'air cleaner element', 'przewody_zaplonowe': 'ignition cables'}


def harmonogram(tekst, ktory, strony=range(18, 23)):
    """[(mile, km, miesiące, [punkty])] z kolejnych nagłówków „7,500 Miles (12 000 km) or at 6 months”."""
    a, b = ' '.join(tekst[s] for s in strony).split('SCHEDULE "B"')
    calosc = a if ktory == 'A' else b
    czesci = re.split(r'(\d{1,3},\d{3}) Miles \((\d{1,3} \d{3}) km\)(?: or at (\d+) months)?', calosc)
    return [(int(m.replace(',', '')), int(k.replace(' ', '')), int(ms) if ms else None, [p.strip() for p in reszta.split('•')[1:]])
            for m, k, ms, reszta in zip(czesci[1::4], czesci[2::4], czesci[3::4], czesci[4::4])]


def sprawdz_harmonogram(tekst, zadania):
    A, B = harmonogram(tekst, 'A'), harmonogram(tekst, 'B')
    wedlug = {z['id']: z for z in zadania['zadania']}
    for nazwa, lista, koniec in (('A', A, 120_000), ('B', B, 120_000)):
        if lista[-1][0] != koniec:
            blad(f'harmonogram {nazwa} kończy się na {lista[-1][0]} milach, a nie {koniec}')
        for id_, szukaj in PUNKTY.items():
            kiedy = [w for w in lista if any(szukaj in p for p in w[3])]
            mamy = wedlug[id_]['odstep'].get(nazwa, {})
            if not kiedy:
                if mamy.get('km'):
                    blad(f'{id_}: harmonogram {nazwa} nie ma tego punktu, a my mamy {mamy}')
                continue
            mile, km, mies, _ = kiedy[0]
            if mamy.get('km') != km or (nazwa == 'A' and mamy.get('mies') != mies):
                blad(f'{id_}: harmonogram {nazwa} mówi {km} km / {mies} mies., a my mamy {mamy}')
            if [w[0] for w in kiedy] != list(range(mile, koniec + 1, mile)):
                blad(f'{id_}: w harmonogramie {nazwa} odstępy nie są równe: {[w[0] for w in kiedy]}')
    # Zamiana kół i płyn chłodniczy mają w instrukcji osobne zdania.
    if 'oil change interval shown on Schedule "A" (7,500 miles) or every other interval shown on Schedule "B" (6,000 miles)' not in tekst[18]:
        blad('rotacja: na s. 18 nie ma zdania o zamianie kół')
    if (r := wedlug['rotacja']['odstep']) != {'A': {'km': 12000, 'mies': 6}, 'B': {'km': 10000}}:
        blad('rotacja: inny odstęp niż w instrukcji', r)
    zdanie = 'Flush and replace engine coolant if it has been 30,000 miles (48 000 km) '
    for nazwa, lista, reszta, mamy in (('A', A, 'or 24 months since last change', {'km': 48000, 'mies': 24}), ('B', B, 'since last change', {'km': 48000})):
        if not any(zdanie + reszta in p for w in lista for p in w[3]) or wedlug['chlodniczy']['odstep'][nazwa] != mamy:
            blad(f'chlodniczy: odstęp {nazwa} nie zgadza się z harmonogramem')
    return len(A), len(B)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    wynik = subprocess.run(['pdftotext', '-raw', sys.argv[1], '-'], capture_output=True, check=True)
    tekst = [''] + [wzor(s) for s in wynik.stdout.decode('utf-8', 'replace').split('\f')]
    cytaty, dane = czytaj('tools/cytaty.json'), czytaj('app/data/specs.json')
    zadania, czesci = czytaj('app/data/tasks.json'), czytaj('app/data/parts.json')
    ile_cytatow = sprawdz_cytaty(tekst, cytaty, dane)
    ile_liczb = sprawdz_karty(tekst, zadania, dane, czesci)
    a, b = sprawdz_harmonogram(tekst, zadania)
    z_kart = {s for z in zadania['zadania'] for x in [z, *z.get('punkty', []), *z.get('przyOkazji', [])] for s in x.get('strony', [])}
    z_cytatow = {int(s) for d in [*cytaty['dane'].values(), cytaty['strony']] for s in d}
    if brak := sorted(z_kart - z_cytatow):
        blad('karty zadań powołują się na strony bez cytatu:', brak)
    for b_ in bledy:
        print('BŁĄD ', b_)
    print(f'cytaty: {ile_cytatow}, wartości: {len(dane)}, liczby w kartach: {ile_liczb}, harmonogram: A {a} i B {b} nagłówków, błędy: {len(bledy)}')
    for k, opis in Z_RYSUNKU.items():
        print(f'z rysunku: {k}, {opis}')
    sys.exit(bool(bledy))


main()
