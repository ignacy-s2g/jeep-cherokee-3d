// Większe litery, większy kontrast i szkło na scenie.
const {otworz, spokoj} = require('./serwer.cjs');
const {przyklad} = require('./przyklad.cjs');
const {film} = require('./gesty.cjs');

module.exports = ({sprawdz, uklad, obejdz}) => {
  const wielkosci = s => s.evaluate(() => Object.fromEntries(['panel', 'scena', 'zakladki'].map(id => [id, Math.round(parseFloat(getComputedStyle(document.getElementById(id)).fontSize) * 10) / 10])));

  // 23 px to koniec zwykłego suwaka „Wielkość tekstu” w iPhonie, 33 px to już „Większy tekst” z „Dostępności”.
  const ekrany = (...lista) => async (b, srv) => {
    for (const [w, h, motyw, px] of lista) {
      const nazwa = `${w}×${h}, litery ${px} px`, o = {w, h, motyw, litery: px, bez3D: true};
      const {s, k} = await otworz(b, srv.adres, {...o, claude: {baza: przyklad()}});
      const l = await wielkosci(s);
      sprawdz(`${nazwa}: panel ma wielkość z ustawień, a scena najwyżej 21 px`, l.panel === px && l.scena === Math.min(21, px), JSON.stringify(l));
      const krok = na => async (opis, ...cele) => {
        for (const c of cele) await (typeof c === 'string' ? na.click(c) : c());
        await uklad(na, `${nazwa}, ${opis}`);
        const ciasne = await na.evaluate(() => [...document.querySelectorAll('#panel input[type=date], #panel input[inputmode], #panel select')].filter(e => e.offsetParent).map(e => {
          const c = getComputedStyle(e), p = document.createElement('canvas').getContext('2d');
          p.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
          const tekst = e.type === 'date' ? '27.12.2026' : e.matches('select') ? e.selectedOptions[0].text : e.placeholder || '187 400', znaczek = e.type === 'date' ? parseFloat(c.fontSize) * 1.3 : 0;
          return [e.id, e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), p.measureText(tekst).width + znaczek];
        }).filter(([, jest, trzeba]) => jest < trzeba).map(([id, jest, trzeba]) => `${id} ${jest | 0} < ${trzeba | 0}`));
        sprawdz(`${nazwa}, ${opis}: data, liczba i wybór mieszczą się w polach`, !ciasne.length, ciasne.join(', '));
      };
      await uklad(s, nazwa);
      await obejdz(s, krok(s));
      await k.close();

      const n = await otworz(b, srv.adres, {...o, claude: {}}), q = krok(n.s);
      await q('zaproszenie');
      await q('kreator: przebieg', '.zaproszenie .glowny');
      await q('kreator: jazda', () => n.s.fill('#start-km', '187400'), '#karta .akcje .glowny');
      await q('kreator: serwisy', '#karta .wybor label:has-text("nie wiem")', '#karta .akcje .glowny');
      await q('kreator: rok serwisu', () => n.s.selectOption('#karta .serwisy select >> nth=0', {index: 2}));
      await q('kreator: wyposażenie', '#karta .akcje .glowny');
      await q('kreator: koniec', '#karta .akcje .glowny');
      await n.k.close();
    }
  };

  // Auto, przyciski na nim, okno „Kolor”, metka części i powiadomienie.
  const scena = (...lista) => async (b, srv) => {
    for (const [w, h, motyw, px] of lista) {
      const nazwa = `${w}×${h}, litery ${px} px`, {s, k, bledy} = await otworz(b, srv.adres, {w, h, motyw, litery: px, claude: {baza: przyklad()}});
      const miejsca = () => s.evaluate(() => Object.fromEntries(['scena', 'tytul', 'przybory', 'widoki', 'kolory', 'metka', 'powiadomienie', 'app'].map(id => { const {left, right, top, bottom, width, height} = document.getElementById(id).getBoundingClientRect(); return [id, {left, right, top, bottom, width, height}]; })));
      const w_ = (a, b) => a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5;
      let m = await miejsca();
      await uklad(s, `${nazwa}, scena`);
      sprawdz(`${nazwa}: tytuł nie wchodzi pod przyciski`, m.tytul.right <= m.przybory.left, JSON.stringify([m.tytul.right, m.przybory.left]));
      sprawdz(`${nazwa}: pasek widoków mieści się na scenie`, w_(m.widoki, m.scena), JSON.stringify(m.widoki));
      const ikony = await s.evaluate(() => [...document.querySelectorAll('#zakladki svg, #wroc svg')].map(e => e.getBoundingClientRect().width).filter(Boolean));
      sprawdz(`${nazwa}: ikony zakładek się nie kurczą`, ikony.every(x => x >= 23.5), ikony.join());
      await s.click('#lakier');
      await s.waitForTimeout(350);
      m = await miejsca();
      await uklad(s, `${nazwa}, okno „Kolor”`);
      sprawdz(`${nazwa}: okno „Kolor” mieści się na ekranie`, w_(m.kolory, m.app), JSON.stringify(m.kolory));
      const duze = await s.evaluate(() => [...document.querySelectorAll('#kolory *, #przybory *, #widoki *, #zakladki *')].filter(e => parseFloat(getComputedStyle(e).fontSize) > 21 * 1.2).map(e => e.textContent.trim().slice(0, 24)));
      sprawdz(`${nazwa}: na scenie i w zakładkach litery rosną najwyżej o jedną czwartą`, !duze.length, duze.join(' | '));
      await s.click('#lakier');
      await s.click('#lista [data-czesc=bagnet_skrzyni]');       // najdłuższa nazwa części
      await spokoj(s);
      m = await miejsca();
      await uklad(s, `${nazwa}, część`);
      sprawdz(`${nazwa}: metka części mieści się na scenie`, m.metka.width > 0 && w_(m.metka, m.scena), JSON.stringify(m.metka));
      await s.evaluate(() => { document.getElementById('wroc').click(); document.querySelector('#teraz [data-zadanie=hamulce]').click(); });
      await s.click('#karta .akcje .glowny');
      await s.click('#karta form .glowny');
      await s.waitForSelector('#powiadomienie button');
      await spokoj(s);
      m = await miejsca();
      await uklad(s, `${nazwa}, powiadomienie`);
      sprawdz(`${nazwa}: powiadomienie zajmuje najwyżej jedną trzecią ekranu`, w_(m.powiadomienie, m.app) && m.powiadomienie.height <= m.app.height / 3, JSON.stringify(m.powiadomienie));
      sprawdz(`${nazwa}: konsola bez błędów`, !bledy.length, bledy.slice(0, 3).join(' | '));
      await k.close();
    }
  };

  // Podpowiedź i tytuł nad arkuszem nie leżą na aucie. Aplikacja Claude i Safari zostawiają stronie mniej wysokości, niż ma ekran iPhone'a.
  async function napisy(b, srv) {
    for (const px of [undefined, 23]) {
      const {s, k} = await otworz(b, srv.adres, {w: 390, h: 844, litery: px, claude: {baza: przyklad()}});
      // Ile z powierzchni liter w widocznym napisie trafia w auto, w procentach. null, gdy napisu nie widać.
      const naAucie = wzor => s.evaluate(w => {
        const e = document.querySelector(w), p = document.getElementById('plotno').getBoundingClientRect(), g = document.createRange();
        if (!e.offsetParent || getComputedStyle(e).opacity === '0') return null;
        g.selectNodeContents(e);
        let ile = 0, auto = 0;
        for (const q of g.getClientRects()) for (let x = q.left + 2; x < q.right; x += 6) for (let y = q.top + q.height * .3; y < q.bottom - q.height * .2; y += 5) { ile++; if (window.scenaTest.test.pod(x - p.left, y - p.top).obiekt) auto++; }
        return Math.round(100 * auto / ile);
      }, wzor);
      const rozmiary = [[430, 932], [430, 780], [390, 844], [390, 745], [390, 700], ...px ? [] : [[390, 650], [390, 592], [375, 667], [375, 560], [360, 640], [700, 900]]];
      const zbierz = async () => {
        const w = [];
        for (const [sz, wy] of rozmiary) { await s.setViewportSize({width: sz, height: wy}); await s.waitForTimeout(400); w.push([`${sz}×${wy}`, await naAucie('#podpowiedz'), await naAucie('h1')]); }
        return w;
      };
      const nazwa = `napisy na scenie, litery ${px ?? 17} px`, przed = await zbierz();
      sprawdz(`${nazwa}: na początku jest sama podpowiedź i nie leży na aucie`, przed.every(([, p, t]) => p !== null && p <= (px ? 8 : 5) && t === null), JSON.stringify(przed));
      await s.setViewportSize({width: 390, height: 844});
      await s.waitForTimeout(400);
      await s.touchscreen.tap(20, 300);
      await s.waitForTimeout(400);
      const po = await zbierz();
      sprawdz(`${nazwa}: po dotknięciu jest tytuł, a w niskim oknie nic`, po.every(([o, p, t]) => p === null && (t === null ? Number(o.split('×')[1]) <= 690 : t <= 5)) && po[2][2] === 0, JSON.stringify(po));
      await k.close();
    }
  }

  const SZKLANE = ['#widoki', '#lakier', '#rentgen'], PELNE = ['#arkusz', '#zakladki', '#kolory'];
  const materialy = s => s.evaluate(lista => Object.fromEntries(lista.map(w => {
    const c = getComputedStyle(document.querySelector(w)), [, , , a = 1] = c.backgroundColor.match(/[\d.]+/g).map(Number);
    return [w, {rozmycie: c.backdropFilter !== 'none', a, cien: c.boxShadow}];
  })), [...SZKLANE, ...PELNE]);

  // Szkło jest tylko na scenie. Kto prosi o większy kontrast albo mniej przezroczystości, dostaje pełne tła.
  async function szklo(b, srv) {
    for (const motyw of ['light', 'dark']) {
      const zwykle = await otworz(b, srv.adres, {motyw, bez3D: true}), z = await materialy(zwykle.s);
      sprawdz(`szkło, ${motyw}: przez przyciski na scenie widać auto`, SZKLANE.every(w => z[w].rozmycie && z[w].a > .5 && z[w].a < .9), JSON.stringify(z['#widoki']));
      sprawdz(`szkło, ${motyw}: panel, zakładki i okno „Kolor” są pełne`, PELNE.every(w => !z[w].rozmycie && z[w].a === 1), JSON.stringify(PELNE.map(w => z[w].a)));
      const cdp = await zwykle.k.newCDPSession(zwykle.s);
      await cdp.send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-transparency', value: 'reduce'}, {name: 'prefers-color-scheme', value: motyw}]});
      const m = await materialy(zwykle.s);
      sprawdz(`mniej przezroczystości, ${motyw}: pełne tła bez rozmycia`, SZKLANE.every(w => !m[w].rozmycie && m[w].a === 1), JSON.stringify(m['#widoki']));
      const wlaczone = await zwykle.s.evaluate(() => { const r = document.getElementById('rentgen'), z = document.createElement('i'); z.style.color = 'var(--zolty)'; r.append(z); r.setAttribute('aria-pressed', 'true'); return [getComputedStyle(r).backgroundColor, getComputedStyle(z).color]; });
      sprawdz(`mniej przezroczystości, ${motyw}: włączone „Prześwietl” dalej jest żółte`, wlaczone[0] === wlaczone[1], wlaczone.join(' i '));
      await zwykle.k.close();

      const kontekst = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, colorScheme: motyw, reducedMotion: 'reduce', contrast: 'more', locale: 'pl-PL'});
      const {s, k} = await otworz(b, srv.adres, {kontekst, motyw, bez3D: true, claude: {baza: przyklad()}}), c = await materialy(s);
      sprawdz(`większy kontrast, ${motyw}: pełne tła bez rozmycia`, SZKLANE.every(w => !c[w].rozmycie && c[w].a === 1), JSON.stringify(c['#widoki']));
      sprawdz(`większy kontrast, ${motyw}: przyciski na scenie mają obwódkę`, SZKLANE.every(w => /inset/.test(c[w].cien)), c['#widoki'].cien);
      await uklad(s, `większy kontrast, ${motyw}`, 7);
      await obejdz(s, async (opis, ...cele) => {
        for (const x of cele) await s.click(x);
        await uklad(s, `większy kontrast, ${motyw}, ${opis}`, 7);
        const bez = await s.evaluate(() => [...document.querySelectorAll('.glowny, .drugi, .czesci button, .wybor span')].filter(e => e.offsetParent && !e.matches(':focus-visible, :disabled') && !/inset/.test(getComputedStyle(e).boxShadow)).map(e => e.textContent.trim().slice(0, 24)));
        sprawdz(`większy kontrast, ${motyw}, ${opis}: przyciski mają obwódkę`, !bez.length, bez.join(' | '));
      });
      await s.keyboard.press('Tab');
      const ramka = await s.evaluate(() => { const c = getComputedStyle(document.activeElement); return document.activeElement.matches(':focus-visible') && parseFloat(c.outlineWidth) >= 3 && c.outlineStyle === 'solid'; });
      sprawdz(`większy kontrast, ${motyw}: ramka wskazania z klawiatury zostaje`, ramka);
      await k.close();
    }
  }

  // Wolne klatki: najpierw znika rozmycie, potem ostrość. Co nie pomogło, wraca.
  async function oszczedzanie(b, srv) {
    const f = await film(b, srv, {skala: 2}), {s, k, nacisnij} = f;
    const jest = () => s.evaluate(() => ({szklo: !document.getElementById('scena').hasAttribute('data-bez-szkla'), ostrosc: window.scenaTest.test.renderer.getPixelRatio()}));
    let ktora = 0;
    const klatki = async (ms, ile = 45) => {                   // auto cały czas jest w ruchu
      for (let i = 0; i < ile; i++) {
        if (ktora++ % 8 === 0) await nacisnij(`#widoki [data-widok=${['silnik', 'nadwozie', 'spod'][ktora % 3]}]`);
        await (ms > 16 ? k.clock.fastForward(ms) : k.clock.runFor(16));
      }
    };
    const co = async () => { const x = await jest(); return `${x.szklo ? 'szkło' : 'bez szkła'}, ${x.ostrosc}`; };
    const historia = [await co()];
    for (const ms of [16, 40, 40, 40, 40]) { await klatki(ms, 46); historia.push(await co()); }
    sprawdz('oszczędzanie: płynny obraz niczego nie zmienia', historia[0] === 'szkło, 2' && historia[1] === 'szkło, 2', historia.join(' → '));
    sprawdz('oszczędzanie: najpierw znika rozmycie', historia[2] === 'bez szkła, 2', historia.join(' → '));
    sprawdz('oszczędzanie: skoro nie pomogło, wraca', historia[3] === 'szkło, 2', historia.join(' → '));
    sprawdz('oszczędzanie: potem spada ostrość', historia[4] === 'szkło, 1.44', historia.join(' → '));
    sprawdz('oszczędzanie: ona też wraca, gdy nie pomogła', historia[5] === 'szkło, 2', historia.join(' → '));
    await f.k.close();
    const g = await film(b, srv, {skala: 2}), stan = () => g.s.evaluate(() => [document.getElementById('scena').hasAttribute('data-bez-szkla'), window.scenaTest.test.renderer.getPixelRatio()].join());
    const lec = async (ms, ile) => { for (let i = 0; i < ile; i++) { if (i % 8 === 0) await g.nacisnij(`#widoki [data-widok=${['silnik', 'nadwozie', 'spod'][i / 8 % 3]}]`); await (ms > 16 ? g.k.clock.fastForward(ms) : g.k.clock.runFor(16)); } };
    await lec(40, 47);
    const zaraz = await stan();
    await lec(16, 140);
    sprawdz('oszczędzanie: gdy brak rozmycia pomógł, ostrość zostaje pełna', zaraz === 'true,2' && await stan() === 'true,2', `${zaraz} → ${await stan()}`);
    await g.k.close();
  }

  return {
    litery_scena: scena([360, 640, 'dark', 33], [844, 390, 'light', 33], [390, 844, 'light', 23]), napisy, szklo, oszczedzanie,
    litery_telefon: ekrany([390, 844, 'light', 23], [390, 844, 'dark', 33]),
    litery_waski: ekrany([360, 640, 'dark', 23], [360, 640, 'light', 33]),
    litery_szeroki: ekrany([844, 390, 'light', 33], [1440, 900, 'dark', 33], [1024, 768, 'light', 23]),
  };
};
