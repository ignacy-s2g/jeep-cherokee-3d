// Sprawdza stronę w Chromium: node tests/ui.cjs (wszystko) albo node tests/ui.cjs telefon
// Telefon 390 × 844 i laptop 1440 × 900, motyw jasny i ciemny. Części idą równolegle.
const fs = require('fs'), path = require('path'), {spawn} = require('child_process');
const {serwer, przegladarka, otworz, spokoj} = require('./serwer.cjs');
const {przyklad} = require('./przyklad.cjs');

const APP = path.resolve(__dirname, '..', 'app');
const dane = JSON.parse(fs.readFileSync(path.join(APP, 'data/parts.json'), 'utf8'));
const WIDAC = .3;                    // tyle powierzchni części zwróconej do kamery ma być odsłonięte
const ZASLONIETE = {pasek: .04};     // tu także w aucie z góry widać tylko skrawek, między osłonami wentylatorów a silnikiem
const EKRANY = {telefon: {skala: .5}, laptop: {w: 1440, h: 900, skala: .5}};
const obce = [];
let dobre = 0;
const zle = [];
const sprawdz = (nazwa, warunek, wiecej = '') => {
  if (warunek) { dobre++; if (process.env.GADAJ) console.log(`  ok   ${nazwa} ${wiecej}`); }
  else { zle.push(nazwa); console.log(`  ŹLE  ${nazwa} ${wiecej}`); }
};
const stan = s => s.evaluate(() => window.scenaTest.stan());
const naglowek = async s => (await s.textContent('#karta h2')).replace(/\u00a0/g, ' ');

async function dotknij(s, x, y) {      // współrzędne względem sceny
  const r = await s.locator('#plotno').boundingBox();
  if (await s.evaluate(() => navigator.maxTouchPoints > 0)) await s.touchscreen.tap(r.x + x, r.y + y);
  else await s.mouse.click(r.x + x, r.y + y);
  await spokoj(s);
}

async function uklad(s, opis, prog = 4.5) {
  await s.waitForFunction(() => !document.querySelector('.odchodzi'));      // sprawdzamy to, co zostaje, a nie warstwę w trakcie znikania
  const u = await s.evaluate(prog => {
    const widac = e => e.offsetParent !== null && e.getBoundingClientRect().width > 0;
    return {
      szerzej: document.documentElement.scrollWidth - innerWidth,
      wyzej: document.documentElement.scrollHeight - innerHeight,
      // Celem jest pole albo podpis, gdy samo pole jest ukryte. Osiem punktów przeglądu na wąskim telefonie może być węższych.
      male: [...document.querySelectorAll('button, select, summary, label, input:not(label input, [type=file])')].filter(e => widac(e) && !(e.matches('label') && e.control && !/file|radio|checkbox/.test(e.control.type)))
        .map(e => [e.id || e.textContent.trim().slice(0, 24), e.getBoundingClientRect(), e.closest('.postep') ? 36 : 44])
        .filter(([, r, min]) => r.width < min || r.height < 44).map(([n, r]) => `${n} ${r.width | 0}×${r.height | 0}`),
      slabe: [...new Set([...document.querySelectorAll('#panel *, #widoki *, #przybory *, #kolory *, #powiadomienie *')].filter(e => widac(e) && !e.closest('[disabled], .ukryte') && [...e.childNodes].some(w => w.nodeType === 3 && w.data.trim())).map(e => {
        const c = getComputedStyle(e), px = parseFloat(c.fontSize), duzy = px >= 24 || (px >= 18.66 && Number(c.fontWeight) >= 700);
        // Warstwy tła od tekstu w głąb, aż do pierwszej pełnej. Pod szkłem na scenie może być wszystko, więc liczy się gorsze z czerni i bieli.
        const barwa = k => { const [r, g, b, a = 1] = k.match(/[\d.]+/g).map(Number); return [r, g, b, a]; }, warstwy = [];
        for (let x = e; x && x.id !== 'scena' && warstwy.at(-1)?.[3] !== 1; x = x.parentElement)
          warstwy.push(...['::before', null].map(czego => getComputedStyle(x, czego)).filter(w => w.content !== 'none').map(w => barwa(w.backgroundColor)).filter(w => w[3]));
        const naloz = (spod, [r, g, b, a]) => [r, g, b].map((n, i) => n * a + spod[i] * (1 - a));
        const jasnosc = k => k.map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4).reduce((s, n, i) => s + n * [.2126, .7152, .0722][i], 0);
        const k = Math.min(...[[0, 0, 0], [255, 255, 255]].map(spod => {
          const tlo = warstwy.reduceRight(naloz, spod), [a, b] = [naloz(tlo, barwa(c.color)), tlo].map(jasnosc).sort((x, y) => y - x);
          return (a + .05) / (b + .05);
        }));
        return k < (duzy ? prog * 2 / 3 : prog) && `${e.textContent.trim().slice(0, 24)} ${k.toFixed(1)}`;
      }).filter(Boolean))],
      uciete: [...document.querySelectorAll('#panel *, #widoki button, #przybory *, #tytul *, #kolory *, #zakladki *, #powiadomienie *, #metka')].filter(e => widac(e) && !e.matches('[type=file], .ukryte') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')
        .map(e => e.textContent.trim().slice(0, 30) || e.id),
    };
  }, prog);
  sprawdz(`${opis}: strona nie wychodzi na boki`, u.szerzej <= 0, `o ${u.szerzej} px`);
  sprawdz(`${opis}: przewija się tylko panel, nie cała strona`, u.wyzej <= 0, `o ${u.wyzej} px`);
  sprawdz(`${opis}: cele dotyku mają co najmniej 44 px`, !u.male.length, u.male.join(', '));
  sprawdz(`${opis}: tekst jest czytelny na swoim tle`, !u.slabe.length, u.slabe.slice(0, 4).join(' | '));
  sprawdz(`${opis}: tekst się mieści`, !u.uciete.length, u.uciete.join(' | '));
}

