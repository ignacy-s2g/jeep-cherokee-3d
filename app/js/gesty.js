// Kamera krąży wokół auta i słucha palca, myszy i kółka. Zastępuje OrbitControls z three.js.
// Palec łapie auto w każdej chwili, także w locie. Po puszczeniu obrót płynie z prędkością palca,
// a kamera kończy lot tam, dokąd leciała.
import {stworzOs, stworzSlad} from './ruch.js';

const RAD = Math.PI / 180, OBROT = 2 * Math.PI;
const DOTKNIECIE = {px: 8, ms: 600};                          // dalej albo dłużej: to już nie jest dotknięcie
const NACISK = 80;                                            // ms: tyle palec leży w miejscu, zanim część pod nim się zaznaczy
const BLACHA = [.12, .35];                                    // jak daleko od środka obrotu bywa blacha pod palcem, w odległościach kamery
const LUZ = {el: 4 * RAD, lr: .16};                           // o tyle da się naciągnąć granicę: kąt i logarytm odległości

const miedzy = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * granice: {el: [od, do], r: [od, do]}, kąty w radianach, odległości w metrach.
 * trafiony(x, y, rodzaj): punkt auta pod palcem, jeśli jakiś jest. podloga(): poziom, pod który kamera nie schodzi.
 * naNacisk(tak): palec leży i po puszczeniu coś wybierze albo już nie.
 */
