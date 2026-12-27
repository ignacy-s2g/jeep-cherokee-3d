// Karty i przyciski: wjazd, powrót, przenikanie, cofnięcie w połowie drogi i wciśnięcie, które widać przed puszczeniem palca.
const {przyklad} = require('./przyklad.cjs');
const {otworz, spokoj} = require('./serwer.cjs');
const {KLATKA, blisko, film} = require('./gesty.cjs');

module.exports = ({sprawdz}) => {
  // Wszystko, co jest w środku arkusza, od spodu do wierzchu. x: w szerokościach panelu.
  const ekrany = s => s.evaluate(() => {
    const srodek = document.getElementById('srodek'), r0 = srodek.getBoundingClientRect();
    return [...srodek.children].map(e => {
      const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      return {co: [...e.querySelectorAll('h2')].find(h => h.offsetParent)?.textContent, x: (r.x - r0.x) / r0.width, kryje: Number(c.opacity), z: Number(c.zIndex) || 0, panel: e.id === 'panel', bierne: e.inert && e.getAttribute('aria-hidden') === 'true'};
    }).sort((a, b) => a.z - b.z);
  });
  const panel = l => l.find(e => e.panel), reszta = l => l.filter(e => !e.panel);
  const opis = l => l.map(e => `${e.panel ? '*' : ''}${e.co} x ${e.x.toFixed(3)} kryje ${e.kryje}`).join(' | ');
  const maleje = l => l.every((x, i) => !i || x <= l[i - 1] + 1e-6);

  async function ruch(b, srv, nazwa, opcje) {
    const f = await film(b, srv, {...opcje, claude: {baza: przyklad()}}), {s, klatki, nacisnij, stoi} = f;
    const doKonca = async () => { for (let i = 0; i < 60 && (await ekrany(s)).length > 1; i++) await klatki(2); await stoi(); };
    const wiersz = '#teraz [data-uwaga]', y = w => s.evaluate(w => document.querySelector(w).getBoundingClientRect().y, w);
    await stoi();

    // Wjazd z prawej: stara lista zostaje na swoim miejscu, przewinięta tak samo, i cofa się pod kartę.
    await s.evaluate(() => { document.getElementById('panel').scrollTop = 30; document.getElementById('teraz').dataset.znak = 'ta sama'; });
    const przed = await y(wiersz);
    await nacisnij(wiersz);
    const start = await ekrany(s);
    sprawdz(`${nazwa}, karta: czeka za prawą krawędzią, a lista nie drgnie`, blisko(panel(start).x, 1.1, .01) && panel(start).co === 'Opony' && reszta(start)[0].co === 'Teraz' && blisko(await y(wiersz), przed, .5), `${opis(start)}, lista o ${(await y(wiersz) - przed).toFixed(1)} px`);
    sprawdz(`${nazwa}, karta: tego, co odchodzi, nie da się już dotknąć`, reszta(start).every(e => e.bierne));
    const tor = [];
    for (let i = 0; i < 24; i++) { await klatki(); tor.push(await ekrany(s)); }
    const karty = tor.map(l => panel(l).x), listy = tor.map(l => reszta(l)[0]?.x ?? -.28);
    sprawdz(`${nazwa}, karta: wjeżdża bez zawracania i bez odbicia`, maleje(karty) && Math.min(...karty) >= 0 && karty[23] < .02 && karty[2] < 1.05, karty.map(x => x.toFixed(2)).join(' '));
    sprawdz(`${nazwa}, karta: lista cofa się pod nią o 28%`, maleje(listy) && listy[23] < -.27, listy.map(x => x.toFixed(2)).join(' '));
    await doKonca();
    const koniec = await s.evaluate(() => ({warstwy: document.querySelectorAll('.odchodzi').length, wroc: document.querySelectorAll('#wroc').length, styl: document.getElementById('panel').getAttribute('style') ?? '', zakladki: document.querySelectorAll('#panel > :is(#auto, #zadania, #historia, #karta)').length, widac: [...document.getElementById('panel').children].filter(e => !e.hidden).map(e => e.id).join()}));
    sprawdz(`${nazwa}, karta: po przejściu nie zostaje po nim nic`, !koniec.warstwy && koniec.wroc === 1 && !koniec.styl && koniec.zakladki === 4 && koniec.widac === 'karta', JSON.stringify(koniec));

    // Powrót tą samą drogą, na to samo miejsce listy.
    await nacisnij('#panel #wroc');
    const wraca = await ekrany(s);
    await klatki(6);
    const wDrodze = await ekrany(s);
    sprawdz(`${nazwa}, powrót: karta odjeżdża w prawo, a lista wychodzi spod niej`, blisko(panel(wraca).x, -.28, .01) && blisko(reszta(wraca)[0].x, 0, .001) && wDrodze.at(-1).co === 'Opony' && wDrodze.at(-1).x > .2 && panel(wDrodze).x > -.28, `${opis(wraca)} → ${opis(wDrodze)}`);
    await doKonca();
    sprawdz(`${nazwa}, powrót: lista stoi tam, gdzie była`, blisko(await y(wiersz), przed, .5) && await s.evaluate(() => document.querySelector('#panel #teraz').dataset.znak === 'ta sama'), `${await y(wiersz) - przed} px`);

    // Cofnięcie w połowie: ten sam punkt, ta sama prędkość, potem dopiero zawrócenie.
    await nacisnij(wiersz);
    await klatki(5);
    const a = await ekrany(s);
    await klatki();
    const c = await ekrany(s);
    await nacisnij('#panel #wroc');
    const d = await ekrany(s);
    await klatki();
    const e = await ekrany(s), x = (l, co) => l.find(k => k.co === co).x;
    sprawdz(`${nazwa}, cofnięcie w połowie: nic nie skacze`, ['Opony', 'Teraz'].every(co => blisko(x(c, co), x(d, co), .001)), `${opis(c)} → ${opis(d)}`);
    sprawdz(`${nazwa}, cofnięcie w połowie: karta hamuje, a nie odbija się od ściany`, ['Opony', 'Teraz'].every(co => { const byla = x(c, co) - x(a, co), jest = x(e, co) - x(d, co); return jest * byla > 0 && Math.abs(jest) < Math.abs(byla); }), `${opis(a)} → ${opis(c)} → ${opis(e)}`);
    await doKonca();
    sprawdz(`${nazwa}, cofnięcie w połowie: zostaje lista`, panel(await ekrany(s)).co === 'Teraz' && blisko(await y(wiersz), przed, .5), opis(await ekrany(s)));

    // Dwie karty w locie i dotknięcie czynnej zakładki: obie odjeżdżają w prawo.
    await nacisnij('[data-zakladka=zadania]');
    await doKonca();
    await nacisnij('#zadania [data-zadanie=olej]');
    await klatki(4);
    await nacisnij('#karta .akcje .glowny');
    await klatki(4);
    const przedPowrotem = await ekrany(s);
    await nacisnij('[data-zakladka=zadania]');
    const poPowrocie = await ekrany(s);
    await klatki(6);
    const odjezdza = await ekrany(s);
    sprawdz(`${nazwa}, szybkie dotknięcia: trzy ekrany naraz i żaden nie skacze`, przedPowrotem.length === 3 && przedPowrotem.every(p => blisko(p.x, x(poPowrocie, p.co), .001)), `${opis(przedPowrotem)} → ${opis(poPowrocie)}`);
    sprawdz(`${nazwa}, szybkie dotknięcia: karty odjeżdżają w prawo, zostaje lista`, odjezdza[0].panel && reszta(odjezdza).every(p => p.x > x(poPowrocie, p.co)), opis(odjezdza));
    await doKonca();
    sprawdz(`${nazwa}, szybkie dotknięcia: po wszystkim jest sama lista`, await s.evaluate(() => !document.querySelector('.odchodzi, #wroc') && !document.getElementById('zadania').hidden));

    // Zakładki się przenikają. Powrót w połowie zaczyna się od tego samego obrazu.
    await nacisnij('[data-zakladka=auto]');
    const od = await ekrany(s);
    await klatki(4);
    const pol = await ekrany(s);
    await nacisnij('[data-zakladka=zadania]');
    const zPowrotem = await ekrany(s);
    sprawdz(`${nazwa}, zakładki: nowa stoi od razu, stara na niej gaśnie`, od[0].panel && od.every(p => !p.x) && od[0].kryje === 1 && od[1].kryje === 1 && pol[1].kryje > .1 && pol[1].kryje < .9, `${opis(od)} → ${opis(pol)}`);
    sprawdz(`${nazwa}, zakładki: powrót w połowie nie błyska`, blisko(1 - zPowrotem[1].kryje, pol[1].kryje, .01), `${opis(pol)} → ${opis(zPowrotem)}`);
    await klatki(16);
    sprawdz(`${nazwa}, zakładki: przenikanie kończy się w ćwierć sekundy`, (await ekrany(s)).length === 1, opis(await ekrany(s)));

    // Przewodnik: następny punkt z prawej, wcześniejszy z lewej.
    await nacisnij('#zadania [data-zadanie=kontrola]');
    await doKonca();
    await nacisnij('#karta .akcje .glowny');
    await doKonca();
    await nacisnij('#karta .akcje .glowny');
    const dalej = await ekrany(s), jestDalej = await s.evaluate(() => document.querySelector('#panel .postep [aria-current]').textContent);
    await doKonca();
    await nacisnij('#karta .postep li:first-child button');
    const wstecz = await ekrany(s);
    await doKonca();
    sprawdz(`${nazwa}, przewodnik: następny punkt wjeżdża z prawej, wcześniejszy wraca z lewej`, blisko(panel(dalej).x, 1.1, .01) && jestDalej === '2' && blisko(panel(wstecz).x, -.28, .01) && await s.evaluate(() => document.querySelector('#panel .postep [aria-current]').getAttribute('aria-label').startsWith('1.')), `${opis(dalej)} → ${opis(wstecz)}`);
    sprawdz(`${nazwa}, karty: konsola bez błędów`, !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await f.k.close();
  }

  // Okno koloru wyrasta z przycisku, powiadomienie wysuwa się zza paska zakładek. Oba wracają tą samą drogą.
  async function okna(b, srv, nazwa, opcje) {
    const f = await film(b, srv, {...opcje, claude: {baza: przyklad()}}), {s, k, klatki, nacisnij, stoi} = f, spokojnie = opcje.spokojnie;
    const okno = () => s.evaluate(() => {
      const w = document.getElementById('kolory'), r = w.getBoundingClientRect(), p = document.getElementById('lakier').getBoundingClientRect();
      return {jest: !w.hidden, szer: r.width, prawa: r.right - p.x - p.width / 2, gora: r.y - p.y - p.height / 2, kryje: Number(getComputedStyle(w).opacity), bierne: w.inert};
    });
    await stoi();
    await nacisnij('#lakier');
    const tor = [];
    for (let i = 0; i < 30; i++) { await klatki(); tor.push(await okno()); }
    const cale = tor.at(-1), srodek = tor[4], ile = srodek.szer / cale.szer;
    sprawdz(`${nazwa}, kolor: ${spokojnie ? 'pojawia się bez ruchu' : 'rośnie z przycisku „Kolor”'}`, spokojnie ? tor.every(o => o.szer === cale.szer && o.gora === cale.gora) && srodek.kryje < 1 && srodek.kryje > 0
      : ile > .35 && ile < .95 && blisko(srodek.prawa, cale.prawa * ile, 1) && blisko(srodek.gora, cale.gora * ile, 1) && maleje(tor.map(o => -o.szer)), JSON.stringify([srodek, cale]));
    await nacisnij('#lakier');
    const start = await okno();
    await klatki(4);
    const wPol = await okno();
    await nacisnij('#lakier');
    const znowu = await okno();
    sprawdz(`${nazwa}, kolor: zamknięcie i otwarcie w połowie nie skacze`, blisko(start.szer, cale.szer, .5) && start.bierne && blisko(wPol.szer, znowu.szer, .5) && blisko(wPol.kryje, znowu.kryje, .01) && !znowu.bierne, JSON.stringify([start, wPol, znowu]));
    await klatki(30);
    await nacisnij('#lakier');
    await klatki(30);
    sprawdz(`${nazwa}, kolor: zamknięte znika`, !(await okno()).jest);

    const dymek = () => s.evaluate(() => {
      const w = document.getElementById('powiadomienie'), r = w.getBoundingClientRect(), z = document.getElementById('zakladki').getBoundingClientRect();
      return {tekst: w.textContent, gora: r.y, dol: innerWidth < 900 ? z.y - r.bottom : innerHeight - r.bottom, kryje: Number(getComputedStyle(w).opacity), wys: r.height, bierne: w.inert, pod: Number(getComputedStyle(w).zIndex) < Number(getComputedStyle(document.getElementById('zakladki')).zIndex)};
    });
    await nacisnij('#teraz [data-uwaga]');
    await klatki(40);
    await nacisnij('#karta .akcje .glowny');
    const jedzie = [];
    for (let i = 0; i < 40 && (await dymek()).tekst === ''; i++) await k.clock.runFor(2);        // najpierw zapis w bazie
    for (let i = 0; i < 30; i++) { jedzie.push(await dymek()); await klatki(); }
    const stoiTu = await dymek();
    sprawdz(`${nazwa}, powiadomienie: ${spokojnie ? 'pojawia się na miejscu' : 'wysuwa się zza krawędzi'}`, /Uwaga zamknięta/.test(stoiTu.tekst) && blisko(stoiTu.dol, 12, .5) && stoiTu.pod && (spokojnie ? jedzie.every(d => blisko(d.gora, stoiTu.gora, .5)) && jedzie[2].kryje < 1 : jedzie[0].dol < -jedzie[0].wys + 1 && maleje(jedzie.map(d => d.gora))), JSON.stringify([jedzie[0], stoiTu]));
    await k.clock.runFor(8300);
    for (let i = 0; i < 60 && !(await dymek()).bierne; i++) await klatki();
    await klatki(3);
    const znika = await dymek();
    await klatki(30);
    sprawdz(`${nazwa}, powiadomienie: wraca tą samą drogą i nie da się go już dotknąć`, znika.bierne && (spokojnie ? znika.kryje < 1 : znika.gora > stoiTu.gora) && (await dymek()).tekst === '', JSON.stringify(znika));
    sprawdz(`${nazwa}, okna: konsola bez błędów`, !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await k.close();
  }

  // Przycisk odpowiada od razu. Palec, który zjechał, rezygnuje, a mysz może wrócić.
  const wcisniety = (s, w) => s.evaluate(w => document.querySelector(w).classList.contains('wcisniety'), w);
  const srodek = async (s, w) => { const r = await s.locator(w).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  async function palcem(b, srv) {
    const f = await film(b, srv, {claude: {baza: przyklad()}}), {s, k, palec, klatki, stoi} = f;
    const otwarta = () => s.evaluate(() => !document.getElementById('karta').hidden), nacisk = () => s.evaluate(() => window.scenaTest.test.nacisk());
    await stoi();
    let [x, y] = await srodek(s, '#rentgen');
    await palec.na(x, y);
    const odRazu = await wcisniety(s, '#rentgen');
    await klatki(2);
    await palec.precz();
    const tuzPo = await wcisniety(s, '#rentgen');
    await k.clock.runFor(200);
    sprawdz('przycisk: widać wciśnięcie, zanim palec się podniesie', odRazu && tuzPo && !await wcisniety(s, '#rentgen'), `${odRazu} ${tuzPo}`);

    const wiersz = '#teraz [data-uwaga]';
    [x, y] = await srodek(s, wiersz);
    await palec.na(x, y);
    const zaraz = await wcisniety(s, wiersz);
    await klatki(5);
    const poChwili = await wcisniety(s, wiersz);
    await palec.do(x + 12, y);
    const zjechal = await wcisniety(s, wiersz);
    await palec.precz();
    await klatki(4);
    sprawdz('wiersz listy: czeka chwilę, żeby nie migać przy przewijaniu', !zaraz && poChwili, `${zaraz} ${poChwili}`);
    sprawdz('wiersz listy: odsunięcie palca cofa i nic się nie otwiera', !zjechal && !await otwarta(), `${zjechal} ${await otwarta()}`);
    await palec.na(x, y);
    await palec.precz();
    sprawdz('wiersz listy: szybkie dotknięcie też widać, a karta się otwiera', await s.evaluate(() => document.querySelector('[data-uwaga]').classList.contains('wcisniety')) && await otwarta());
    await klatki(50);
    await f.nacisnij('#panel #wroc');
    await klatki(50);
    await stoi();

    // Część na aucie: kontur po 80 ms, obrót go cofa, puszczenie wybiera dokładnie to, co było zaznaczone.
    const znajdz = (bez = null) => s.evaluate(bez => {
      const r = document.getElementById('plotno').getBoundingClientRect(), t = window.scenaTest.test, dol = document.getElementById('widoki').getBoundingClientRect().y, juz = [];
      const numery = [...document.querySelectorAll('#numery .widac')].map(e => e.getBoundingClientRect()), wolne = (x, y) => numery.every(n => Math.hypot(n.x + 15 - x, n.y + 15 - y) > 30);
      for (let y = 100; y < dol - 10; y += 6) for (let x = 20; x < r.width - 20; x += 6) {
        const c = t.pod(x, y, 'touch');
        if (c.czesc && c.czesc !== bez && wolne(x, y) && document.elementFromPoint(x, y)?.id === 'plotno') juz.push({x, y, ...c});
      }
      return juz[Math.floor(juz.length / 2)];
    }, bez);
    const cel = await znajdz();
    await palec.na(cel.x, cel.y);
    const przed80 = await nacisk();
    await klatki(6);
    const po80 = await nacisk();
    await palec.do(cel.x + 14, cel.y);
    const poObrocie = await nacisk();
    await palec.precz();
    await stoi();
    sprawdz('część na aucie: po 80 ms pod palcem dostaje kontur, a obrót go cofa', !przed80 && !!po80 && !poObrocie && !await otwarta(), JSON.stringify({cel, przed80, po80, poObrocie}));
    const znowu = await znajdz();
    await palec.na(znowu.x, znowu.y);
    await klatki(6);
    const zaznaczone = await nacisk();
    await palec.precz();
    const st = await s.evaluate(() => window.scenaTest.stan());
    sprawdz('część na aucie: puszczenie wybiera to, co było zaznaczone', !!zaznaczone && zaznaczone === znowu.obiekt && st.czesc === znowu.czesc && !await nacisk(), JSON.stringify({znowu, zaznaczone, st}));
    await klatki(50);

    // Część po części: karty się przenikają, a nie jadą.
    const druga = await znajdz(st.czesc);
    if (druga) {
      await palec.na(druga.x, druga.y);
      await palec.precz();
      const l = await ekrany(s);
      sprawdz('część po części: nowa karta stoi od razu, stara na niej gaśnie', l.length === 2 && l[0].panel && l.every(e => !e.x), opis(l));
    } else sprawdz('część po części: jest druga część do dotknięcia', false);
    await klatki(30);
    await f.nacisnij('#panel #wroc');
    await klatki(60);
    await stoi();

    // Numer na aucie rośnie pod palcem. Nad wysokim arkuszem dotknięcie tylko odsłania scenę, więc nic się nie zaznacza.
    [x, y] = await srodek(s, '#numery .widac');
    await palec.na(x, y);
    await klatki(6);
    const numer = await s.evaluate(() => [!!document.querySelector('#numery .wcisniety'), window.scenaTest.test.nacisk()]);
    await klatki(35);
    const zaDlugo = await nacisk();
    await palec.precz();
    sprawdz('numer na aucie: rośnie pod palcem, a po zbyt długim przytrzymaniu maleje', numer[0] && !!numer[1] && !zaDlugo && !await otwarta(), JSON.stringify([numer, zaDlugo]));
    for (let i = 0; i < 2; i++) await s.evaluate(() => document.getElementById('uchwyt').dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowUp', bubbles: true})));
    await klatki(50);
    await palec.na(150, 40);
    await klatki(6);
    sprawdz('wysoki arkusz: pasek sceny nad nim niczego nie zaznacza', !await nacisk());
    await palec.precz();
    sprawdz('przyciski palcem: konsola bez błędów', !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await k.close();
  }
  async function mysza(b, srv) {
    const f = await film(b, srv, {w: 1440, h: 900, claude: {baza: przyklad()}}), {s, k, palec, klatki, stoi} = f;
    await stoi();
    const wlaczone = () => s.getAttribute('#rentgen', 'aria-pressed'), [x, y] = await srodek(s, '#rentgen');
    await palec.na(x, y);
    const a = await wcisniety(s, '#rentgen');
    await palec.do(x - 200, y + 90);
    const c = await wcisniety(s, '#rentgen');
    await palec.do(x + 3, y);
    const d = await wcisniety(s, '#rentgen');
    await palec.precz();
    sprawdz('mysz: zjechanie z przycisku cofa, powrót wciska znowu, puszczenie działa', a && !c && d && await wlaczone() === 'true', `${a} ${c} ${d} ${await wlaczone()}`);
    await palec.na(x, y);
    await palec.do(x - 200, y + 90);
    await palec.precz();
    await k.clock.runFor(200);
    sprawdz('mysz: puszczenie poza przyciskiem nic nie robi', await wlaczone() === 'true' && !await wcisniety(s, '#rentgen'));
    await klatki(2);
    await palec.na(x, y);
    await s.evaluate(([x, y]) => document.dispatchEvent(new PointerEvent('pointermove', {pointerId: 1, pointerType: 'mouse', buttons: 0, clientX: x, clientY: y, bubbles: true})), [x, y]);
    sprawdz('mysz: puszczona poza oknem nie zostawia wciśniętego przycisku', !await wcisniety(s, '#rentgen'));
    await palec.precz();
    await k.close();
  }

  // Ograniczony ruch: nic się nie przesuwa, wszystko się przenika, także obraz auta.
  async function spokojnie(b, srv) {
    const f = await film(b, srv, {spokojnie: true, claude: {baza: przyklad()}}), {s, k, klatki, nacisnij, stoi} = f;
    await stoi();
    await nacisnij('#teraz [data-uwaga]');
    const dawny = await s.evaluate(() => { const d = document.getElementById('dawny'), p = document.getElementById('plotno'); return {szer: d.width === p.width, kryje: getComputedStyle(d).opacity}; });
    const tor = [await ekrany(s)];
    for (let i = 0; i < 4; i++) { await klatki(); tor.push(await ekrany(s)); }
    sprawdz('ograniczony ruch: karta się nie przesuwa, tylko przenika', tor.every(l => l.length === 2 && l.every(e => !e.x)) && maleje(tor.map(l => reszta(l)[0].kryje)) && reszta(tor[4])[0].kryje < .8, tor.map(opis).join(' → '));
    const poKlatce = await s.evaluate(() => { const d = document.getElementById('dawny'); return {gasnie: d.getAnimations().length, styl: d.style.opacity, leci: window.scenaTest.test.orbita().leci}; });
    sprawdz('ograniczony ruch: kamera nie leci, a poprzedni obraz auta gaśnie na nowym', dawny.szer && dawny.kryje === '1' && poKlatce.styl === '' && poKlatce.gasnie === 1 && !poKlatce.leci, JSON.stringify([dawny, poKlatce]));
    await klatki(30);
    sprawdz('ograniczony ruch: po przejściu zostaje jedna karta', (await ekrany(s)).length === 1);
    const skala = await s.evaluate(() => { const b = document.querySelector('#karta .akcje .glowny'); b.classList.add('wcisniety'); const c = getComputedStyle(b); return [c.scale, c.transitionProperty]; });
    sprawdz('ograniczony ruch: wciśnięty przycisk blednie, ale się nie cofa', skala[0] === 'none', JSON.stringify(skala));
    await k.close();
    await okna(b, srv, 'ograniczony ruch', {spokojnie: true});
  }

  // Auto ma być na ekranie także wtedy, gdy panel się rusza. Tu liczą się prawdziwe piksele, a nie położenie elementów.
  async function obraz(b, srv, nazwa, opcje) {
    const k = await b.newContext({viewport: {width: opcje.w ?? 390, height: opcje.h ?? 844}, deviceScaleFactor: opcje.skala ?? 1, hasTouch: !opcje.w, isMobile: !opcje.w, locale: 'pl-PL'});
    await k.clock.install({time: new Date('2026-12-27T10:00:00Z')});
    const {s} = await otworz(b, srv.adres, {kontekst: k, claude: {baza: przyklad()}}), cdp = await k.newCDPSession(s);
    const kolory = async () => {                               // sam garaż bez auta ma ich najwyżej 80
      const {data} = await cdp.send('Page.captureScreenshot', {format: 'png'});
      return s.evaluate(async png => {
        const i = new Image(), r = document.getElementById('scena').getBoundingClientRect(), c = document.createElement('canvas'), wys = innerWidth < 900 ? r.height / 2 : r.height;
        i.src = `data:image/png;base64,${png}`;
        await i.decode();
        const skala = i.width / innerWidth;                    // zrzut bywa w innej skali niż devicePixelRatio
        c.width = 300;
        c.height = 200;
        const p = c.getContext('2d'), rozne = new Set();
        p.drawImage(i, (r.x + r.width * .15) * skala, (r.y + wys * .35) * skala, r.width * .7 * skala, wys * .4 * skala, 0, 0, 300, 200);
        const d = p.getImageData(0, 0, 300, 200).data;
        for (let n = 0; n < d.length; n += 4) rozne.add((d[n] >> 3) << 10 | (d[n + 1] >> 3) << 5 | d[n + 2] >> 3);
        return rozne.size;
      }, data);
    };
    const wynik = {spoczynek: await kolory()};
    await k.clock.pauseAt(await s.evaluate(() => Date.now()) + 50);
    for (const [co, cel] of [['wjazd', '[data-k=dane]'], ['powrót', '#panel #wroc'], ['zakładka', '[data-zakladka=zadania]']]) {
      await s.evaluate(w => document.querySelector(w).click(), cel);
      for (let i = 0; i < 5; i++) await k.clock.runFor(KLATKA);
      wynik[co] = await s.evaluate(() => document.querySelectorAll('.odchodzi').length) === 1 ? await kolory() : 'bez ruchu';
      for (let i = 0; i < 50; i++) await k.clock.runFor(KLATKA);
    }
    sprawdz(`${nazwa}: auto widać w spoczynku i w czasie każdego przejścia`, Object.values(wynik).every(n => n > 200), JSON.stringify(wynik));
    await k.close();
  }

  // Budowanie shadera potrafi zatrzymać obraz na kilka klatek, więc wszystkie mają powstać podczas wczytywania.
  async function shadery(b, srv) {
    const k = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion: 'reduce', locale: 'pl-PL'});
    await k.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype, zbuduj = gl.linkProgram;
      window.shadery = 0;
      gl.linkProgram = function (p) { window.shadery++; return zbuduj.call(this, p); };
    });
    const {s} = await otworz(b, srv.adres, {kontekst: k}), ile = async () => { await spokoj(s); return s.evaluate(() => window.shadery); };
    const wynik = {start: await ile()};
    for (const [co, cel] of [['część', '#lista button'], ['powrót', '#panel #wroc'], ['prześwietlenie', '#rentgen'], ['silnik', '[data-widok=silnik]'], ['spód', '[data-widok=spod]']]) {
      await s.click(cel);
      wynik[co] = await ile();
    }
    sprawdz('shadery: po wczytaniu nie powstaje już żaden', wynik.start > 0 && Object.values(wynik).every(n => n === wynik.start), JSON.stringify(wynik));
    await k.close();
  }

  return {
    karty_obraz: async (b, srv) => { await Promise.all([shadery(b, srv), obraz(b, srv, 'telefon', {}), obraz(b, srv, 'telefon, gęsty ekran', {skala: 3}), obraz(b, srv, 'laptop', {w: 1440, h: 900})]); },
    karty_telefon: (b, srv) => ruch(b, srv, 'telefon', {}),
    karty_laptop: (b, srv) => ruch(b, srv, 'laptop', {w: 1440, h: 900}),
    karty_okna: async (b, srv) => { await okna(b, srv, 'telefon', {}); await okna(b, srv, 'laptop', {w: 1440, h: 900}); },
    karty_dotyk: async (b, srv) => { await palcem(b, srv); await mysza(b, srv); },
    karty_spokojnie: spokojnie,
  };
};