// Każda karta: z listy i po dotknięciu części, z kamery ustawionej na część.
async function karty(b, srv, opis, reszta) {
  const {s, bledy, k} = await otworz(b, srv.adres, EKRANY[opis]);
  await uklad(s, opis);
  sprawdz(`${opis}: lista ma ${dane.czesci.length} części`, await s.locator('#lista [data-czesc]').count() === dane.czesci.length);
  const slabo = [], obok = [], dziury = [];
  for (const c of dane.czesci.filter((_, i) => i % 2 === reszta)) {
    await s.click(`#lista [data-czesc="${c.id}"]`);
    await spokoj(s);
    const st = await stan(s);
    sprawdz(`${opis}: ${c.nazwa} z listy`, await naglowek(s) === c.nazwa && st.czesc === c.id && st.widok === c.widok, JSON.stringify(st));
    const w = await s.evaluate(id => window.scenaTest.test.widac(id), c.id);
    if (w.ile < (ZASLONIETE[c.id] ?? WIDAC)) slabo.push(`${c.id} ${(w.ile * 100).toFixed(0)}% ${w.punkt}`);
    const {na} = await s.evaluate(id => window.scenaTest.test.kotwica(id), c.id);
    if (!c.obiekty.includes(na)) obok.push(`${c.id}: ${na}`);
    if (/undefined|null|NaN|\[object/.test(await s.innerText('#karta'))) dziury.push(c.id);
    const m = await s.evaluate(id => {
      const r = document.getElementById('metka').getBoundingClientRect(), p = document.getElementById('scena').getBoundingClientRect(), a = document.getElementById('arkusz').getBoundingClientRect();
      const g = window.scenaTest.test.gdzie(id), k = document.getElementById('przybory').getBoundingClientRect(), n = document.getElementById('widoki').getBoundingClientRect();
      return {
        wSrodku: r.left >= p.left && r.right <= p.right && r.top >= p.top && r.bottom <= (a.left < p.right ? a.top : p.bottom),
        zaslania: g.x > r.left - p.left && g.x < r.right - p.left && g.y > r.top - p.top && g.y < r.bottom - p.top,
        naPrzycisku: r.right > k.left && r.top < k.bottom && r.bottom > k.top || r.bottom > n.top,
      };
    }, c.id);
    sprawdz(`${opis}: metka „${c.nazwa}”`, m.wSrodku && !m.zaslania && !m.naPrzycisku, JSON.stringify(m));
    await s.evaluate(id => { document.getElementById('wroc').click(); window.scenaTest.test.kamera(id); }, c.id);
    await spokoj(s);
    if (c.odslon?.includes('kolo_')) continue;                // hamulce widać dopiero przez przezroczyste koło
    const g = await s.evaluate(id => window.scenaTest.test.gdzie(id), c.id);
    await dotknij(s, g.x, g.y);
    const po = await stan(s);
    sprawdz(`${opis}: ${c.nazwa} po dotknięciu`, po.czesc === c.id, `otwarto ${po.czesc}`);
    if (po.czesc) await s.evaluate(() => document.getElementById('wroc').click());
  }
  sprawdz(`${opis}: część widać z jej kamery`, !slabo.length, slabo.join(', '));
  sprawdz(`${opis}: metka wskazuje odsłonięte miejsce części`, !obok.length, obok.join(', '));
  sprawdz(`${opis}: karty nie mają pustych miejsc`, !dziury.length, dziury.join(', '));
  sprawdz(`${opis}: konsola bez błędów`, !bledy.length, bledy.slice(0, 3).join(' | '));
  await k.close();
}

// Z ustawień początkowych: ile części da się dotknąć bez obracania.
async function przeglad(b, srv, opis, claude) {
  const {s, k} = await otworz(b, srv.adres, {...EKRANY[opis], claude});
  for (const [widok, ile] of [['nadwozie', 5], ['silnik', 15], ['spod', 8]]) {
    await s.click(`#widoki [data-widok=${widok}]`);
    await spokoj(s);
    const kropki = await s.evaluate(() => window.scenaTest.test.kropki());
    sprawdz(`${opis}: ${widok} pokazuje co najmniej ${ile} kropek`, kropki.length >= ile, `${kropki.length}: ${kropki}`);
    let trafione = 0;
    for (const id of kropki) {
      const g = await s.evaluate(i => window.scenaTest.test.gdzie(i), id);
      await dotknij(s, g.x, g.y);
      if ((await stan(s)).czesc === id) trafione++;
      else console.log(`       ${opis}, ${widok}: kropka ${id} otwiera ${(await stan(s)).czesc}`);
      if ((await stan(s)).czesc) await s.click('#panel #wroc');
      await spokoj(s);
    }
    sprawdz(`${opis}: ${widok}, każda kropka otwiera swoją część`, trafione === kropki.length, `${trafione} z ${kropki.length}`);
  }
  await k.close();
}

const osobno = s => s.evaluate(() => document.getElementById('postep').getBoundingClientRect().bottom <= document.getElementById('widoki').getBoundingClientRect().top);

async function drobne(b, srv) {
  // 3. Palec obok części, zamknięta maska, sama nazwa, Escape.
  {
    const {s, k} = await otworz(b, srv.adres);
    const maska = await s.evaluate(() => {
      const t = window.scenaTest.test, r = document.getElementById('plotno').getBoundingClientRect();
      for (let y = 100; y < r.height; y += 6) for (let x = 40; x < r.width - 40; x += 6) if (/^maska/.test(t.pod(x, y).obiekt) && !t.pod(x, y).czesc) return {x, y};
    });
    await dotknij(s, maska.x, maska.y);
    sprawdz('dotknięcie maski otwiera silnik', (await stan(s)).widok === 'silnik');
    const g = await s.evaluate(() => window.scenaTest.test.gdzie('bagnet_oleju'));
    await dotknij(s, g.x - 14, g.y - 8);
    sprawdz('16 px obok uchwytu bagnetu nadal otwiera bagnet', (await stan(s)).czesc === 'bagnet_oleju', JSON.stringify(await stan(s)));
    await s.keyboard.press('Escape');
    await s.focus('#lista [data-czesc=bagnet_oleju]');
    await s.keyboard.press('Enter');
    await spokoj(s);
    await s.keyboard.press('Escape');
    await spokoj(s);
    sprawdz('Escape wraca do listy', await s.isVisible('#lista') && (await stan(s)).czesc === null);
    sprawdz('fokus wraca na część, z której zaczęto', await s.evaluate(() => document.activeElement?.dataset?.czesc) === 'bagnet_oleju');
    await k.close();
  }

  // Spód: auto w górze, kamera pod nim, a po powrocie nad posadzką. Prześwietlenie to osobny przełącznik.
  {
    const {s, k} = await otworz(b, srv.adres);
    const y = () => s.evaluate(() => window.scenaTest.test.poz()[1]);
    await s.click('#widoki [data-widok=spod]');
    await spokoj(s);
    sprawdz('spód: kamera patrzy od dołu', await y() < -1, `y = ${await y()}`);
    await s.click('#rentgen');
    await spokoj(s);
    sprawdz('prześwietlenie nie zmienia widoku', JSON.stringify(await stan(s)) === '{"widok":"spod","rentgen":true,"czesc":null}', JSON.stringify(await stan(s)));
    await s.click('#lista [data-czesc="wal_tylny"]');
    await spokoj(s);
    sprawdz('prześwietlenie: część spod auta zostaje w prześwietleniu', (await stan(s)).rentgen && (await stan(s)).czesc === 'wal_tylny');
    await s.click('#panel #wroc');
    await s.click('#lista [data-czesc="lampa_tyl"]');
    await spokoj(s);
    sprawdz('prześwietlenie: część z blachy je wyłącza', !(await stan(s)).rentgen && await s.getAttribute('#rentgen', 'aria-pressed') === 'false');
    sprawdz('po powrocie ze spodu kamera jest nad posadzką', await y() > 0, `y = ${await y()}`);
    await s.click('#panel #wroc');
    await s.click('#rentgen');
    await s.click('#lista [data-czesc="alternator"]');
    await spokoj(s);
    sprawdz('prześwietlenie z zewnątrz: część silnika bez otwierania maski', (await stan(s)).widok === 'nadwozie' && (await stan(s)).czesc === 'alternator', JSON.stringify(await stan(s)));
    await k.close();
  }

  // 4. Lakier i grill zostają po odświeżeniu.
  {
    const {s, k} = await otworz(b, srv.adres);
    const [start, grill] = await s.evaluate(() => window.scenaTest.test.kolory());
    sprawdz('start: lakier i grill jak na zdjęciach auta', start === '#383648' && grill === start, `${start} ${grill}`);
    await s.click('#lakier');
    await uklad(s, 'okno lakieru');
    await s.click('#probki [aria-label$="kod PR4"]');
    await s.click('label[for=grill]');
    await spokoj(s);
    const [l1, g1] = await s.evaluate(() => window.scenaTest.test.kolory());
    sprawdz('lakier i grill zmieniają się od razu', l1 !== start && g1 !== grill && g1 !== l1, `${start} → ${l1}, grill ${g1}`);
    await s.reload();
    await s.waitForFunction(() => window.scenaTest, null, {timeout: 120000});
    await spokoj(s);
    const [l2, g2] = await s.evaluate(() => window.scenaTest.test.kolory());
    sprawdz('lakier i grill zostają po odświeżeniu', l2 === l1 && g2 === g1, `${l2} ${g2}`);
    for (const [co, zapis, lakier] of [
      ['dawny wygląd domyślny ustępuje zdjęciom', {lakier: 'VB3', grillWKolorze: false}, '#383648'],
      ['ten sam wygląd wybrany świadomie zostaje', {lakier: 'VB3', grillWKolorze: false, v: 2}, '#1c3f8c'],
      ['dawny własny wybór zostaje', {lakier: 'DX8', grillWKolorze: false}, '#0f1012'],
    ]) {
      await s.evaluate(z => localStorage.setItem('jeep.wyglad', JSON.stringify(z)), zapis);
      await s.reload();
      await s.waitForFunction(() => window.scenaTest, null, {timeout: 120000});
      const [l] = await s.evaluate(() => window.scenaTest.test.kolory());
      sprawdz(co, l === lakier, l);
    }
    await k.close();
  }

  // 5. Animacje: są, ale nie przy włączonym ograniczeniu ruchu.
  for (const spokojnie of [true, false]) {
    const {s, k} = await otworz(b, srv.adres, {spokojnie});
    const ile = await s.evaluate(async () => {
      const t = window.scenaTest.test, widziane = new Set();
      document.querySelector('#widoki [data-widok=silnik]').click();
      const koniec = performance.now() + 900;
      while (performance.now() < koniec) { widziane.add(t.poz().map(n => n.toFixed(2)).join()); await new Promise(requestAnimationFrame); }
      return widziane.size;
    });
    sprawdz(spokojnie ? 'ograniczony ruch: kamera przeskakuje' : 'zwykły ruch: kamera leci', spokojnie ? ile <= 2 : ile > 4, `${ile} położeń`);
    await k.close();
  }

  // Podpórka maski: stoi na błotniku, nie zmienia długości w ruchu, a po zamknięciu maski kładzie się tam, gdzie leżała.
  {
    const {s, k} = await otworz(b, srv.adres, {spokojnie: false});
    const tor = await s.evaluate(async () => {
      const t = window.scenaTest.test, tor = [t.podporka()];
      for (const widok of ['silnik', 'nadwozie']) {
        document.querySelector(`#widoki [data-widok=${widok}]`).click();
        const ruch = () => t.orbita().leci || tor.slice(-4).some(p => p[1][1] !== tor.at(-1)[1][1]);
        do { await new Promise(requestAnimationFrame); tor.push(t.podporka()); } while (ruch());
      }
      return tor;
    });
    const daleko = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])) * 1000, [stopa, lezy] = tor[0];
    const wysoko = Math.max(...tor.map(([, koniec]) => koniec[1] - lezy[1])) * 1000;
    sprawdz('podpórka: stopa stoi w miejscu', Math.max(...tor.map(p => daleko(p[0], stopa))) < 1);
    sprawdz('podpórka: pręt ma stałą długość', Math.max(...tor.map(p => Math.abs(daleko(...p) - daleko(stopa, lezy)))) < 1);
    sprawdz('podpórka: podnosi się z maską i wraca na miejsce', wysoko > 300 && daleko(tor.at(-1)[1], lezy) < 1, `${wysoko.toFixed()} mm, ${daleko(tor.at(-1)[1], lezy).toFixed(1)} mm, ${tor.length} klatek`);
    await k.close();
  }

  // Rezonator: karta mówi, że filtra w nim nie ma, i podaje źródło spoza instrukcji.
  {
    const {s, k} = await otworz(b, srv.adres);
    await s.click('#lista [data-czesc="rezonator"]');
    await spokoj(s);
    const tekst = (await s.textContent('#karta')).replace(/\u00a0/g, ' ');
    sprawdz('rezonator: karta odróżnia go od filtra', tekst.includes('Filtra w nim nie ma') && (await stan(s)).widok === 'silnik');
    sprawdz('rezonator: źródłem jest katalog części, nie instrukcja', tekst.includes('Źródło: katalog części') && !/undefined|s\. ?\./.test(tekst));
    await k.close();
  }

  // Motyw zmieniony w trakcie: garaż ciemnieje razem z panelem, bez odświeżania.
  {
    const {s, k} = await otworz(b, srv.adres);
    const jasnosc = async () => {                              // średnia jasność skrawka ściany nad autem
      const png = (await s.screenshot({clip: {x: 8, y: 52, width: 40, height: 20}})).toString('base64');
      return s.evaluate(async d => {
        const i = new Image(), c = document.createElement('canvas'), g = c.getContext('2d');
        i.src = `data:image/png;base64,${d}`;
        await i.decode();
        g.drawImage(i, 0, 0);
        const p = g.getImageData(0, 0, i.width, i.height).data;
        return p.reduce((a, n, j) => j % 4 === 3 ? a : a + n, 0) / (p.length * .75);
      }, png);
    };
    const jasno = await jasnosc();
    await s.emulateMedia({colorScheme: 'dark'});
    await spokoj(s);
    const ciemno = await jasnosc();
    await s.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
    await spokoj(s);
    const znowu = await jasnosc();
    sprawdz('motyw zmienia się bez odświeżania', ciemno < jasno - 80 && Math.abs(znowu - jasno) < 6, [jasno, ciemno, znowu].map(Math.round).join(' → '));

    // Telefon zwolnił pamięć grafiki, np. po długim czasie w tle.
    const utrata = await s.evaluateHandle(() => (document.getElementById('plotno').getContext('webgl2') ?? document.getElementById('plotno').getContext('webgl')).getExtension('WEBGL_lose_context'));
    await utrata.evaluate(u => u.loseContext());
    await s.waitForSelector('#postep.blad', {timeout: 10000});
    sprawdz('utrata grafiki: jest wyjaśnienie, a lista działa', /pamięć grafiki/.test(await s.textContent('#postep-opis')) && await s.isVisible('#lista'));
    await utrata.evaluate(u => u.restoreContext());
    await s.waitForSelector('#postep', {state: 'hidden', timeout: 20000});
    await spokoj(s);
    sprawdz('utrata grafiki: auto wraca', Math.abs(await jasnosc() - znowu) < 6, `${Math.round(await jasnosc())} zamiast ${Math.round(znowu)}`);
    await s.click('#lista [data-czesc="kolo"]');
    await spokoj(s);
    sprawdz('utrata grafiki: części znów się wskazują', (await stan(s)).czesc === 'kolo');
    await k.close();
  }

  // 6. Bez 3D zostaje lista i karty.
  {
    const {s, k} = await otworz(b, srv.adres, {bez3D: true});
    await s.waitForSelector('#postep.blad', {timeout: 30000});
    sprawdz('bez 3D: jest wyjaśnienie', /działają bez niego/.test(await s.textContent('#postep-opis')));
    sprawdz('bez 3D: wyjaśnienie nie zasłania przycisków widoków', await osobno(s), 'nachodzą na siebie');
    await s.click('#lista [data-czesc="plyn_hamulcowy"]');
    sprawdz('bez 3D: karta się otwiera', await naglowek(s) === 'Płyn hamulcowy');
    await s.click('#panel #wroc');
    sprawdz('bez 3D: lista wraca', await s.isVisible('#lista'));
    await k.close();
  }
  for (const [w, h] of [[360, 640], [844, 390], [1440, 900]]) {
    const k = await b.newContext({viewport: {width: w, height: h}}), s = await k.newPage();
    await s.route('**/model/xj.json', () => {});               // model nigdy nie dochodzi
    await s.goto(srv.adres);
    await s.waitForSelector('#lista [data-czesc]');
    sprawdz(`wczytywanie, ${w}×${h}: pasek postępu stoi nad przyciskami widoków`, await s.isVisible('#postep') && await osobno(s), 'nachodzą na siebie');
    await k.close();
  }

  // Limity z planu.
  const json = fs.readFileSync(path.join(APP, 'model/xj.json'));
  const info = JSON.parse(fs.readFileSync(path.join(APP, 'model/info.json')));
  sprawdz('model: do 4 MB i do 350 tys. trójkątów', json.length <= 4e6 && info.trojkaty <= 350000, `${json.length} ${info.trojkaty}`);
  sprawdz('model: pasek postępu zna jego rozmiar', info.bajty === json.length, `${info.bajty} ${json.length}`);

  // Claude podaje tylko znane typy plików: .glb i .bin kończą się błędem 415.
  const pliki = fs.readdirSync(APP, {recursive: true, withFileTypes: true}).filter(p => p.isFile()).map(p => p.name);
  const obcyTyp = pliki.filter(p => !/\.(html|css|js|json|png|woff2|txt)$/.test(p));
  sprawdz('w app/ są tylko pliki, które Claude poda', !obcyTyp.length, obcyTyp.join(', '));
}