export function stworzOrbite({canvas, kamera, trafiony, podloga, spokojnie, odswiez, naNacisk, naDotkniecie, naWlasnyKadr}) {
  const az = stworzOs(), el = stworzOs(0, {luz: LUZ.el}), lr = stworzOs(0, {luz: LUZ.lr});
  const srodek = [stworzOs(), stworzOs(), stworzOs()], osie = [az, el, lr, ...srodek];
  let dom = {az: 0, el: 0, lr: 0, cel: [0, 0, 0]};            // dokąd leci kamera; az = null, gdy kąt wybrał palec
  let zakres = {el: [0, 0], lr: [0, 0]};

  function kadruj() {
    const r = Math.exp(lr.x), [x, y, z] = srodek.map(o => o.x);
    const e = Math.max(el.x, Math.asin(miedzy((podloga() + .2 - y) / r, -1, 1)));
    kamera.position.set(x + r * Math.sin(az.x) * Math.cos(e), y + r * Math.sin(e), z + r * Math.cos(az.x) * Math.cos(e));
    kamera.lookAt(x, y, z);
  }
  function wezGranice({el: [a, b], r}, e) {
    zakres = {el: [Math.min(a, e), Math.max(b, e)], lr: r.map(Math.log)};
    el.granice(...zakres.el);
    lr.granice(...zakres.lr);
  }
  function ustaw({cel, az: a, el: e, r, granice}) {
    wezGranice(granice, e);
    dom = {az: a, el: e, lr: Math.log(r), cel};
    az.ustaw(a); el.ustaw(e); lr.ustaw(dom.lr);
    srodek.forEach((o, i) => o.ustaw(cel[i]));
    kadruj();
  }
  function lec(dokad, odpowiedz) {
    const da = ((dokad.az - az.x + Math.PI) % OBROT + OBROT) % OBROT - Math.PI, a = az.x + da;   // krótszą drogą dookoła
    if (spokojnie() || !odpowiedz) { ustaw({...dokad, az: a}); odswiez(); return; }
    wezGranice(dokad.granice, dokad.el);
    dom = {az: a, el: dokad.el, lr: Math.log(dokad.r), cel: dokad.cel};
    dolec(odpowiedz);
  }
  function dolec(odpowiedz) {
    if (dom.az !== null) { az.lec(dom.az, odpowiedz); el.lec(dom.el, odpowiedz); }
    lr.lec(dom.lr, odpowiedz);
    srodek.forEach((o, i) => o.lec(dom.cel[i], odpowiedz));
    odswiez();
  }

  /* --- palec i mysz --- */
  const palce = new Map(), slad = stworzSlad();
  let dotyk = null, blacha = .2, rozstaw = 0;                 // blacha: odległość dotkniętego miejsca od środka obrotu / odległość kamery

  // Ile radianów na piksel, żeby dotknięte miejsce szło razem z palcem.
  const naPiksel = () => (1 - blacha) / blacha * Math.tan(kamera.fov / 2 * RAD) * 2 / (canvas.clientHeight || 1);
  function zmierzBlache(e) {
    const p = trafiony(e.clientX, e.clientY, e.pointerType), r = Math.exp(lr.x), k = kamera.position;
    const g = p && ['x', 'y', 'z'].reduce((s, n, i) => s + (p[n] - srodek[i].x) * (k[n] - srodek[i].x), 0) / (r * r);
    blacha = miedzy(g ?? .2, ...BLACHA);
  }
  // Złapane daleko poza granicą, na przykład w locie spod auta: do puszczenia palca granica jest tam, gdzie kamera.
  const zTegoMiejsca = (os, [a, b], luz) => os.granice(os.x < a - luz ? os.x : a, os.x > b + luz ? os.x : b);
  const odstep = () => { const [a, b] = [...palce.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); };
  // Wybór widać, zanim palec się podniesie. Cofa go obrót, drugi palec i zbyt długie przytrzymanie.
  let naciskId = 0, nacisniete = false;
  function nacisk(tak) {
    clearTimeout(naciskId);
    if (tak) naciskId = setTimeout(() => { nacisniete = true; naNacisk(true); naciskId = setTimeout(nacisk, DOTKNIECIE.ms - NACISK); }, NACISK);
    else if (nacisniete) { nacisniete = false; naNacisk(false); }
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button || palce.size > 1) return;                   // prawy przycisk i trzeci palec nic nie robią
    palce.set(e.pointerId, {x: e.clientX, y: e.clientY});
    try { canvas.setPointerCapture(e.pointerId); } catch { /* palec zdążył się podnieść */ }
    if (palce.size === 2) { dotyk.wiele = true; rozstaw = odstep(); nacisk(false); return; }
    dotyk = {x: e.clientX, y: e.clientY, t: e.timeStamp};
    slad.od(e.clientX, e.clientY, e.timeStamp);
    zTegoMiejsca(el, zakres.el, LUZ.el);
    zTegoMiejsca(lr, zakres.lr, LUZ.lr);
    for (const o of osie) o.zlap();
    zmierzBlache(e);
    nacisk(true);
    canvas.classList.add('trzyma');
  });
  canvas.addEventListener('pointermove', e => {
    const p = palce.get(e.pointerId);
    if (!p) return;
    if (e.pointerType === 'mouse' && !e.buttons) return puszczone(e);      // przycisk puszczony poza ramką strony
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (palce.size === 1) {
      const k = naPiksel();
      slad.dodaj(p.x, p.y, e.timeStamp);
      az.ciagnij(-dx * k);
      el.ciagnij(dy * k);
      if (!dotyk.obrot && Math.hypot(p.x - dotyk.x, p.y - dotyk.y) > DOTKNIECIE.px) { dotyk.obrot = true; nacisk(false); naWlasnyKadr(); }
    } else {
      const teraz = odstep();
      lr.ciagnij(Math.log(rozstaw / teraz));
      rozstaw = teraz;
      if (!dotyk.zoom) { dotyk.zoom = true; naWlasnyKadr(); }
    }
    odswiez();
  });
  function puszczone(e) {
    if (!palce.delete(e.pointerId)) return;
    if (palce.size) {                                         // został jeden palec: dalej obraca, od miejsca, w którym jest
      const [p] = palce.values();
      slad.od(p.x, p.y, e.timeStamp);
      return;
    }
    const d = dotyk, k = naPiksel(), v = e.type === 'pointerup' && !spokojnie() ? slad.predkosc(e.timeStamp) : {x: 0, y: 0};
    dotyk = null;
    nacisk(false);
    canvas.classList.remove('trzyma');
    el.granice(...zakres.el);
    lr.granice(...zakres.lr);
    if (d.zoom) { lr.pusc(); dom.lr = lr.cel; }
    if (d.obrot) dom.az = null;
    if (dom.az === null) { az.pusc(-v.x * k); el.pusc(v.y * k); }
    dolec(400);
    if (e.type === 'pointerup' && !d.wiele && !d.obrot && e.timeStamp - d.t < DOTKNIECIE.ms) naDotkniecie();
  }
  for (const koniec of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(koniec, puszczone);
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  /* --- kółko i gładzik --- */
  function przybliz(d) {
    if (palce.size) return;
    dom.lr = miedzy(lr.cel + d, ...zakres.lr);
    lr.lec(dom.lr, 180);
    naWlasnyKadr();
    odswiez();
  }
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    przybliz(e.deltaY * [1, 16, 400][e.deltaMode] * (e.ctrlKey ? .01 : .0012));   // ctrl: szczypanie na gładziku w Chrome
  }, {passive: false});
  let skala = 1;                                              // szczypanie na gładziku w Safari
  canvas.addEventListener('gesturestart', e => { e.preventDefault(); skala = 1; });
  canvas.addEventListener('gesturechange', e => { e.preventDefault(); przybliz(Math.log(skala / e.scale)); skala = e.scale; });

  return {
    ustaw, lec, kadruj,
    krok(dt) {
      let ruch = false;
      for (const o of osie) if (o.krok(dt)) ruch = true;
      kadruj();
      return ruch;
    },
    // Inny rozmiar ekranu: kamera i jej cel oddalają się tyle samo razy, więc nic nie szarpie.
    skaluj(k, granice) {
      const d = Math.log(k);
      lr.przesun(d);
      dom.lr += d;
      wezGranice(granice, miedzy(dom.el, ...zakres.el));
      kadruj();
    },
    get leci() { return osie.some(o => !o.stoi); },
    get trzymana() { return palce.size > 0; },
    get domR() { return Math.exp(dom.lr); },
    teraz: () => ({az: az.x, el: el.x, r: Math.exp(lr.x), cel: srodek.map(o => o.x)}),
  };
}
