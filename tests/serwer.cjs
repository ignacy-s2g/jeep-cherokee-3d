// Mały serwer plików z katalogu app/ i przeglądarka do testów strony.
const http = require('http'), fs = require('fs'), path = require('path');
const {chromium} = require('playwright');
const udawanyClaude = require('./udawany-claude.js');

const APP = path.resolve(__dirname, '..', 'app');
const TYPY = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2'};

const PIKSEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

function serwer() {
  const s = http.createServer((zapytanie, odp) => {
    let u = decodeURIComponent(zapytanie.url.split('?')[0]);
    if (u.endsWith('/')) u += 'index.html';
    if (u.startsWith('/_blob/')) { odp.writeHead(200, {'content-type': 'image/png'}).end(PIKSEL); return; }   // zdjęcie dodane przez stronę
    const plik = path.join(APP, path.normalize(u));
    if (!plik.startsWith(APP + path.sep)) { odp.writeHead(403).end(); return; }
    fs.readFile(plik, (blad, tresc) => {
      if (blad) { odp.writeHead(404).end(); return; }
      odp.writeHead(200, {'content-type': TYPY[path.extname(plik)] || 'application/octet-stream'}).end(tresc);
    });
  });
  return new Promise(ok => s.listen(0, () => ok({adres: `http://localhost:${s.address().port}/`, zamknij: () => s.close()})));
}

// Grafika liczona procesorem: wolna, ale taka sama na każdym komputerze.
async function przegladarka({adres, obce} = {}) {
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  if (!obce) return b;
  const nowy = b.newContext.bind(b);
  b.newContext = async o => {                                  // zapisuje każde połączenie z obcym adresem
    const k = await nowy(o);
    k.on('request', z => { if (!z.url().startsWith(adres) && !/^(blob|data):/.test(z.url())) obce.push(z.url()); });
    return k;
  };
  return b;
}

async function otworz(b, adres, {w = 390, h = 844, motyw = 'light', dotyk = w < 900, spokojnie = true, skala = 1, bez3D = false, litery, kontekst, claude = {}} = {}) {
  const k = kontekst ?? await b.newContext({
    viewport: {width: w, height: h}, deviceScaleFactor: skala, hasTouch: dotyk, isMobile: dotyk,
    colorScheme: motyw, reducedMotion: spokojnie ? 'reduce' : 'no-preference', locale: 'pl-PL',
  });
  // Większe litery w ustawieniach telefonu albo przeglądarki to większa czcionka elementu html, zanim strona ruszy.
  if (litery) await k.route('**/css/app.css', async r => {
    const o = await r.fetch();
    await r.fulfill({response: o, body: `${await o.text()}\nhtml{font-size:${litery}px!important}`});
  });
  const s = await k.newPage(), bledy = [];
  s.on('console', m => { if (m.type() === 'error') bledy.push(m.text()); });
  s.on('pageerror', e => bledy.push(e.message));
  s.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) bledy.push(`${r.status()} ${r.url()}`); });
  if (claude) await s.addInitScript(udawanyClaude, claude);
  if (bez3D) await s.addInitScript(() => {
    const zwykly = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (typ, ...reszta) { return /webgl/.test(typ) ? null : zwykly.call(this, typ, ...reszta); };
  });
  await s.goto(adres);
  if (!bez3D) {
    await s.waitForFunction(() => window.scenaTest, null, {timeout: 120000});
    await spokoj(s);
  }
  return {s, k, bledy};
}
const spokoj = async s => {
  await s.waitForTimeout(60);                                  // żeby kliknięcie zdążyło ruszyć scenę
  await s.waitForFunction(() => window.scenaTest.test.spokoj(), null, {timeout: 120000});
};

module.exports = {serwer, przegladarka, otworz, spokoj};
