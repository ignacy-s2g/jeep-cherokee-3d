// Sprawdza stronę w Chromium: node tests/ui.cjs (wszystko) albo node tests/ui.cjs telefon
// Telefon 390 × 844 i laptop 1440 × 900, motyw jasny i ciemny. Części idą równolegle.
const fs = require('fs'), path = require('path'), {spawn} = require('child_process');
const {serwer, przegladarka, otworz, spokoj} = require('./serwer.cjs');

const APP = path.resolve(__dirname, '..', 'app');
const dane = JSON.parse(fs.readFileSync(path.join(APP, 'data/parts.json'), 'utf8'));
const WIDAC = .3;                    // tyle powierzchni części zwróconej do kamery ma być odsłonięte
const EKRANY = {telefon: {skala: .5}, laptop: {w: 1440, h: 900, skala: .5}};
const obce = [];
let dobre = 0;
const zle = [];
const sprawdz = (nazwa, warunek, wiecej = '') => {
  if (warunek) dobre++;
  else { zle.push(nazwa); console.log(`  ŹLE  ${nazwa} ${wiecej}`); }
};
const stan = s => s.evaluate(() => window.scenaTest.stan());
const naglowek = s => s.textContent('#karta h2');

async function dotknij(s, x, y) {      // współrzędne względem sceny
  const r = await s.locator('#plotno').boundingBox();
  if (await s.evaluate(() => navigator.maxTouchPoints > 0)) await s.touchscreen.tap(r.x + x, r.y + y);
  else await s.mouse.click(r.x + x, r.y + y);
  await spokoj(s);
}