// Każdy rodzaj ekranu panelu po kolei, na przykładowych danych. `krok` klika podane miejsca i sprawdza układ.
async function obejdz(s, krok) {
  await s.waitForSelector('#teraz .zadania');
  await krok('uwaga', '#teraz [data-uwaga]');
  await krok('zadania', '[data-zakladka=zadania]');
  await krok('karta zadania', '#zadania [data-zadanie=olej]');
  await krok('zrobione', '#karta .akcje .glowny');
  await krok('po zapisie', '#karta form .glowny');
  await krok('przewodnik', '#zadania [data-zadanie=kontrola]', '#karta .akcje .glowny');
  await krok('pisanie uwagi', '#karta .akcje .drugi');
  await krok('historia', '[data-zakladka=historia]');
  await krok('wpis', '[data-wpis=k1]');
  await krok('dane auta', '[data-zakladka=auto]', '[data-zakladka=auto]', '[data-k=dane]');
  await krok('wyposażenie', '[data-k=zmien-3]');
}

// Scena i karta części w pozostałych rozmiarach i w ciemnym motywie.
const rozmiary = (...lista) => async (b, srv) => {
  for (const [w, h, motyw] of lista) {
    const {s, k, bledy} = await otworz(b, srv.adres, {w, h, motyw, claude: {baza: przyklad()}}), nazwa = `${w}×${h} ${motyw}`;
    await uklad(s, nazwa);
    await s.click('#lista [data-czesc="bagnet_skrzyni"]');
    await spokoj(s);
    await uklad(s, `${nazwa}, karta części`);
    await s.click('#widoki [data-widok=spod]');
    await s.click('#rentgen');
    await spokoj(s);
    await uklad(s, `${nazwa}, spód`);
    sprawdz(`${nazwa}: konsola bez błędów`, !bledy.length, bledy.slice(0, 3).join(' | '));
    await k.close();
  }
};
const rozmiary_a = rozmiary([360, 640, 'light'], [390, 844, 'dark'], [700, 900, 'light']), rozmiary_b = rozmiary([844, 390, 'dark'], [1440, 900, 'dark']);
async function rozmiary_c(b, srv) {
  for (const [w, h, motyw] of [[360, 640, 'dark'], [390, 844, 'light'], [844, 390, 'light'], [1440, 900, 'light'], [1440, 900, 'dark']]) {
    const {s, k} = await otworz(b, srv.adres, {w, h, motyw, bez3D: true, claude: {baza: przyklad()}});
    await obejdz(s, async (opis, ...cele) => { for (const c of cele) await s.click(c); await uklad(s, `${w}×${h} ${motyw}, ${opis}`); });
    await k.close();
  }
}

