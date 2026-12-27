// Panel na telefonie to arkusz, który idzie za palcem i staje na jednej z trzech wysokości.
// Na laptopie i na telefonie w poziomie panel stoi obok sceny, a ten plik nic nie robi.
import {dokad, stworzOs, stworzPetle, stworzSlad} from './ruch.js';

const KOLEJNO = ['nisko', 'polowa', 'wysoko'];
const OPIS = {nisko: 'zwinięty', polowa: 'pół ekranu', wysoko: 'cały ekran'};
const NISKO = 132, PASEK = 64;                                 // px: uchwyt z pierwszym zadaniem; tyle sceny zostaje nad wysokim arkuszem
const RZUT = .35;                                              // px na ms: szybszy ruch to rzut, więc arkusz lekko się odbija
const ZAMIAR = 8;                                              // px: krótszy ruch to jeszcze dotknięcie, tak samo jak na aucie
const DOTKNIECIE = 600;                                        // ms: dłuższe przytrzymanie to już nie jest dotknięcie
const PISANIE = 'textarea, input:not([type=radio], [type=checkbox], [type=file], [type=date])';   // pola, które otwierają klawiaturę
const WLASNE = 'textarea, select, input:not([type=radio], [type=checkbox])';                       // pola, które przeglądarka obsługuje sama

