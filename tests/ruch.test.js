import test from 'node:test';
import assert from 'node:assert/strict';
import {ZWALNIANIE, dokad, opor, stworzOs, stworzPetle, stworzSlad} from '../app/js/ruch.js';

const jedz = (os, ms, dt = 1000 / 60) => { for (let t = 0; t < ms - 1e-9; t += dt) os.krok(Math.min(dt, ms - t)); return os; };
const blisko = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} zamiast ${b}`);

test('sprężyna: ten sam tor przy 60, 120 i nierównych klatkach', () => {
  for (const tlumienie of [1, .8]) {
    const [a, b, c] = [1000 / 60, 1000 / 120, 0].map(dt => {
      const os = stworzOs(0);
      os.lec(100, 500, tlumienie, .3);
      if (dt) jedz(os, 200, dt); else for (const k of [3, 40, 17, 90, 1, 49]) os.krok(k);
      return os;
    });
    blisko(a.x, b.x); blisko(a.x, c.x); blisko(a.v, b.v); blisko(a.v, c.v);
  }
});

test('sprężyna bez odbicia nie przeskakuje celu i dochodzi w czasie zbliżonym do odpowiedzi', () => {
  const os = stworzOs(0);
  os.lec(1, 500);
  let naj = 0;
  for (let t = 0; t < 1500; t += 8) { os.krok(8); naj = Math.max(naj, os.x); }
  assert.ok(naj <= 1);
  const po = stworzOs(0);
  po.lec(1, 500);
  jedz(po, 500);
  assert.ok(po.x > .98, `po 500 ms: ${po.x}`);
  jedz(po, 1500);
  assert.equal(po.x, 1);
  assert.ok(po.stoi);
});

test('sprężyna po rzucie odbija najwyżej lekko', () => {
  const os = stworzOs(0);
  os.lec(100, 300, .8, 1);
  let naj = 0;
  for (let t = 0; t < 1500; t += 8) { os.krok(8); naj = Math.max(naj, os.x); }
  assert.ok(naj > 100 && naj < 108, `najdalej ${naj}`);
  assert.equal(os.x, 100);
});

test('zmiana celu w locie: to samo miejsce i ta sama prędkość', () => {
  const os = stworzOs(0);
  os.lec(100, 500);
  jedz(os, 120);
  const {x, v} = os;
  assert.ok(v > 0);
  os.lec(-50, 500);
  assert.equal(os.x, x);
  assert.equal(os.v, v);
  os.krok(1);
  blisko(os.x, x + v, .02);                       // przez pierwszą milisekundę płynie jeszcze dawną prędkością
  jedz(os, 3000);
  assert.equal(os.x, -50);
});

test('puszczenie palca: auto płynie z jego prędkością i zwalnia jak przewijana lista', () => {
  const os = stworzOs(0, {prog: .01});
  os.zlap(); os.ciagnij(10); os.pusc(1);
  assert.equal(os.x, 10);
  os.krok(1);
  blisko(os.x, 11, .01);
  jedz(os, 5000);
  assert.ok(os.stoi);
  blisko(os.x, dokad(10, 1, ZWALNIANIE), 1.2);
});

test('ślizg nie wypada za granicę na stałe', () => {
  const os = stworzOs(0, {min: -50, max: 50, luz: 40});
  os.zlap(); os.pusc(2);
  let naj = 0, ost = 0, skok = 0;
  for (let t = 0; t < 3000; t += 16) { os.krok(16); naj = Math.max(naj, os.x); skok = Math.max(skok, Math.abs(os.x - ost)); ost = os.x; }
  assert.equal(os.x, 50);
  assert.ok(naj > 50 && naj < 100, `najdalej ${naj}`);
  assert.ok(skok < 2 * 16 + 1e-9, `największy krok ${skok}`);
});

test('opór: rośnie, ale nigdy nie puszcza dalej niż wychylenie', () => {
  let ost = 0;
  for (const o of [1, 10, 100, 1000, 1e6]) { const y = opor(o, 40); assert.ok(y > ost && y < 40); ost = y; }
  assert.equal(opor(-10, 40), -opor(10, 40));
  assert.ok(opor(1, 40) > .5);
});

test('złapanie w połowie powrotu zza granicy nie daje skoku', () => {
  const os = stworzOs(0, {min: 0, max: 100, luz: 40});
  os.zlap(); os.ciagnij(150);
  assert.ok(os.x > 100 && os.x < 140);
  os.pusc(0);
  jedz(os, 90);
  const x = os.x;
  assert.ok(x > 100);
  os.zlap();
  assert.equal(os.v, 0);
  os.ciagnij(0);
  blisko(os.x, x, 1e-6);
  os.ciagnij(-60);
  assert.ok(os.x < 100);
});

test('palec trzyma: nic nie rusza się samo', () => {
  const os = stworzOs(0);
  os.lec(100, 500);
  jedz(os, 100);
  os.zlap();
  const x = os.x;
  assert.equal(os.krok(500), false);
  assert.equal(os.x, x);
  assert.ok(os.trzymane && os.stoi);
});

test('prędkość palca: z ostatnich 100 ms, zero po zatrzymaniu', () => {
  const s = stworzSlad();
  s.od(0, 0, 0);
  for (let t = 16; t <= 320; t += 16) s.dodaj(t < 200 ? 0 : (t - 200) * 2, t, t);
  blisko(s.predkosc(330).x, 2, .05);
  blisko(s.predkosc(330).y, 1, 1e-9);
  assert.deepEqual(s.predkosc(500), {x: 0, y: 0});
  s.od(5, 5, 600);
  assert.deepEqual(s.predkosc(601), {x: 0, y: 0});
});

test('zmiana rozmiaru ekranu w locie przesuwa rzecz razem z celem', () => {
  const a = stworzOs(0), b = stworzOs(0);
  for (const os of [a, b]) { os.lec(100, 500); jedz(os, 120); }
  b.przesun(30);
  jedz(a, 100); jedz(b, 100);
  blisko(b.x, a.x + 30);
  blisko(b.v, a.v);
  jedz(b, 3000);
  assert.equal(b.x, 130);
});

test('palec, który rusza rzecz w locie, najpierw ją łapie', () => {
  const os = stworzOs(0);
  os.lec(100, 500);
  jedz(os, 100);
  const x = os.x;
  os.ciagnij(5);
  blisko(os.x, x + 5);
  assert.ok(os.trzymane);
});

test('ślizg przez granicę: ten sam tor przy 60 i 120 klatkach', () => {
  const [a, b] = [1000 / 60, 1000 / 120].map(dt => {
    const os = stworzOs(0, {min: -50, max: 50, luz: 40});
    os.zlap(); os.pusc(1.3);
    return jedz(os, 100, dt);
  });
  assert.ok(a.x > 50);
  blisko(a.x, b.x); blisko(a.v, b.v);
});

// Udawane klatki: każda zamówiona funkcja czeka na `klatka(t)`.
function klatki() {
  const zamowione = [];
  globalThis.requestAnimationFrame = f => zamowione.push(f);
  return {klatka: t => zamowione.splice(0).forEach(f => f(t)), get ile() { return zamowione.length; }};
}

test('pętla: arkusz liczy się przed sceną i budzi ją w tej samej klatce', () => {
  const k = klatki(), kolej = [];
  const scena = stworzPetle(1, () => { kolej.push('scena'); return false; });
  const arkusz = stworzPetle(0, () => { kolej.push('arkusz'); scena.rusz(); return false; });
  scena.rusz();
  arkusz.rusz();
  assert.equal(k.ile, 1, 'jedna klatka na oboje');
  k.klatka(16);
  assert.deepEqual(kolej, ['arkusz', 'scena']);
  assert.equal(k.ile, 0, 'nic się nie rusza, więc następnej klatki nie ma');
  arkusz.rusz();
  k.klatka(32);
  assert.deepEqual(kolej, ['arkusz', 'scena', 'arkusz', 'scena']);
});

test('pętla: podaje czas od poprzedniej klatki i zatrzymuje się, gdy krok skończył', () => {
  const k = klatki(), czasy = [];
  let zostalo = 4;
  const p = stworzPetle(0, (dt, t) => { czasy.push([dt, t]); return --zostalo > 0; });
  p.rusz();
  p.rusz();
  assert.ok(p.czeka);
  for (const t of [1000, 1008, 1020, 1520]) k.klatka(t);
  assert.deepEqual(czasy.map(c => c[1]), [1000, 1008, 1020, 1520]);
  blisko(czasy[0][0], 1000 / 60);
  assert.deepEqual(czasy.slice(1).map(c => c[0]), [8, 12, 100], 'po przerwie najwyżej 100 ms, żeby nic nie przeskoczyło');
  assert.ok(!p.czeka && k.ile === 0);
  zostalo = 1;
  p.rusz();
  k.klatka(9000);
  blisko(czasy.at(-1)[0], 1000 / 60);
});

test('pętla: błąd w jednym kroku nie zatrzymuje drugiego', () => {
  const k = klatki();
  let scena = 0;
  const a = stworzPetle(0, () => { throw new Error('arkusz'); }), s = stworzPetle(1, () => { scena++; return false; });
  a.rusz();
  s.rusz();
  assert.throws(() => k.klatka(16), /arkusz/);
  k.klatka(32);
  assert.equal(scena, 1);
});