// Numery z „Teraz” stoją na aucie przy swoich częściach i otwierają to samo zadanie.
async function numery(b, srv) {
  const {s, k, bledy} = await otworz(b, srv.adres, {skala: .5, claude: {baza: przyklad()}});
  const pinezki = () => s.evaluate(() => {
    const p = document.getElementById('scena').getBoundingClientRect(), zajete = ['przybory', 'widoki', 'tytul', 'arkusz'].map(id => document.getElementById(id).getBoundingClientRect());
    return [...document.querySelectorAll('#numery .widac')].map(e => [e, e.getBoundingClientRect()])
      .map(([e, r]) => ({nr: e.textContent.trim(), x: r.x + r.width / 2 - p.x, y: r.y + r.height / 2 - p.y, pod: r.left < p.left || r.right > p.right || r.top < p.top || r.bottom > p.bottom || zajete.some(z => r.right > z.left && r.left < z.right && r.bottom > z.top && r.top < z.bottom)}));
  });
  const lista = await s.locator('#teraz .zadania button').evaluateAll(l => l.map(e => e.querySelector('span').firstChild.data));
  for (const widok of ['nadwozie', 'silnik', 'spod']) {
    await s.click(`#widoki [data-widok=${widok}]`);
    await spokoj(s);
    const p = await pinezki();
    sprawdz(`numery, ${widok}: nie nachodzą na siebie ani na przyciski`, !p.some((x, i) => x.pod || p.slice(i + 1).some(y => Math.hypot(x.x - y.x, x.y - y.y) < 24)), JSON.stringify(p));
    sprawdz(`numery, ${widok}: jest ${widok === 'nadwozie' ? 'komplet' : 'to, co widać w tym widoku'}`, widok === 'nadwozie' ? p.length === 3 : p.length < 3, JSON.stringify(p));
    for (const n of p) {
      await dotknij(s, n.x, n.y);
      const nazwa = await naglowek(s), ma = lista[n.nr - 1].replace(/\u00a0/g, ' ');
      sprawdz(`numery, ${widok}: ${n.nr} otwiera „${ma}”`, nazwa === ma, nazwa);
      if (await s.isVisible('#panel #wroc')) await s.click('#panel #wroc');
      await s.click(`#widoki [data-widok=${widok}]`);
      await spokoj(s);
    }
  }
  sprawdz('numery: konsola bez błędów', !bledy.length, bledy.slice(0, 3).join(' | '));
  await k.close();
}

