// Ruch w panelu: nowa karta wjeżdża z prawej i tą samą drogą wraca, a zakładki się przenikają.
// To, co odchodzi, nie jest kopią: przechodzi razem z przewinięciem do warstwy, której nie da się dotknąć.
// Cofnięte w połowie rusza z miejsca, w którym jest, i z prędkością, jaką ma.
import {stworzOs, stworzPetle} from './ruch.js';

const JAZDA = 350, PRZENIKANIE = 200;                          // ms
const ZA_BRZEGIEM = 1.1, POD_SPODEM = -.28;                    // w szerokościach panelu: poza nim razem z cieniem i pod następną kartą

const spokojnie = matchMedia('(prefers-reduced-motion:reduce)');

// Karty, okno koloru i powiadomienie liczą się w tej samej klatce, po arkuszu i po aucie.
const ruchome = new Set();
const petla = stworzPetle(2, dt => {
  for (const krok of ruchome) if (!krok(dt)) ruchome.delete(krok);
  return ruchome.size > 0;
});
function rusz(krok) {
  ruchome.add(krok);
  petla.rusz();
}

/** panel: tu jest zawsze to, z czego można korzystać. klucz: co pokazuje na początku. */
export function stworzPrzejscia(panel, klucz) {
  const srodek = panel.parentElement;
  // x: przesunięcie w szerokościach panelu, kryje: 1 to pełne krycie.
  const nowy = klucz => ({klucz, el: panel, x: stworzOs(0, {prog: 5e-4}), kryje: stworzOs(1, {prog: 5e-3})});
  let ekrany = [nowy(klucz)];                                  // od spodu do wierzchu, w panelu jest dokładnie jeden

  function odloz(ekran) {
    const tresc = [...panel.children].find(e => !e.hidden), przewiniecie = panel.scrollTop, warstwa = document.createElement('div');
    warstwa.className = 'odchodzi';
    warstwa.inert = true;
    warstwa.setAttribute('aria-hidden', 'true');
    if (tresc.id === 'karta') {
      const karta = document.createElement('div');
      karta.className = 'karta';
      karta.append(...tresc.childNodes);
      warstwa.append(karta);
    } else {
      warstwa.append(tresc);
      ekran.zakladka = tresc;
    }
    srodek.append(warstwa);
    warstwa.scrollTop = przewiniecie;
    ekran.el = warstwa;
  }
  function sprzatnij(ekran) {                                  // zakładka wraca do panelu i czeka tam schowana
    ekrany.splice(ekrany.indexOf(ekran), 1);
    if (ekran.zakladka) {
      ekran.zakladka.hidden = true;
      panel.append(ekran.zakladka);
    }
    ekran.el.remove();
  }

  function rysuj() {
    ekrany.forEach(({el, x, kryje}, i) => {
      el.style.translate = x.x ? `${(x.x * 100).toFixed(3)}% 0` : '';
      el.style.opacity = kryje.x < 1 ? Math.max(0, kryje.x).toFixed(3) : '';
      el.style.zIndex = ekrany.length > 1 ? i + 1 : '';
      el.classList.toggle('brzeg', x.x > 0);
    });
    srodek.toggleAttribute('data-ruch', ekrany.length > 1);
  }
  function krok(dt) {
    let ruch = false;
    for (const {x, kryje} of ekrany) for (const os of [x, kryje]) if (os.krok(dt)) ruch = true;
    for (const e of [...ekrany]) if (e.el !== panel && (!ruch || !e.kryje.x || (e.x.stoi && e.x.x === ZA_BRZEGIEM))) sprzatnij(e);
    rysuj();
    return ruch;
  }

  /**
   * Zamienia treść panelu na ekran `klucz`. jak: 'wjazd', 'powrot' albo 'przenikanie', a bez niego od razu.
   * wstaw: pokazuje w panelu nową treść. Gdy ten sam ekran jeszcze odchodzi, zawraca.
   */
  function zmien(klucz, jak, wstaw) {
    const stary = ekrany.find(e => e.el === panel);
    if (stary.klucz === klucz) return wstaw();
    if (!jak) {
      for (const e of ekrany.filter(e => e !== stary)) sprzatnij(e);
      ekrany = [nowy(klucz)];
      wstaw();
      return rysuj();
    }
    odloz(stary);
    const ekran = nowy(klucz), wraca = ekrany.find(e => e.klucz === klucz), miejsce = wraca ? ekrany.indexOf(wraca) : 0;
    if (wraca) {
      sprzatnij(wraca);
      ekran.x = wraca.x;
    }
    if (spokojnie.matches || jak === 'przenikanie') {          // nowe stoi pod spodem w całości, a stare na nim gaśnie
      if (wraca) stary.kryje.ustaw(stary.kryje.x * (1 - wraca.kryje.x));
      stary.kryje.lec(0, PRZENIKANIE, 1, wraca ? -wraca.kryje.v : 0);
      for (const e of ekrany) if (e !== stary) e.kryje.lec(0, PRZENIKANIE);
      ekrany.unshift(ekran);
    } else {
      if (wraca) ekran.kryje = wraca.kryje; else ekran.x.ustaw(jak === 'wjazd' ? ZA_BRZEGIEM : POD_SPODEM);
      if (jak === 'wjazd') {
        stary.x.lec(POD_SPODEM, JAZDA);
        ekrany.push(ekran);
      } else {
        for (const e of ekrany.slice(miejsce)) e.x.lec(ZA_BRZEGIEM, JAZDA);        // odjeżdża wszystko, co leżało wyżej
        ekrany.splice(miejsce, 0, ekran);
      }
      ekran.kryje.lec(1, PRZENIKANIE);
    }
    ekran.x.lec(0, JAZDA);
    wstaw();
    rysuj();
    rusz(krok);
  }
  return {zmien, get klucz() { return ekrany.find(e => e.el === panel).klucz; }};
}

/** Okno albo powiadomienie, które wyrasta ze swojego miejsca i tam wraca. rysuj(ile, spokojnie): 0 schowane, 1 na miejscu. */
export function stworzWysuwanie(rysuj, naSchowane) {
  const os = stworzOs(0, {prog: 2e-3});
  const krok = dt => {
    const ruch = os.krok(dt);
    rysuj(os.x, spokojnie.matches);
    if (!ruch && !os.x) naSchowane();
    return ruch;
  };
  const lec = cel => () => {
    os.lec(cel, spokojnie.matches ? PRZENIKANIE : 300);
    rysuj(os.x, spokojnie.matches);
    rusz(krok);
  };
  return {pokaz: lec(1), schowaj: lec(0)};
}