/** pasek: przyciski widoków, które jadą nad krawędzią arkusza. naRuch: wołane w każdej klatce ruchu. */
export function stworzArkusz({arkusz, uchwyt, panel, scena, pasek, naRuch}) {
  const obok = matchMedia('(min-width:900px),(min-width:640px) and (max-height:560px)');       // ten sam warunek co w app.css
  const spokojnie = matchMedia('(prefers-reduced-motion:reduce)');
  const os = stworzOs(0, {luz: 56, prog: .2}), slad = stworzSlad();
  let H = {nisko: 0, polowa: 0, wysoko: 0}, calosc = 0, nazwa = 'polowa';
  let przedPisaniem = null;                                    // na tę wysokość arkusz wraca, gdy skończy się pisanie
  let dojazd = null;                                           // układ jest już ostateczny, a na miejsce dojeżdża sam obraz

  const petla = stworzPetle(0, dt => {
    const ruch = os.krok(dt);
    if (!ruch) zakonczDojazd();
    pokaz();
    return ruch;
  });
  function pokaz() {
    const h = os.x, brak = dojazd ? H.wysoko - h : 0;
    arkusz.style.height = `${(h + brak).toFixed(2)}px`;
    arkusz.style.translate = dojazd ? `0 ${brak.toFixed(2)}px` : '';
    if (dojazd) dojazd.tresc.style.translate = `0 ${przesuniecie().toFixed(2)}px`;
    pasek.style.translate = `0 ${Math.max(0, H.polowa - h).toFixed(2)}px`;
    scena.toggleAttribute('data-przykryta', h > Math.max(H.polowa + 70, calosc - 200));
    arkusz.toggleAttribute('data-zwiniety', nazwa === 'nisko' && !os.trzymane);
    naRuch();
  }
  const przesuniecie = () => dojazd.o * (H.wysoko - os.x) / dojazd.droga;
  function zakonczDojazd() {
    if (!dojazd) return;
    dojazd.tresc.style.translate = '';
    dojazd = null;
  }
  function opisz() {
    uchwyt.setAttribute('aria-label', `Panel: ${OPIS[nazwa]}. Zmień wysokość`);
    uchwyt.setAttribute('aria-expanded', nazwa !== 'nisko');
  }
  function rusz(cel, v = os.v) {
    nazwa = cel;
    opisz();
    // Klawiatura schodzi razem z arkuszem: niżej zakryłaby pole.
    if (cel !== 'wysoko' && panel.contains(document.activeElement) && document.activeElement.matches(PISANIE)) document.activeElement.blur();
    if (spokojnie.matches) os.ustaw(H[nazwa]);
    else if (Math.abs(v) > RZUT) os.lec(H[nazwa], 300, .8, v);
    else os.lec(H[nazwa], 350, 1, v);
    petla.rusz();
  }
  function rozmiar() {
    zakonczDojazd();
    if (obok.matches) {
      H = {nisko: 0, polowa: 0, wysoko: 0};
      arkusz.style.height = arkusz.style.translate = pasek.style.translate = '';
      scena.style.removeProperty('--polowa');
      scena.removeAttribute('data-przykryta');
      arkusz.removeAttribute('data-zwiniety');
      naRuch();
      return;
    }
    calosc = scena.clientHeight;
    const polowa = Math.round(calosc / 2);
    const litery = Math.min(1.4, Math.max(1, parseFloat(getComputedStyle(panel).fontSize) / 17));       // większe litery, wyższy pasek
    H = {nisko: Math.min(Math.round(NISKO * litery), Math.round(calosc * .3)), polowa, wysoko: Math.max(polowa + 40, calosc - PASEK)};
    scena.style.setProperty('--polowa', `${polowa}px`);
    os.granice(H.nisko, H.wysoko);
    if (!os.trzymane) os.ustaw(H[nazwa]);
    pokaz();
  }

  /* --- palec --- */
  function zlap(y, t) {
    if (dojazd) {                                              // złapany w trakcie dojazdu: to, co już przewinięte, zostaje na swoim miejscu
      const d = przesuniecie();
      zakonczDojazd();
      pokaz();
      panel.scrollTop -= d;
    }
    os.zlap();
    slad.od(0, y, t);
  }
  function ciagnij(y, poprzednio, t) {
    slad.dodaj(0, y, t);
    os.ciagnij(poprzednio - y);
    petla.rusz();
  }
  function pusc(t) {                                           // staje tam, dokąd by doleciał, na najbliższej wysokości
    const v = -slad.predkosc(t).y, stanie = dokad(os.x, v);
    przedPisaniem = null;
    rusz(KOLEJNO.reduce((a, b) => Math.abs(H[b] - stanie) < Math.abs(H[a] - stanie) ? b : a), v);
  }

  let naUchwycie = null, ciagniety = false;
  uchwyt.addEventListener('pointerdown', e => {
    if (e.button || naUchwycie) return;
    ciagniety = false;
    try { uchwyt.setPointerCapture(e.pointerId); } catch { /* palec zdążył się podnieść */ }
    naUchwycie = {id: e.pointerId, y0: e.clientY, y: e.clientY};
    zlap(e.clientY, e.timeStamp);
  });
  uchwyt.addEventListener('pointermove', e => {
    const p = naUchwycie;
    if (e.pointerId !== p?.id) return;
    if (e.pointerType === 'mouse' && !e.buttons) return puszczony(e);      // przycisk puszczony poza ramką strony
    if (Math.abs(e.clientY - p.y0) > ZAMIAR) ciagniety = true;
    ciagnij(e.clientY, p.y, e.timeStamp);
    p.y = e.clientY;
  });
  function puszczony(e) {
    if (e.pointerId !== naUchwycie?.id) return;
    naUchwycie = null;
    if (ciagniety) pusc(e.timeStamp); else rusz(nazwa);
  }
  for (const koniec of ['pointerup', 'pointercancel', 'lostpointercapture']) uchwyt.addEventListener(koniec, puszczony);
  const obokTej = o => KOLEJNO[KOLEJNO.indexOf(nazwa) + o];
  function przestaw(cel) { przedPisaniem = null; rusz(cel); }
  uchwyt.addEventListener('click', e => { if (!ciagniety || !e.detail) przestaw(obokTej(1) ?? 'polowa'); });       // detail 0: klawiatura
  uchwyt.addEventListener('keydown', e => {
    const o = {ArrowUp: 1, ArrowDown: -1}[e.key];
    if (!o) return;
    e.preventDefault();
    if (obokTej(o)) przestaw(obokTej(o));
  });

  // Na treści decyduje pierwszy ruch palca: lista na samej górze i palec w dół albo zwinięty arkusz i palec w górę
  // ruszają arkusz. Reszta to zwykłe przewijanie, którym zajmuje się przeglądarka. Arkusz w locie łapie każde dotknięcie.
  // Przeglądarka oddaje gest tylko wtedy, gdy strona zatrzyma już pierwszy ruch, choćby o piksel. Zatrzymany gest nie daje
  // kliknięcia, więc jeśli skończy się w miejscu, klikamy sami.
  let wTresci = null;
  panel.addEventListener('touchstart', e => {
    if (wTresci?.ruszony) pusc(e.timeStamp);                   // drugi palec kończy przeciąganie
    const [t] = e.touches, leci = !os.stoi;
    wTresci = e.touches.length > 1 || naUchwycie || obok.matches ? null : {
      x: t.clientX, y0: t.clientY, y: t.clientY, t: e.timeStamp,
      gora: panel.scrollTop <= 0, wlasne: !!e.target.closest(WLASNE), nasz: leci, ruszony: false, zatrzymany: false,
    };
    if (wTresci && leci) zlap(t.clientY, e.timeStamp);
  }, {passive: true});
  panel.addEventListener('touchmove', e => {
    const p = wTresci, [t] = e.touches;
    if (!p) return;
    const dx = t.clientX - p.x, dy = t.clientY - p.y0, prog = Math.hypot(dx, dy) >= ZAMIAR;
    if (!p.nasz && (prog || !p.wlasne)) {
      p.nasz = e.cancelable && Math.abs(dy) >= Math.abs(dx) && (dy > 0 ? p.gora : dy < 0 && nazwa === 'nisko');
      if (!p.nasz) { if (prog) wTresci = null; return; }
    }
    if (p.nasz && e.cancelable) { e.preventDefault(); p.zatrzymany = true; }
    if (!p.nasz || !p.ruszony && !prog) return;
    if (p.ruszony) ciagnij(t.clientY, p.y, e.timeStamp);
    else {
      p.ruszony = true;
      zlap(t.clientY, e.timeStamp);
    }
    p.y = t.clientY;
  }, {passive: false});
  panel.addEventListener('touchend', e => {
    const p = wTresci;
    wTresci = null;
    if (!p) return;
    if (p.ruszony) return pusc(e.timeStamp);
    if (os.trzymane) rusz(nazwa);                              // dotknięty w locie: leci dalej
    if (e.timeStamp - p.t > DOTKNIECIE) return;
    const pole = e.target.closest('label')?.control ?? e.target;
    if (pole.matches(PISANIE) && !pole.disabled && (nazwa !== 'wysoko' || p.zatrzymany)) { e.preventDefault(); pisz(pole); }
    else if (p.zatrzymany) { e.preventDefault(); e.target.closest('button, label, summary, a')?.click(); }
  }, {passive: false});
  panel.addEventListener('touchcancel', e => {
    const p = wTresci;
    wTresci = null;
    if (p?.ruszony) pusc(e.timeStamp); else if (p && os.trzymane) rusz(nazwa);
  });

  /* --- pisanie --- */
  function podnies() {
    if (nazwa !== 'wysoko') przedPisaniem = nazwa === 'nisko' ? 'polowa' : nazwa;
    rusz('wysoko');
  }
  // Najpierw ostateczny układ i kursor, dopiero potem ruch. iPhone przesuwa stronę do miejsca, w którym pole było
  // w chwili ustawienia kursora, więc wtedy musi już stać tam, gdzie zostanie: na górze, nad klawiaturą.
  function pisz(pole) {
    if (!pole.isConnected) return;
    if (obok.matches || nazwa === 'wysoko' || spokojnie.matches || !pole.matches(PISANIE)) return pole.focus();
    const gdzie = () => pole.getBoundingClientRect().top, skad = gdzie(), droga = H.wysoko - os.x;
    arkusz.style.height = `${H.wysoko}px`;
    panel.scrollTop += (pole.closest('.pole') ?? pole).getBoundingClientRect().top - panel.getBoundingClientRect().top - 12;
    dojazd = {tresc: [...panel.children].find(e => !e.hidden), o: skad - gdzie() - droga, droga};
    podnies();
    pole.focus({preventScroll: true});
    pokaz();
  }
  panel.addEventListener('focusin', e => { if (!obok.matches && nazwa !== 'wysoko' && e.target.matches(PISANIE)) podnies(); });

  opisz();
  rozmiar();
  new ResizeObserver(rozmiar).observe(scena);
  obok.addEventListener('change', rozmiar);
  return {
    pisz,
    poPisaniu() { if (przedPisaniem) przestaw(przedPisaniem); },
    odslon() { if (nazwa === 'nisko' && !obok.matches) przestaw('polowa'); },     // ktoś prosi o treść, a arkusz jest zwinięty
    ustaw(cel, odRazu) {
      if (!KOLEJNO.includes(cel)) return;
      if (obok.matches) { nazwa = cel; opisz(); return; }                       // zadziała po obróceniu telefonu
      przestaw(cel);
      if (odRazu) { os.ustaw(H[cel]); pokaz(); }
    },
    get nazwa() { return nazwa; },
    get obok() { return obok.matches; },
    zaslona: () => ({teraz: H.polowa ? os.x : 0, polowa: H.polowa}),             // ile sceny zakrywa teraz i ile przy połowie ekranu
  };
}