const ekrany = require('./ekrany.cjs')({sprawdz, stan}), gesty = require('./gesty.cjs')({sprawdz}), arkusz = require('./arkusz.cjs')({sprawdz, uklad}), kartyWRuchu = require('./karty.cjs')({sprawdz}), litery = require('./litery.cjs')({sprawdz, uklad, obejdz});
const kolejno = (...lista) => async (b, srv) => { for (const f of lista) await f(b, srv); };
const ekrany_a = kolejno(ekrany.start, ekrany.przebieg), ekrany_b = ekrany.zrobione, ekrany_c = kolejno(ekrany.dwaokna, ekrany.historia), ekrany_d = kolejno(ekrany.bezzapisu, ekrany.nawigacja);

const CZESCI = {
  telefon: (b, srv) => karty(b, srv, 'telefon', 0), telefon2: (b, srv) => karty(b, srv, 'telefon', 1),
  laptop: (b, srv) => karty(b, srv, 'laptop', 0), laptop2: (b, srv) => karty(b, srv, 'laptop', 1),
  przeglad_telefon: (b, srv) => przeglad(b, srv, 'telefon', {}), przeglad_laptop: (b, srv) => przeglad(b, srv, 'laptop', {baza: przyklad()}), numery,
  drobne, rozmiary_a, rozmiary_b, rozmiary_c, ekrany_a, ekrany_b, ekrany_c, ekrany_d, przewodnik: ekrany.przewodnik, ...gesty, ...arkusz, ...kartyWRuchu, ...litery,
};

async function jedna(nazwa) {
  const srv = await serwer(), b = await przegladarka({adres: srv.adres, obce});
  await CZESCI[nazwa](b, srv);
  sprawdz(`${nazwa}: strona nie łączy się z obcymi adresami`, !obce.length, obce.slice(0, 3).join(' '));
  await b.close();
  srv.zamknij();
  console.log(`${nazwa}: ${dobre} dobrze, ${zle.length} źle`);
  process.exit(zle.length ? 1 : 0);
}

const proces = nazwa => new Promise(ok => spawn(process.execPath, [__filename, nazwa], {stdio: 'inherit'}).on('close', ok));

if (process.argv[2]) jedna(process.argv[2]).catch(e => { console.log(`PRZERWANE ${process.argv[2]}:`, e.message.slice(0, 800)); process.exit(1); });
else {
  const kolejka = Object.keys(CZESCI), kody = [];
  const pracownik = async () => { while (kolejka.length) kody.push(await proces(kolejka.shift())); };
  Promise.all([pracownik(), pracownik(), pracownik(), pracownik()]).then(() => process.exit(kody.some(Boolean) ? 1 : 0));
}
