// Przycisk odpowiada w chwili dotknięcia, a nie dopiero po puszczeniu palca.
// Palec, który się odsunie, rezygnuje na dobre i nic się nie otwiera. Mysz może wrócić na przycisk.
const CEL = 'button, summary, label.drugi, .wybor label, .przelacznik';
const WIERSZ = '.zadania button, #lista button, .dalej';
const ZAMIAR = 10;                                             // px: dalszy ruch palca to już przewijanie albo rezygnacja
const WIERSZ_CZEKA = 60;                                       // ms: wiersz nie miga, gdy palec tylko przewija listę
const NAJKROCEJ = 120;                                         // ms: szybkie dotknięcie też ma być widać

let n = null, pominiety = null;                                // pominiety: przycisk, z którego palec zjechał

function zaznacz() {
  clearTimeout(n.czeka);
  n.czeka = 0;
  n.od ??= performance.now();
  n.el.classList.add('wcisniety');
}
function zostaw(el, za = 0) {
  if (za > 0) setTimeout(() => { if (n?.el !== el) el.classList.remove('wcisniety'); }, za); else el.classList.remove('wcisniety');
}
function koniec(za) {
  clearTimeout(n.czeka);
  const {el} = n;
  n = null;
  zostaw(el, za);
}

export function sluchajNacisku() {
  const sluchaj = (co, f) => document.addEventListener(co, f, {capture: true, passive: co !== 'click'});
  sluchaj('pointerdown', e => {
    pominiety = null;
    if (n) koniec();
    const el = e.button || !e.isPrimary ? null : e.target.closest?.(CEL);
    if (!el || el.disabled) return;
    n = {el, id: e.pointerId, x: e.clientX, y: e.clientY, mysz: e.pointerType === 'mouse'};
    if (!n.mysz && el.matches(WIERSZ)) n.czeka = setTimeout(zaznacz, WIERSZ_CZEKA); else zaznacz();
  });
  sluchaj('pointermove', e => {
    if (e.pointerId !== n?.id) return;
    if (n.mysz) {
      if (!e.buttons) return koniec();                         // puszczona poza oknem przeglądarki
      const r = n.el.getBoundingClientRect();
      n.el.classList.toggle('wcisniety', e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
    } else if (Math.hypot(e.clientX - n.x, e.clientY - n.y) > ZAMIAR) {
      pominiety = n.el;
      koniec();
    }
  });
  sluchaj('pointerup', e => {
    if (e.pointerId !== n?.id) return;
    if (n.czeka) zaznacz();
    koniec(NAJKROCEJ - (performance.now() - n.od));
  });
  sluchaj('pointercancel', e => { if (e.pointerId === n?.id) koniec(); });
  // Safari klika także po dalszym ruchu palca. Przycisk przestał już być wciśnięty, więc nie robi nic.
  sluchaj('click', e => {
    if (!e.isTrusted || !e.detail || !pominiety?.contains(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  });
}