async function uklad(s, opis) {
  const u = await s.evaluate(() => {
    const widac = e => e.offsetParent !== null && e.getBoundingClientRect().width > 0;
    return {
      szerzej: document.documentElement.scrollWidth - innerWidth,
      male: [...document.querySelectorAll('button, label, input:not(label input)')].filter(widac)
        .map(e => [e.id || e.textContent.trim().slice(0, 24), e.getBoundingClientRect()])
        .filter(([, r]) => r.width < 44 || r.height < 44).map(([n, r]) => `${n} ${r.width | 0}×${r.height | 0}`),
      uciete: [...document.querySelectorAll('#panel *, #widoki button')].filter(e => widac(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')
        .map(e => e.textContent.trim().slice(0, 30)),
    };
  });
  sprawdz(`${opis}: strona nie wychodzi na boki`, u.szerzej <= 0, `o ${u.szerzej} px`);
  sprawdz(`${opis}: cele dotyku mają co najmniej 44 px`, !u.male.length, u.male.join(', '));
  sprawdz(`${opis}: tekst się mieści`, !u.uciete.length, u.uciete.join(' | '));
}

// Każda karta: z listy i po dotknięciu części, z kamery ustawionej na część.
async function karty(b, srv, opis, reszta) {
  const {s, bledy, k} = await otworz(b, srv.adres, EKRANY[opis]);
  await uklad(s, opis);
  sprawdz(`${opis}: lista ma ${dane.czesci.length} części`, await s.locator('#lista [data-czesc]').count() === dane.czesci.length);
  const slabo = [], dziury = [];
  for (const c of dane.czesci.filter((_, i) => i % 2 === reszta)) {
    await s.click(`#lista [data-czesc="${c.id}"]`);
    await spokoj(s);
    const st = await stan(s);
    sprawdz(`${opis}: ${c.nazwa} z listy`, await naglowek(s) === c.nazwa && st.czesc === c.id && st.widok === c.widok, JSON.stringify(st));
    const w = await s.evaluate(id => window.scenaTest.test.widac(id), c.id);
    if (w.ile < WIDAC) slabo.push(`${c.id} ${(w.ile * 100).toFixed(0)}% ${w.punkt}`);
    if (/undefined|null|NaN|\[object/.test(await s.innerText('#karta'))) dziury.push(c.id);
    const m = await s.evaluate(id => {
      const r = document.getElementById('metka').getBoundingClientRect(), p = document.getElementById('scena').getBoundingClientRect();
      const g = window.scenaTest.test.gdzie(id), k = document.getElementById('lakier').getBoundingClientRect();
      return {
        wSrodku: r.left >= p.left && r.right <= p.right && r.top >= p.top && r.bottom <= p.bottom,
        zaslania: g.x > r.left - p.left && g.x < r.right - p.left && g.y > r.top - p.top && g.y < r.bottom - p.top,
        naPrzycisku: r.right > k.left && r.top < k.bottom && r.bottom > k.top,
      };
    }, c.id);
    sprawdz(`${opis}: metka „${c.nazwa}”`, m.wSrodku && !m.zaslania && !m.naPrzycisku, JSON.stringify(m));
    await s.evaluate(id => { document.getElementById('wroc').click(); window.scenaTest.test.kamera(id); }, c.id);
    await spokoj(s);
    const g = await s.evaluate(id => window.scenaTest.test.gdzie(id), c.id);
    await dotknij(s, g.x, g.y);
    const po = await stan(s);
    sprawdz(`${opis}: ${c.nazwa} po dotknięciu`, po.czesc === c.id, `otwarto ${po.czesc}`);
    if (po.czesc) await s.evaluate(() => document.getElementById('wroc').click());
  }
  sprawdz(`${opis}: część widać z jej kamery`, !slabo.length, slabo.join(', '));
  sprawdz(`${opis}: karty nie mają pustych miejsc`, !dziury.length, dziury.join(', '));
  sprawdz(`${opis}: konsola bez błędów`, !bledy.length, bledy.slice(0, 3).join(' | '));
  await k.close();
}

// Z ustawień początkowych: ile części da się dotknąć bez obracania.
async function przeglad(b, srv, opis) {
  const {s, k} = await otworz(b, srv.adres, EKRANY[opis]);
  for (const [widok, ile] of [['nadwozie', 5], ['silnik', 15]]) {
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
      if ((await stan(s)).czesc) await s.click('#wroc');
      await spokoj(s);
    }
    sprawdz(`${opis}: ${widok}, każda kropka otwiera swoją część`, trafione === kropki.length, `${trafione} z ${kropki.length}`);
  }
  await k.close();
}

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
    await spokoj(s);
    sprawdz('Escape wraca do listy', await s.isVisible('#lista') && (await stan(s)).czesc === null);
    sprawdz('fokus wraca na część, z której zaczęto', await s.evaluate(() => document.activeElement?.dataset?.czesc) === 'bagnet_oleju');
    await k.close();
  }

  // 4. Lakier i grill zostają po odświeżeniu.
  {
    const {s, k} = await otworz(b, srv.adres);
    const [start, grill] = await s.evaluate(() => window.scenaTest.test.kolory());
    sprawdz('start: grill nie jest w kolorze auta', start !== grill);
    await s.click('#lakier');
    await uklad(s, 'okno lakieru');
    await s.click('#probki [aria-label$="kod PR4"]');
    await s.click('label[for=grill]');
    await spokoj(s);
    const [l1, g1] = await s.evaluate(() => window.scenaTest.test.kolory());
    sprawdz('lakier i grill zmieniają się od razu', l1 !== start && g1 === l1, `${start} → ${l1}, grill ${g1}`);
    await s.reload();
    await s.waitForFunction(() => window.scenaTest, null, {timeout: 120000});
    await spokoj(s);
    const [l2, g2] = await s.evaluate(() => window.scenaTest.test.kolory());
    sprawdz('lakier i grill zostają po odświeżeniu', l2 === l1 && g2 === g1, `${l2} ${g2}`);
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

  // 6. Bez 3D zostaje lista i karty.
  {
    const {s, k} = await otworz(b, srv.adres, {bez3D: true});
    await s.waitForSelector('#postep.blad', {timeout: 30000});
    sprawdz('bez 3D: jest wyjaśnienie', /Lista części działa/.test(await s.textContent('#postep-opis')));
    await s.click('#lista [data-czesc="plyn_hamulcowy"]');
    sprawdz('bez 3D: karta się otwiera', await naglowek(s) === 'Płyn hamulcowy');
    await s.click('#wroc');
    sprawdz('bez 3D: lista wraca', await s.isVisible('#lista'));
    await k.close();
  }

  // Limity z planu.
  const glb = fs.readFileSync(path.join(APP, '../model/xj.glb')), json = fs.readFileSync(path.join(APP, 'model/xj.json'));
  const info = JSON.parse(fs.readFileSync(path.join(APP, 'model/info.json')));
  sprawdz('model: do 3 MB i do 150 tys. trójkątów', glb.length <= 3e6 && info.trojkaty <= 150000, `${glb.length} ${info.trojkaty}`);
  sprawdz('model na stronie to ten sam model', info.bajty === json.length && Buffer.from(JSON.parse(json).glb, 'base64').equals(glb));

  // Claude podaje tylko znane typy plików: .glb i .bin kończą się błędem 415.
  const pliki = fs.readdirSync(APP, {recursive: true, withFileTypes: true}).filter(p => p.isFile()).map(p => p.name);
  const obcyTyp = pliki.filter(p => !/\.(html|css|js|json|png|woff2|txt)$/.test(p));
  sprawdz('w app/ są tylko pliki, które Claude poda', !obcyTyp.length, obcyTyp.join(', '));
}

// Pozostałe rozmiary i ciemny motyw.
async function rozmiary(b, srv) {
  for (const [w, h, motyw] of [[360, 640, 'light'], [390, 844, 'dark'], [700, 900, 'light'], [844, 390, 'dark'], [1440, 900, 'dark']]) {
    const {s, k, bledy} = await otworz(b, srv.adres, {w, h, motyw});
    await uklad(s, `${w}×${h} ${motyw}`);
    await s.click('#lista [data-czesc="bagnet_skrzyni"]');
    await spokoj(s);
    await uklad(s, `${w}×${h} ${motyw}, karta`);
    await s.click('#widoki [data-widok=przeswietlenie]');
    await spokoj(s);
    sprawdz(`${w}×${h} ${motyw}: konsola bez błędów`, !bledy.length, bledy.slice(0, 3).join(' | '));
    await k.close();
  }
}

const CZESCI = {
  telefon: (b, srv) => karty(b, srv, 'telefon', 0), telefon2: (b, srv) => karty(b, srv, 'telefon', 1),
  laptop: (b, srv) => karty(b, srv, 'laptop', 0), laptop2: (b, srv) => karty(b, srv, 'laptop', 1),
  przeglad: async (b, srv) => { await przeglad(b, srv, 'telefon'); await przeglad(b, srv, 'laptop'); },
  drobne, rozmiary,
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
