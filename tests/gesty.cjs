// Gesty i ruch. Zegar strony stoi, a test przesuwa go klatka po klatce, więc wynik nie zależy od szybkości komputera.
const {otworz} = require('./serwer.cjs');

const KLATKA = 16;                                             // ms
const blisko = (a, b, e) => Math.abs(a - b) <= e;

async function film(b, srv, {w = 390, h = 844, dotyk = w < 900, spokojnie = false, skala = 1, claude = {}} = {}) {
  const k = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: skala, hasTouch: dotyk, isMobile: dotyk, reducedMotion: spokojnie ? 'reduce' : 'no-preference', locale: 'pl-PL'});
  await k.clock.install({time: new Date('2026-12-27T10:00:00Z')});
  const {s, bledy} = await otworz(b, srv.adres, {kontekst: k, claude});
  await s.evaluate(() => {
    window.dziennik = [];
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel']) addEventListener(n, e => dziennik.push(`${n} ${Math.round(e.clientX)},${Math.round(e.clientY)}`), {capture: true, passive: true});
  });
  // Liczy się tor kamery, nie obraz, więc nie rysujemy klatek: grafika liczona procesorem trwałaby minuty.
  await s.evaluate(() => { window.scenaTest.test.renderer.render = (scena, kamera) => { scena.updateMatrixWorld(); kamera.updateMatrixWorld(); }; });
  await k.clock.pauseAt(await s.evaluate(() => Date.now()) + 50);
  const cdp = await k.newCDPSession(s);
  const klatki = async (n = 1) => { for (let i = 0; i < n; i++) await k.clock.runFor(KLATKA); };
  // Przeglądarka oddaje dotyk stronie z własną klatką, więc czekamy, aż dojdzie właśnie to zdarzenie.
  async function wyslij(f, czego) {
    const ile = await s.evaluate(() => dziennik.length);
    await f();
    for (let i = 0; i < 300; i++) if (await s.evaluate(([ile, czego]) => dziennik.slice(ile).some(x => x.startsWith(czego)), [ile, czego])) return;
    throw new Error(`do strony nie doszło: ${czego}`);
  }
  const gdzie = (x, y) => `${Math.round(x)},${Math.round(y)}`;
  const palce = new Map();
  const wszystkie = () => [...palce].map(([id, [x, y]]) => ({id, x, y}));
  const palec = dotyk ? {
    async na(x, y, id = 0) { palce.set(id, [x, y]); await wyslij(() => cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: wszystkie()}), `pointerdown ${gdzie(x, y)}`); },
    async do(x, y, id = 0) { palce.set(id, [x, y]); await wyslij(() => cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: wszystkie()}), `pointermove ${gdzie(x, y)}`); },
    async precz(id = 0) { const [x, y] = palce.get(id); palce.delete(id); await wyslij(() => cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: [{id, x, y}]}), 'pointerup'); },
  } : {
    async na(x, y) { await s.mouse.move(x, y); await s.mouse.down(); },
    async do(x, y) { await wyslij(() => s.mouse.move(x, y), `pointermove ${gdzie(x, y)}`); },
    async precz() { await s.mouse.up(); },
  };
  // Bez czekania na zdarzenie: gdy przeglądarka zaczyna przewijać listę, strona przestaje dostawać ruchy palca.
  const surowy = async (type, x, y) => { await cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{id: 0, x, y}]}); await s.waitForTimeout(0).catch(() => {}); await s.evaluate(() => 0); };
  const poza = () => s.evaluate(() => window.scenaTest.test.orbita());
  const nacisnij = wzor => s.evaluate(w => document.querySelector(w).click(), wzor);      // s.click czeka na klatki, a zegar stoi
  async function stoi(ile = 400) {
    for (let i = 0; i < ile; i += 10) { if (await s.evaluate(() => window.scenaTest.test.spokoj())) return true; await klatki(10); }
    return false;
  }
  return {s, k, bledy, klatki, palec, surowy, poza, nacisnij, stoi, wyslij};
}

