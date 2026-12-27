// Ruch jak w prawdziwym świecie: sprężyny, ślizg po puszczeniu palca i miękki opór na granicy. Czas w ms, bez dotykania strony.
// Na końcu jedna pętla klatek dla całej strony.

export const ZWALNIANIE = .997;                               // na ms, między szybką (.99) a zwykłą listą (.998): auto płynie jeszcze ok. sekundy
const POWROT = 400;                                           // ms: tak szybko rzecz wraca zza granicy

// Miękki opór: im dalej za granicę ciągnie palec, tym słabiej rzecz za nim idzie. D: dalej już nie pójdzie.
export const opor = (o, D, c = .55) => o * D * c / (D + c * Math.abs(o));
const odwrotnyOpor = (y, D, c = .55) => y * D / (c * (D - Math.min(Math.abs(y), D * .999)));
const stromoscOporu = (o, D, c = .55) => c * (D / (D + c * Math.abs(o))) ** 2;

// Gdzie rzecz by stanęła, gdyby zwalniała jak przewijana lista (v w jednostkach na ms).
export const dokad = (x, v, zwalnianie = .998) => x + v * zwalnianie / (1 - zwalnianie);

// Jedna wielkość, którą rusza palec albo sprężyna. Każdy ruch zaczyna się tam, gdzie rzecz jest, i z prędkością, jaką ma.
export function stworzOs(start = 0, {min = -Infinity, max = Infinity, luz = 1, prog = 1e-4} = {}) {
  let x = start, v = 0, cel = start, omega = 1, tlum = 1, tryb = 'stoi', surowe = start;
  const wGranicach = a => Math.min(max, Math.max(min, a));
  const zOporem = a => { const g = wGranicach(a); return g + opor(a - g, luz); };
  const os = {
    get x() { return x; },
    get v() { return v; },
    get cel() { return tryb === 'stoi' ? x : cel; },
    get stoi() { return tryb === 'stoi' || tryb === 'palec'; },
    get trzymane() { return tryb === 'palec'; },
    granice(a, b) { min = a; max = b; },
    ustaw(a) { x = cel = surowe = a; v = 0; tryb = 'stoi'; },
    // Przesuwa rzecz razem z celem, na przykład gdy zmienia się rozmiar ekranu. Prędkość zostaje.
    przesun(d) { x += d; cel += d; surowe += d; },
    // odpowiedz: jak szybko dochodzi do celu, w ms. tlumienie 1: bez odbicia, mniej: lekkie odbicie.
    lec(a, odpowiedz = 500, tlumienie = 1, zPredkoscia = v) {
      cel = a; v = zPredkoscia; omega = 2 * Math.PI / odpowiedz; tlum = tlumienie; tryb = 'sprezyna';
    },
    // Palec łapie rzecz w locie: staje w miejscu. Za granicą odtwarzamy, skąd palec musiałby ją dociągnąć.
    zlap() {
      const g = wGranicach(x);
      surowe = g + (x === g ? 0 : odwrotnyOpor(x - g, luz));
      v = 0; tryb = 'palec';
    },
    ciagnij(d) {
      if (tryb !== 'palec') os.zlap();
      surowe += d;
      x = zOporem(surowe);
    },
    pusc(a = 0) {
      const g = wGranicach(surowe);
      if (surowe !== g) os.lec(g, POWROT, 1, a * stromoscOporu(surowe - g, luz));
      else { v = a; tryb = v ? 'slizg' : 'stoi'; }
    },
    // Krok liczony wzorem, więc tor jest ten sam przy 60 i 120 klatkach na sekundę.
    krok(dt) {
      if (tryb === 'slizg') {
        const g = v > 0 ? max : min, L = Math.log(ZWALNIANIE), t = Math.log1p(Math.max(-1, (g - x) * L / v)) / L;
        if (t < dt) {                                         // po drodze jest granica: od niej prowadzi już sprężyna
          x = g;
          os.lec(g, POWROT, 1, v * Math.exp(L * t));
          return os.krok(dt - t);
        }
        const k = Math.exp(L * dt);
        x += v * (k - 1) / L;
        v *= k;
        if (Math.abs(v / L) < prog * 4) { v = 0; tryb = 'stoi'; }
      } else if (tryb === 'sprezyna') {
        const y = x - cel, w = omega;
        if (tlum >= 1) {
          const b = v + w * y, e = Math.exp(-w * dt);
          x = cel + (y + b * dt) * e;
          v = (v - w * b * dt) * e;
        } else {
          const wd = w * Math.sqrt(1 - tlum * tlum), e = Math.exp(-tlum * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt);
          x = cel + e * (y * c + (v + tlum * w * y) / wd * s);
          v = e * (v * c - (tlum * w * v + w * w * y) / wd * s);
        }
        if (Math.abs(x - cel) < prog && Math.abs(v) < prog * w) { x = cel; v = 0; tryb = 'stoi'; }
      }
      return !os.stoi;
    },
  };
  return os;
}

// Prędkość palca z ostatnich 100 ms. Gdy palec stanął przed puszczeniem, prędkości nie ma.
export function stworzSlad() {
  let p = [];
  return {
    od(x, y, t) { p = [{x, y, t}]; },
    dodaj(x, y, t) {
      p.push({x, y, t});
      while (p.length > 2 && t - p[0].t > 100) p.shift();
    },
    predkosc(t) {
      const a = p[0], b = p.at(-1), dt = b ? b.t - a.t : 0;
      if (dt <= 0 || t - b.t > 70) return {x: 0, y: 0};
      return {x: (b.x - a.x) / dt, y: (b.y - a.y) / dt};
    },
  };
}

/* ---------- klatki ---------- */

// Wszystko, co się rusza, liczy się w jednej klatce i w stałej kolejności: najpierw arkusz, potem auto.
// Dzięki temu auto ustawia się do tej wysokości arkusza, którą widać razem z nim, a nie do poprzedniej.
const kolejka = [];
let klatkaId = 0, trwa = false;
function takt(t) {
  klatkaId = 0;
  trwa = true;
  try {
    for (let i = 0; i < kolejka.length; i++) {
      const f = kolejka[i];
      kolejka[i] = null;
      f?.(t);
    }
  } finally {
    trwa = false;
    if (kolejka.some(Boolean)) klatkaId = requestAnimationFrame(takt);
  }
}

/** Woła `krok(ile ms od poprzedniej klatki, czas)`, dopóki zwraca true. `rusz` budzi pętlę. */
export function stworzPetle(miejsce, krok) {
  let czeka = false, poprzednia = 0;
  function klatka(t) {
    czeka = false;
    const dalej = krok(poprzednia ? Math.min(100, t - poprzednia) : 1000 / 60, t);
    poprzednia = dalej ? t : 0;
    if (dalej) rusz();
  }
  function rusz() {
    if (czeka) return;
    czeka = true;
    kolejka[miejsce] = klatka;
    if (!klatkaId && !trwa) klatkaId = requestAnimationFrame(takt);
  }
  return {rusz, get czeka() { return czeka; }};
}