module.exports = ({sprawdz}) => {
  // Punkt sceny (na stronie), pod którym jest auto albo pusty garaż.
  const znajdz = (s, auto) => s.evaluate(auto => {
    const r = document.getElementById('plotno').getBoundingClientRect(), t = window.scenaTest.test;
    const wolne = (x, y) => document.elementFromPoint(r.x + x, r.y + y)?.id === 'plotno';
    let naj = null;
    for (let y = 90; y < r.height - 70; y += 8) for (let x = 24; x < r.width - 24; x += 8) {
      const o = t.pod(x, y), traf = !!o.obiekt;
      if (!wolne(x, y) || auto !== traf || !!o.czesc) continue;
      const d = Math.hypot(x - r.width / 2, y - r.height / 2);
      if (!naj || (auto ? d < naj.d : d > naj.d)) naj = {x: r.x + x, y: r.y + y, d};
    }
    return naj;
  }, auto);

  async function auto(b, srv, opis, opcje) {
    const f = await film(b, srv, opcje), {s, palec, klatki, poza, nacisnij, stoi} = f;
    const naScenie = (x, y) => s.evaluate(([x, y]) => { const r = document.getElementById('plotno').getBoundingClientRect(); return window.scenaTest.test.dotkniete(x - r.x, y - r.y); }, [x, y]);
    const naEkranie = p => s.evaluate(p => { const r = document.getElementById('plotno').getBoundingClientRect(), e = window.scenaTest.test.naEkran(p); return {x: e.x + r.x, y: e.y + r.y}; }, p);
    await stoi();
    const dom = await poza(), a = await znajdz(s, true), pusto = await znajdz(s, false);

    // Obrót 1:1 i najwyżej klatka opóźnienia.
    const punkt = await naScenie(a.x, a.y);
    await palec.na(a.x, a.y);
    await klatki();
    let blad = 0, spozniony = 0, ostatni = 0, przed = await poza();
    for (let i = 1; i <= 10; i++) {
      await palec.do(a.x + 5 * i, a.y);
      await klatki();
      const po = await poza(), e = await naEkranie(punkt);
      ostatni = po.az - przed.az;
      if (!ostatni) spozniony++;
      blad = Math.max(blad, Math.hypot(e.x - a.x - 5 * i, e.y - a.y) / (5 * i));
      przed = po;
    }
    sprawdz(`${opis}: dotknięte miejsce idzie za palcem`, blad < .25, `odchyłka ${(blad * 100).toFixed(0)}% drogi`);
    sprawdz(`${opis}: auto rusza się w tej samej klatce co palec`, !spozniony, `${spozniony} klatek bez ruchu`);

    // Puszczenie: ta sama prędkość, potem coraz wolniej.
    await palec.precz();
    const kroki = [];
    for (let i = 0; i < 12; i++) { await klatki(); const po = await poza(); kroki.push(po.az - przed.az); przed = po; }
    sprawdz(`${opis}: po puszczeniu auto płynie z prędkością palca`, blisko(kroki[0] / ostatni, 1, .15), `${(kroki[0] / ostatni).toFixed(2)} prędkości palca`);
    sprawdz(`${opis}: i zwalnia bez szarpnięć`, kroki.every((x, i) => !i || (x / kroki[i - 1] < 1 && x / kroki[i - 1] > .9)), kroki.map(x => x.toFixed(4)).join(' '));

    // Złapanie w ruchu: staje w miejscu i nie rusza dalej po puszczeniu.
    await palec.na(pusto.x, pusto.y);
    await klatki();
    const zlapane = await poza();
    await klatki(45);
    const trzymane = await poza();
    await palec.precz();
    await klatki(10);
    const puszczone = await poza();
    sprawdz(`${opis}: złapane auto stoi pod palcem`, zlapane.az === trzymane.az && blisko(puszczone.az, trzymane.az, 1e-6), `${zlapane.az} ${trzymane.az} ${puszczone.az}`);

    // Lot do silnika bez przeszkód: wzór do porównania. Potem ten sam lot zawrócony, a na końcu złapany palcem.
    const OSIE = ['az', 'el', 'lr', 'x', 'y', 'z', 'maska', 'podnosnik'];
    const wszystko = async () => { const o = await poza(); return [o.az, o.el, Math.log(o.r), ...o.cel, o.maska, o.podnosnik]; };
    async function nagraj(n) { const w = []; for (let i = 0; i < n; i++) { await klatki(); w.push(await wszystko()); } return w; }
    await nacisnij('#widoki [data-widok=nadwozie]');
    sprawdz(`${opis}: lot do nadwozia się kończy`, await stoi());
    const start = await wszystko();
    await nacisnij('#widoki [data-widok=silnik]');
    const tam = await nagraj(9);
    await nacisnij('#widoki [data-widok=nadwozie]');
    const zpowrotem = await nagraj(60), tor = [start, ...tam, ...zpowrotem];
    const szarpniecia = OSIE.map((n, j) => {
      const droga = Math.max(...tor.map(w => w[j])) - Math.min(...tor.map(w => w[j])), krok = i => tor[i][j] - tor[i - 1][j];
      let naj = 0;
      for (let i = 2; i < tor.length; i++) naj = Math.max(naj, Math.abs(krok(i) - krok(i - 1)));
      return {n, droga, wzgledem: droga > 1e-3 ? naj / droga : 0};
    });
    sprawdz(`${opis}: zawrócony lot nie szarpie`, szarpniecia.every(x => x.wzgledem < .09), szarpniecia.map(x => `${x.n} ${x.wzgledem.toFixed(3)}`).join(', '));
    sprawdz(`${opis}: i wraca dokładnie na miejsce`, await stoi() && (await wszystko()).every((x, j) => blisko(x, start[j], 2e-3)), (await wszystko()).map((x, j) => (x - start[j]).toFixed(4)).join(' '));

    await nacisnij('#widoki [data-widok=silnik]');
    await stoi();
    const silnik = await wszystko();
    await nacisnij('#widoki [data-widok=nadwozie]');
    await stoi();
    await nacisnij('#widoki [data-widok=silnik]');
    await klatki(8);
    await palec.na(pusto.x, pusto.y);
    await klatki();
    const c1 = await poza();
    await klatki(4);
    const c2 = await poza();
    sprawdz(`${opis}: palec zatrzymuje lot`, c1.az === c2.az && c1.el === c2.el && c1.r === c2.r);
    await palec.precz();
    sprawdz(`${opis}: a po dotknięciu pustego miejsca lot trwa dalej`, await stoi() && (await wszystko()).every((x, j) => blisko(x, silnik[j], 2e-3)), (await wszystko()).map((x, j) => (x - silnik[j]).toFixed(4)).join(' '));

    // Opór na dolnej granicy: da się naciągnąć, ale kamera zostaje nad posadzką i wraca.
    await nacisnij('#widoki [data-widok=nadwozie]');
    await stoi();
    await palec.na(a.x, a.y);
    const katy = [];
    for (let i = 1; i <= 16; i++) { await palec.do(a.x, a.y - 8 * i); await klatki(); katy.push((await poza()).el * 180 / Math.PI); }
    const y = (await s.evaluate(() => window.scenaTest.test.poz()))[1], naj = Math.min(...katy);
    sprawdz(`${opis}: granica ugina się miękko`, naj < 1.4 && naj > -2.5 && y > .15, `najniżej ${naj.toFixed(2)}°, kamera ${y.toFixed(2)} m nad posadzką`);
    sprawdz(`${opis}: im dalej, tym większy opór`, Math.abs(katy[15] - katy[14]) < Math.abs(katy[1] - katy[0]) * .6, katy.map(x => x.toFixed(2)).join(' '));
    await palec.precz();
    await stoi();
    sprawdz(`${opis}: po puszczeniu wraca do granicy`, blisko((await poza()).el * 180 / Math.PI, 1.5, .02), `${((await poza()).el * 180 / Math.PI).toFixed(3)}°`);

    // Dotknięcie części w locie działa od razu.
    await nacisnij('#widoki [data-widok=silnik]');
    await klatki(14);
    const cz = await s.evaluate(() => {
      const r = document.getElementById('plotno').getBoundingClientRect(), t = window.scenaTest.test;
      for (let y = 100; y < r.height - 80; y += 8) for (let x = 30; x < r.width - 30; x += 8) {
        const o = t.pod(x, y);
        if (o.czesc && document.elementFromPoint(r.x + x, r.y + y)?.id === 'plotno') return {x: r.x + x, y: r.y + y, id: o.czesc};
      }
    });
    await palec.na(cz.x, cz.y);
    await klatki(2);
    await palec.precz();
    await klatki(2);
    const wybrana = (await s.evaluate(() => window.scenaTest.stan())).czesc;
    sprawdz(`${opis}: część da się wybrać w trakcie lotu`, wybrana === cz.id, `${wybrana} zamiast ${cz.id}`);
    sprawdz(`${opis}: lot do części się kończy`, await stoi());
    sprawdz(`${opis}: konsola bez błędów`, !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await f.k.close();
    return dom;
  }

  async function dwaPalce(b, srv) {
    const f = await film(b, srv), {s, palec, klatki, poza, stoi} = f;
    await stoi();
    const r = await s.evaluate(() => { const r = document.getElementById('plotno').getBoundingClientRect(), t = window.scenaTest.test, e = t.naEkran(t.orbita().cel); return {x: r.x + e.x, y: r.y + e.y}; });
    const r0 = (await poza()).r;
    await palec.na(r.x - 50, r.y);
    await palec.na(r.x + 50, r.y, 1);
    for (let i = 1; i <= 5; i++) { await palec.do(r.x - 50 - 5 * i, r.y); await palec.do(r.x + 50 + 5 * i, r.y, 1); await klatki(); }
    const p = await poza();
    sprawdz('szczypanie: auto rośnie razem z odstępem palców', blisko(p.r / r0, 100 / 150, .01), `${(p.r / r0).toFixed(3)} zamiast ${(100 / 150).toFixed(3)}`);
    for (let i = 1; i <= 10; i++) { await palec.do(r.x - 75 - 9 * i, r.y); await palec.do(r.x + 75 + 9 * i, r.y, 1); await klatki(); }
    const blisko0 = (await poza()).r / r0;
    sprawdz('szczypanie: na granicy opór', blisko0 < .45 && blisko0 > .45 * Math.exp(-.16), blisko0.toFixed(3));
    await palec.precz(1);
    await klatki(3);
    const po1 = await poza();
    sprawdz('szczypanie: podniesienie jednego palca nic nie szarpie', blisko(po1.r / r0, blisko0, 1e-6), `${po1.r / r0} ${blisko0}`);
    await palec.do(r.x - 125, r.y);
    await klatki();
    sprawdz('szczypanie: palec, który został, obraca auto', (await poza()).az !== po1.az);
    await palec.precz();
    await stoi();
    sprawdz('szczypanie: po puszczeniu odległość wraca do granicy', blisko((await poza()).r / r0, .45, .002), ((await poza()).r / r0).toFixed(3));
    sprawdz('szczypanie: żadna karta się nie otworzyła', (await s.evaluate(() => window.scenaTest.stan())).czesc === null);
    sprawdz('szczypanie: strona się nie powiększa', await s.evaluate(() => visualViewport.scale) === 1);
    await f.k.close();
  }

  async function kolko(b, srv) {
    const f = await film(b, srv, {w: 1440, h: 900}), {s, klatki, poza, stoi, wyslij} = f;
    await stoi();
    const r0 = (await poza()).r;
    await s.mouse.move(500, 450);
    await wyslij(() => s.mouse.wheel(0, 200), 'wheel');
    await klatki(2);
    const w = (await poza()).r / r0;
    sprawdz('kółko: auto oddala się płynnie, nie skokiem', w > 1 && w < 1.2, w.toFixed(3));
    await stoi();
    sprawdz('kółko: dwa ząbki to około ćwierć odległości', blisko((await poza()).r / r0, Math.exp(.24), .01), ((await poza()).r / r0).toFixed(3));
    for (let i = 0; i < 12; i++) await wyslij(() => s.mouse.wheel(0, -300), 'wheel');
    await stoi();
    sprawdz('kółko: nie wjeżdża do środka auta', blisko((await poza()).r / r0, .45, .002), ((await poza()).r / r0).toFixed(3));
    sprawdz('kółko: strona się nie przewija', await s.evaluate(() => scrollY === 0 && document.getElementById('panel').scrollTop === 0));
    await f.k.close();
  }

  async function bezRuchu(b, srv) {
    const f = await film(b, srv, {spokojnie: true}), {s, palec, klatki, poza, nacisnij, stoi} = f;
    await stoi();
    const a = await znajdz(s, true);
    await palec.na(a.x, a.y);
    for (let i = 1; i <= 6; i++) { await palec.do(a.x + 8 * i, a.y); await klatki(); }
    const p = await poza();
    await palec.precz();
    await klatki(5);
    sprawdz('mniej ruchu: auto idzie za palcem, ale nie płynie dalej', (await poza()).az === p.az);
    await nacisnij('#widoki [data-widok=spod]');
    await klatki();
    const q = await poza();
    await klatki(5);
    sprawdz('mniej ruchu: kamera nie leci, tylko zmienia miejsce', JSON.stringify(q) === JSON.stringify(await poza()) && q.podnosnik === 1);
    await f.k.close();
  }

  return {
    gesty_telefon: (b, srv) => auto(b, srv, 'gesty, telefon', {}),
    gesty_laptop: (b, srv) => auto(b, srv, 'gesty, laptop', {w: 1440, h: 900}),
    gesty_inne: async (b, srv) => { await dwaPalce(b, srv); await kolko(b, srv); await bezRuchu(b, srv); },
  };
};
Object.assign(module.exports, {KLATKA, blisko, film});
