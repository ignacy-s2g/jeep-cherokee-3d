// Scena 3D: garaż, auto, kamera i wybór części.
// Układ: x = strona kierowcy, y = góra, z = przód auta, metry.
import * as T from '../vendor/three.js';
import {rozpakuj} from './rozpakuj.js';
import {podziel} from './kawalki.js';
import {stworzOs, stworzPetle} from './ruch.js';
import {stworzOrbite} from './gesty.js';

const RAD = Math.PI / 180;
const TOLERANCJA = 30;              // px: tyle obok części nadal w nią trafia
const PRZY_KROPCE = {mouse: 10, touch: 20, pen: 12};         // px: tu kropka wygrywa z tym, co leży za nią
const MASKA_OTWARTA = -54 * RAD;
const PODNOSNIK = 7;                // m: o tyle opada garaż, gdy auto jedzie w górę

// Odległość kamery liczy się sama, tak żeby kadr objął całe auto albo całą komorę silnika.
const WIDOKI = {
  nadwozie: {cel: [0, .72, -1.24], az: 40, el: 9,   co: 'auto'},
  silnik:   {cel: [0, .80, -.04],  az: 14, el: 50,  co: 'komora'},
  spod:     {cel: [0, .50, -1.24], az: 24, el: -56, co: 'auto'},
};
// Jak nisko i wysoko wolno zejść kamerą (kąt nad poziomem). Pod auto tylko wtedy, gdy stoi na podnośniku.
const GRANICE = {spod: [-86 * RAD, 30 * RAD], inne: [1.5 * RAD, 82 * RAD]};

// Prześwietlenie: blacha zostaje samym zarysem, pełne są napęd, koła i to, co pod maską i pod autem.
const PELNE = /^(kolo_|hamulec_|silnik$|osprzet$|weze$|wiazki$|zawieszenie$|abs_blok$|tempomat$|podporka$)/;
const PODLOGA = /^(tlo|podloga|zaslona)$/;

const css = nazwa => getComputedStyle(document.documentElement).getPropertyValue(nazwa).trim();
const mieszaj = (a, b, t) => a + (b - a) * t;
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)');

// razem: obietnica z rozmiarem pliku, bo serwer go nie podaje
async function pobierz(adres, razem, postep) {
  const odp = await fetch(adres);
  if (!odp.ok) throw new Error(`${adres}: ${odp.status}`);
  if (!odp.body?.getReader) return odp.arrayBuffer();
  const czytnik = odp.body.getReader(), kawalki = [], calosc = await razem;
  let ile = 0;
  for (;;) {
    const {done, value} = await czytnik.read();
    if (done) break;
    kawalki.push(value);
    ile += value.length;
    postep(Math.min(1, ile / calosc));
  }
  const bufor = new Uint8Array(ile);
  let poz = 0;
  for (const k of kawalki) { bufor.set(k, poz); poz += k.length; }
  return bufor.buffer;
}

function zBase64(tekst) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(tekst);
  const znaki = atob(tekst), bajty = new Uint8Array(znaki.length);
  for (let i = 0; i < znaki.length; i++) bajty[i] = znaki.charCodeAt(i);
  return bajty;
}

/* ---------- otoczenie ---------- */

// Studio widać tylko w odbiciach na lakierze i szybach. Jasna podłoga, bo w ciemnym lakierze boki auta odbijają głównie ziemię.
function studio(renderer) {
  const s = new T.Scene();
  const plansza = (w, h, sila, poz) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(sila, sila, sila), side: T.DoubleSide}));
    m.position.set(...poz);
    m.lookAt(0, 1, 0);
    s.add(m);
  };
  s.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.3,.305,.31),vec3(.62,.66,.70),smoothstep(-.15,.25,h));c=mix(c,vec3(.85,.88,.92),smoothstep(.3,1.,h));gl_FragColor=vec4(c,1.);}',
  })));
  plansza(10, 5, 5, [0, 9, 0]);
  plansza(12, 1.6, 4, [9, 4, 2]);
  plansza(12, 1.6, 3, [-9, 4, -1]);
  plansza(6, 2.5, 2.2, [0, 3.5, 10]);
  const pmrem = new T.PMREMGenerator(renderer);
  const mapa = pmrem.fromScene(s, .02).texture;
  pmrem.dispose();
  return mapa;
}

function garaz() {
  const grupa = new T.Group(), farby = [];
  const farba = (nazwa, jasnosc = 1) => {
    const m = new T.MeshBasicMaterial({toneMapped: false});
    farby.push([m, nazwa, jasnosc]);
    return m;
  };
  const plat = (w, h, poz, obrot, material, w_poziomie) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
    m.position.set(...poz);
    m.rotation.set(w_poziomie ? -Math.PI / 2 : 0, obrot, 0);
    grupa.add(m);
    return m;
  };
  const X = 5.4, PRZOD = 5.4, TYL = -8.4, H = 9, L = 1.45, D = PRZOD - TYL, SZ = (PRZOD + TYL) / 2;
  for (const [w, x, z, r, k] of [[2 * X, 0, TYL, 0, 1], [2 * X, 0, PRZOD, Math.PI, 1], [D, -X, SZ, Math.PI / 2, .93], [D, X, SZ, -Math.PI / 2, .93]]) {
    const nx = Math.sin(r) * .012, nz = Math.cos(r) * .012;
    plat(w, H - L, [x, (H + L) / 2, z], r, farba('--sciana', k));
    plat(w, L, [x, L / 2, z], r, farba('--lamperia', k));
    plat(w, .045, [x + nx, L, z + nz], r, farba('--lamperia', k * .55));      // pasek nad lamperią
    plat(w, .11, [x + nx, .055, z + nz], r, farba('--posadzka', .62));          // cokół
  }
  // brama garażowa za autem
  plat(3.7, 2.62, [0, 1.31, TYL + .02], 0, farba('--brama', .62));
  plat(3.5, 2.5, [0, 1.25, TYL + .03], 0, farba('--brama'));
  for (let y = .31; y < 2.4; y += .312) plat(3.5, .022, [0, y, TYL + .04], 0, farba('--brama', .74));

  const ziemia = new T.Mesh(new T.CircleGeometry(45, 48), farba('--posadzka'));
  ziemia.rotation.x = -Math.PI / 2;
  grupa.add(ziemia);
  const linia = farba('--linie');
  for (const x of [-1.5, 1.5]) plat(.09, 6.6, [x, .003, -1.5], 0, linia, true);
  plat(3.09, .09, [0, .003, 1.8], 0, linia, true);

  const cien = new T.Mesh(new T.PlaneGeometry(3.2, 5.4), new T.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: .62, depthWrite: false, toneMapped: false, side: T.DoubleSide,
  }));
  cien.rotation.x = Math.PI / 2;
  cien.position.set(0, .006, -1.4);
  cien.renderOrder = 1;
  cien.visible = false;
  grupa.add(cien);
  return {grupa, farby, cien};
}

/* ---------- materiały ---------- */

const przygaszenie = {value: 0}, tloPrzygaszenia = {value: new T.Color()};

// Wspólny suwak: gdy część jest wybrana, reszta auta blednie.
function zPrzygaszeniem(m, {przygasa = true, obrys = 0} = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uPrzygas = przygasa ? przygaszenie : {value: 0};
    s.uniforms.uObrys = {value: obrys};
    s.uniforms.uTlo = tloPrzygaszenia;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPrzygas, uObrys;uniform vec3 uTlo;')
      .replace('#include <opaque_fragment>', `
        vec3 szary = vec3(dot(outgoingLight, vec3(.3, .59, .11)));
        outgoingLight = mix(outgoingLight, mix(szary, uTlo, .42), uPrzygas * .78);
        float brzeg = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        outgoingLight = mix(outgoingLight, vec3(1., .55, .007), uObrys * .5 * smoothstep(.45, 1., brzeg));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'przygaszenie';
  return m;
}

function kontur() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: {uKolor: {value: new T.Color()}, uSila: {value: 1}},
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 uKolor; uniform float uSila; varying vec3 vN; varying vec3 vV;
      void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(uKolor, uSila * (.035 + .5 * pow(f, 3.2)));
        #include <colorspace_fragment>
      }`,
  });
}

/* ---------- scena ---------- */

// zaslona(): ile dołu sceny zakrywa arkusz teraz i ile przy połowie ekranu. Na laptopie nic.
// naDotyk(): zwraca true, gdy dotknięcie znaczyło coś innego niż wybór części.
export async function stworzScene({canvas, nakladka, zaslona, dane, naDotyk, naWybor, naNazwe, naZadanie, naPostep, naUtrate}) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true, stencil: true, powerPreference: 'high-performance'});
  renderer.toneMapping = T.NeutralToneMapping;
  const scena = new T.Scene();
  const kamera = new T.PerspectiveCamera(28, 1, .1, 90), POL_KATA = Math.tan(14 * RAD);
  const slonce = new T.DirectionalLight(0xffffff, 1.6);
  slonce.position.set(3, 6, 4);
  const lampa = new T.DirectionalLight(0xffffff, 0);          // świeci od spodu, gdy auto jest w górze
  lampa.position.set(1.5, -6, 2.5);
  scena.add(slonce, lampa);
  scena.environment = studio(renderer);
  const {grupa: pokoj, farby, cien} = garaz();
  scena.add(pokoj);

  let szer = 1, wys = 1, zajete = {x: 0, y: 0};                // zajete: lewy dolny róg przycisków
  // Dół płótna leży pod arkuszem. widno: ile sceny widać przy połowie ekranu, zakryte: ile jej ruchomy arkusz przykrywa teraz,
  // listwa: wysokość paska widoków, dol: wszystko, co zajmuje dół.
  let widno = 1, zakryte = 0, listwa = 0, dol = 0;
  const stan = {widok: 'nadwozie', rentgen: false, czesc: null, cel: null};
  const srodowisko = {lakier: new T.Color('#383648'), perla: true, grillWKolorze: true};

  /* --- wczytanie auta --- */
  const razem = fetch('model/info.json').then(r => r.json()).then(i => i.bajty).catch(() => 3.7e6);
  const plik = JSON.parse(new TextDecoder().decode(await pobierz('model/xj.json', razem, naPostep)));
  const gltf = await new Promise((ok, blad) => new T.GLTFLoader().parse(rozpakuj(zBase64(plik.glb)).buffer, '', ok, blad));
  const auto = gltf.scene;
  scena.add(auto);
  auto.updateMatrixWorld(true);

  // Miejsca to punkty przewodnika bez własnej karty na liście, np. próg albo tabliczka z kodem lakieru.
  const miejsca = new Set(dane.miejsca ?? []);
  const czesci = new Map([...dane.czesci, ...miejsca].map(c => [c.id, c]));
  const klucz = c => miejsca.has(c) ? c.id : c.obiekty[0];
  const czescObiektu = new Map();
  for (const c of dane.czesci) for (const o of c.obiekty) czescObiektu.set(o, c);
  const znane = n => czescObiektu.has(n) || n in dane.nazwy || n === 'tlo';

  const siatki = [], wObiekcie = new Map(), wzorce = new Map();
  auto.traverse(o => {
    if (!o.isMesh) return;
    let w = o;
    while (w && !znane(w.name)) w = w.parent;
    const obiekt = w ? w.name : '';
    const c = czescObiektu.get(obiekt);
    o.userData = {obiekt, blacha: !PELNE.test(obiekt) && !(c && c.widok !== 'nadwozie')};
    if (!wzorce.has(o.material.name)) wzorce.set(o.material.name, o.material);
    siatki.push(o);
    podziel(o);
    if (!wObiekcie.has(obiekt)) wObiekcie.set(obiekt, []);
    wObiekcie.get(obiekt).push(o);
  });
  for (const nazwa of ['lakier', 'grill']) {                 // lakier z warstwą bezbarwną
    const w = wzorce.get(nazwa);
    if (w) wzorce.set(nazwa, new T.MeshPhysicalMaterial({name: nazwa, side: w.side, vertexColors: true, clearcoat: 1, clearcoatRoughness: .05}));
  }
  const szklo = wzorce.get('szklo');
  if (szklo) Object.assign(szklo, {transparent: true, depthWrite: false});
  for (const m of wzorce.values()) zPrzygaszeniem(m);
  for (const s of siatki) s.userData.material = wzorce.get(s.material.name);

  const maska = auto.getObjectByName('maska'), podporka = auto.getObjectByName('podporka');
  // Podpórka: pręt stałej długości na osi przy błotniku. Drugi koniec opiera się o maskę i sunie po niej, gdy maska się podnosi.
  const pret = podporka && (() => {
    const pol = podporka.scale.y, os = new T.Vector3(0, pol, 0).applyQuaternion(podporka.quaternion), pion = new T.Vector3(0, 1, 0);
    const stopa = podporka.position.clone().sub(os), koniec = podporka.position.clone().add(os), a = new T.Vector3(), d = new T.Vector3();
    const wzdluz = new T.Vector3(-.64, 1, .06).sub(koniec).normalize();
    return {
      stopa,
      ustaw() {
        a.copy(koniec).sub(maska.position).applyQuaternion(maska.quaternion).add(maska.position).sub(stopa);
        d.copy(wzdluz).applyQuaternion(maska.quaternion);
        const b = a.dot(d), s = -b - Math.sqrt(Math.max(0, b * b - a.lengthSq() + 4 * pol * pol));
        a.addScaledVector(d, s).normalize();
        podporka.quaternion.setFromUnitVectors(pion, a);
        podporka.position.copy(stopa).addScaledVector(a, pol);
      },
    };
  })();
  function ustawMaske(kat) { maska.rotation.x = kat; pret?.ustaw(); }
  const duch = kontur();
  const wyroznione = new Map();
  const wyroznij = m => {
    if (!wyroznione.has(m)) {
      const k = zPrzygaszeniem(m.clone(), {przygasa: false, obrys: 1});
      Object.assign(k, {stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp});
      wyroznione.set(m, k);
    }
    const k = wyroznione.get(m);
    k.color.copy(m.color);
    return k;
  };
  // Części z pierwszych zadań mają ten sam żółty kontur, ale tylko tam, gdzie je widać.
  const zarzace = new Set(), zarzoneMaterialy = new Map();
  const zarzacy = m => {
    if (!zarzoneMaterialy.has(m)) {
      const k = zPrzygaszeniem(m.clone(), {obrys: .5});
      Object.assign(k, {stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp});
      zarzoneMaterialy.set(m, k);
    }
    const k = zarzoneMaterialy.get(m);
    k.color.copy(m.color);
    return k;
  };
  // Zasłonięty kawałek wybranej części prześwituje na żółto, każdy piksel raz.
  const przeswit = new T.MeshBasicMaterial({
    color: '#ffc414', transparent: true, opacity: .55, depthWrite: false, depthFunc: T.GreaterDepth, toneMapped: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp,
  });
  // Kontur: ta sama bryła przesunięta o 2 px w ośmiu kierunkach, tylko poza samą częścią.
  const zrobKontury = depthTest => Array.from({length: 8}, (_, i) => {
    const m = new T.MeshBasicMaterial({
      color: '#ffc414', transparent: true, depthTest, depthWrite: false, toneMapped: false,
      stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc,
    });
    const przesun = {value: new T.Vector2()}, kat = i * Math.PI / 4;
    m.userData.ustaw = () => przesun.value.set(Math.cos(kat) * 4.4 / szer, Math.sin(kat) * 4.4 / wys);
    m.onBeforeCompile = s => {
      s.uniforms.uPrzesun = przesun;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uPrzesun;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.xy += uPrzesun * gl_Position.w;');
    };
    m.customProgramCacheKey = () => 'kontur';
    return m;
  });
  const kontury = zrobKontury(false), konturyZarzacych = zrobKontury(true);
  const przeswity = new T.Group();
  scena.add(przeswity);

  let naciskany = null;                                       // to, co leży pod palcem, zanim palec się podniesie
  function ubierz() {
    const odsloniete = stan.czesc?.odslon ?? [];              // np. koła, gdy pokazujemy hamulce
    const zObrysem = !stan.czesc || stan.czesc.bezObrysu ? null : miejsca.has(stan.czesc) ? stan.czesc.obiekty[0] : stan.cel;
    przeswity.clear();
    for (const s of siatki) {
      const {obiekt, blacha, material} = s.userData;
      const wybrana = obiekt === zObrysem || obiekt === naciskany, zarzy = !stan.czesc && zarzace.has(obiekt) && !(stan.rentgen && blacha);
      const duchem = stan.rentgen && blacha || odsloniete.some(o => obiekt.startsWith(o));
      s.visible = !(stan.rentgen && PODLOGA.test(obiekt)) && !(stan.widok === 'spod' && obiekt === 'zaslona');
      s.renderOrder = wybrana || zarzy ? 2 : 0;
      if (wybrana || zarzy) {
        s.material = wybrana ? wyroznij(material) : zarzacy(material);
        for (const m of wybrana ? [przeswit, ...kontury] : konturyZarzacych) {
          const p = new T.Mesh(s.geometry, m);
          p.matrixAutoUpdate = false;
          p.matrix.copy(s.matrixWorld);
          p.renderOrder = m === przeswit ? 3 : 4;
          przeswity.add(p);
        }
      } else s.material = duchem ? duch : material;
    }
  }

  /* --- punkty, do których prowadzi żółta linia --- */
  const pudlo = nazwa => {
    const b = new T.Box3();
    for (const s of wObiekcie.get(nazwa) ?? []) b.union(new T.Box3().setFromObject(s, true));
    return b;
  };
  const v = new T.Vector3();
  function punktObiektu(nazwa, odSpodu) {                     // środek tej części bryły, którą widać
    const b = pudlo(nazwa), prog = mieszaj(b.max.y, b.min.y, odSpodu ? .8 : .2), suma = new T.Vector3();
    let ile = 0;
    for (const s of wObiekcie.get(nazwa) ?? []) {
      const p = s.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        v.fromBufferAttribute(p, i).applyMatrix4(s.matrixWorld);
        if (odSpodu ? v.y <= prog : v.y >= prog) { suma.add(v); ile++; }
      }
    }
    return ile ? suma.divideScalar(ile) : b.getCenter(suma);
  }
  const punkty = new Map(), srodki = new Map(), zarysy = new Map();
  function dodajPunkt(k, o, c, glowny) {
    const p = glowny && c.punkt ? new T.Vector3(...c.punkt) : punktObiektu(o, c.widok === 'spod');
    punkty.set(k, p);
    srodki.set(k, glowny && c.cel ? new T.Vector3(...c.cel) : c.bezObrysu ? p : pudlo(o).getCenter(new T.Vector3()));
    zarysy.set(k, c.bezObrysu ? [p] : wObiekcie.get(o).flatMap(s => {
      const poz = s.geometry.attributes.position, krok = Math.max(1, Math.floor(poz.count / 60)), w = [];
      for (let i = 0; i < poz.count; i += krok) w.push(new T.Vector3().fromBufferAttribute(poz, i).applyMatrix4(s.matrixWorld));
      return w;
    }));
  }
  for (const c of dane.czesci) c.obiekty.forEach((o, i) => dodajPunkt(o, o, c, i === 0));
  for (const c of miejsca) dodajPunkt(c.id, c.obiekty[0], c, true);
  const kropki = dane.czesci.map(c => {
    const i = document.createElement('i');
    nakladka.kropki.append(i);
    return {c, i, p: punkty.get(c.obiekty[0]), widac: false};
  });

  /* --- kamera --- */
  let zmiana = null, wlasnyKadr = false;                      // wlasnyKadr: ktoś sam ustawił kamerę
  const osMaski = stworzOs(), osPodnosnika = stworzOs();
  const ciasno = () => Math.min(1.7, Math.max(.92, 1.32 * widno / szer));    // węższy ekran, dalsza kamera
  const orbita = stworzOrbite({
    canvas, kamera, odswiez,
    spokojnie: () => spokojnie.matches,
    podloga: () => stan.widok === 'spod' ? -Infinity : pokoj.position.y,
    // O wyborze decyduje to, co było pod palcem w chwili dotknięcia, a nie po puszczeniu: auto mogło się w tym czasie ruszyć.
    trafiony: (x, y, rodzaj) => {
      const r = canvas.getBoundingClientRect();
      x -= r.left;
      y -= r.top;
      podPalcem = {numer: numerPod(x, y), ...pod(x, y, rodzaj)};
      return podPalcem.punkt;
    },
    naWlasnyKadr: () => { wlasnyKadr = true; },
    // Kontur dostaje to, co wybierze puszczenie palca. Nad wysokim arkuszem dotknięcie tylko odsłania scenę.
    naNacisk: tak => {
      const z = zaslona(), {numer, czesc, obiekt} = tak && z.teraz < z.polowa + 1 ? podPalcem : {};
      for (const n of numery) n.i.classList.toggle('wcisniety', n === numer);
      naciskany = !numer && (czesc || /^maska/.test(obiekt)) ? obiekt : null;
      ubierz();
      odswiez();
    },
    naDotkniecie: () => { if (!naDotyk()) dotkniete(podPalcem); },
  });
  const wRuchu = () => orbita.leci || !osMaski.stoi || !osPodnosnika.stoi;
  // Zbliżyć można się o połowę, oddalić zawsze aż do całego auta.
  const granice = r => ({el: GRANICE[stan.widok] ?? GRANICE.inne, r: [Math.max(.6, r * .45), Math.max(r, odleglosc(WIDOKI.nadwozie)) * 1.3]});
  let zwykle = 1;                                             // odległość, od której liczą się granice zbliżania
  function lec({cel, az, el, r}, odpowiedz) {
    const teraz = orbita.teraz();
    wlasnyKadr = false;
    zwykle = r;
    // Dłuższa droga trwa trochę dłużej, żeby oko za nią nadążyło.
    const obrot = Math.hypot(Math.sin((az * RAD - teraz.az) / 2) * 2, el * RAD - teraz.el);
    orbita.lec({cel: [...cel], az: az * RAD, el: el * RAD, r, granice: granice(r)}, odpowiedz ?? 460 + 110 * Math.min(2, obrot));
  }
  // Najmniejsza odległość, z której wszystkie punkty mieszczą się w kadrze.
  const doKadru = {auto: [], komora: [[-.8, 1, .5], [.8, 1, .5], [-.8, 1, -.55], [.8, 1, -.55], [-.8, .62, .6], [.8, .62, .6]].map(p => new T.Vector3(...p))};
  for (const s of siatki) {
    if (!/^(zderzak|dach|maska|klapa|kolo|lusterko|blotnik)/.test(s.userData.obiekt)) continue;
    const p = s.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 1 + Math.floor(p.count / 50)) doKadru.auto.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(s.matrixWorld));
  }
  function odleglosc({cel, az, el, co}) {
    const a = az * RAD, e = el * RAD, srodek = new T.Vector3(...cel);
    const doKamery = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const prawo = new T.Vector3(Math.cos(a), 0, -Math.sin(a)), gora = new T.Vector3().crossVectors(doKamery, prawo);
    const pion = Math.tan(kamera.fov / 2 * RAD), tw = pion * kamera.aspect, th = pion * (1 - dol / wys);
    let r = 0;
    for (const p of doKadru[co]) {
      v.copy(p).sub(srodek);
      r = Math.max(r, v.dot(doKamery) + Math.max(Math.abs(v.dot(prawo)) / tw, Math.abs(v.dot(gora)) / th));
    }
    return r * 1.07;
  }
  const doWidoku = (nazwa, odpowiedz) => lec({...WIDOKI[nazwa], r: odleglosc(WIDOKI[nazwa])}, odpowiedz);

  function doCzesci(c, obiekt, odpowiedz) {
    const [az, el, r] = c.kamera, glowny = obiekt === klucz(c);
    lec({cel: srodki.get(obiekt), az: glowny ? az : orbita.teraz().az / RAD, el, r: r * Math.min(1.4, ciasno())}, odpowiedz);
  }

  // Przy ograniczonym ruchu kamera nie leci. Poprzedni obraz gaśnie na nowym.
  let zdjete = false;
  function przeniknij() {
    if (!spokojnie.matches || zdjete) return;
    const {dawny} = nakladka;
    zdjete = true;
    renderer.render(scena, kamera);                           // po wyświetleniu płótno WebGL jest puste, więc jeszcze raz
    Object.assign(dawny, {width: canvas.width, height: canvas.height});
    dawny.getContext('2d').drawImage(canvas, 0, 0);
    dawny.style.opacity = 1;
  }

  /* --- pętla rysowania: tylko gdy coś się rusza --- */
  let spoczynekId = 0;
  const petla = stworzPetle(1, klatka);
  function odswiez() { petla.rusz(); }
  function klatka(dt, t) {
    if (!osMaski.stoi) { osMaski.krok(dt); ustawMaske(osMaski.x); }
    if (!osPodnosnika.stoi) { osPodnosnika.krok(dt); unies(osPodnosnika.x); }
    orbita.krok(dt);
    kadr();
    let ruch = wRuchu();
    if (zmiana) {                                             // przygaszenie i kontur
      zmiana.t0 ||= t;
      const k = Math.min(1, (t - zmiana.t0) / zmiana.ms);
      przygaszenie.value = mieszaj(zmiana.od, zmiana.na, k);
      duch.uniforms.uSila.value = mieszaj(zmiana.duchOd, 1, k);
      if (k >= 1) zmiana = null;
      ruch = true;
    }
    renderer.render(scena, kamera);
    if (zdjete) {
      zdjete = false;
      nakladka.dawny.style.opacity = '';
      nakladka.dawny.animate({opacity: [1, 0]}, 200);
    }
    rysujNakladke();
    zmierz(t, ruch);
    clearTimeout(spoczynekId);
    ktora = 0;
    inaczej = kropkiGotowe = false;
    if (!ruch) spoczynekId = setTimeout(sprawdzKropki, 90);
    return ruch;
  }

  /* --- płynność: gdy obraz zwalnia, najpierw znika rozmycie pod przyciskami, a dopiero potem ostrość --- */
  let poprzednia = 0, probki = [], gestosc = Math.min(devicePixelRatio || 1, 2), proba = null;
  const pelna = gestosc, zeSzklem = tak => canvas.parentElement.toggleAttribute('data-bez-szkla', !tak);
  const oszczednosci = [
    {jest: () => (s => s.backdropFilter ?? s.webkitBackdropFilter)(getComputedStyle(nakladka.pasek)) !== 'none', wlacz: () => zeSzklem(false), cofnij: () => zeSzklem(true)},
    {jest: () => pelna > 1, wlacz: () => ustawGestosc(Math.max(1, pelna * .72)), cofnij: () => ustawGestosc(pelna)},
  ];
  function zmierz(t, ruch) {
    const dt = t - poprzednia;
    poprzednia = ruch ? t : 0;
    if (!ruch || dt > 250) return;
    probki.push(dt);
    if (probki.length < 45) return;
    probki.sort((a, b) => a - b);
    const typowa = probki[22];
    probki = [];
    if (proba) {                                              // nic to nie dało, więc wraca, co było
      if (typowa > proba.typowa * .85) proba.cofnij();
      proba = null;
    } else if (typowa > 25) {
      while (oszczednosci.length && !oszczednosci[0].jest()) oszczednosci.shift();
      proba = oszczednosci.length ? {typowa, ...oszczednosci.shift()} : null;
      proba?.wlacz();
    }
  }
  function ustawGestosc(g) { gestosc = g; rozmiar(); }

  function rozmiar() {
    const przed = ciasno();
    szer = canvas.clientWidth || 1;
    wys = canvas.clientHeight || 1;
    widno = wys - zaslona().polowa;
    const p = nakladka.przycisk;
    zajete = {x: p.offsetLeft, y: p.offsetTop + p.offsetHeight};
    listwa = widno - nakladka.pasek.offsetTop;
    for (const k of [...kontury, ...konturyZarzacych]) k.userData.ustaw();
    renderer.setPixelRatio(gestosc);
    renderer.setSize(szer, wys, false);
    kamera.aspect = szer / wys;
    kamera.fov = 2 * Math.atan(POL_KATA * wys / widno) / RAD;  // wielkość auta zależy od połowy ekranu, nie od całego płótna
    kadr(przed);
    odswiez();
  }
  // Środek kadru jest nad paskiem widoków. Gdy arkusz opada, auto zjeżdża razem z nim. Powyżej połowy arkusz tylko je przykrywa.
  let uklad = '';
  function kadr(przed = ciasno()) {
    const po = ciasno(), z = zaslona(), ile = Math.min(z.teraz, z.polowa), nowy = [szer, wys, widno, ile, listwa].join();
    if (nowy === uklad) return;
    uklad = nowy;
    zakryte = ile;
    dol = ile + listwa;
    kamera.setViewOffset(szer, wys, 0, dol / 2, szer, wys);
    renderer.setScissorTest(ile > 0);                         // tego, co pod arkuszem, nie rysujemy: 48 px zapasu na szybki ruch
    renderer.setScissor(0, Math.max(0, ile - 48), szer, wys);
    const swoj = stan.czesc || wlasnyKadr, r = swoj ? orbita.domR * po / przed : odleglosc(WIDOKI[stan.widok]);
    zwykle = swoj ? zwykle * po / przed : r;
    orbita.skaluj(r / orbita.domR, granice(zwykle));
  }

  /* --- wybór części --- */
  const promien = new T.Raycaster(), mysz = new T.Vector2();
  const naEkran = p => {
    v.copy(p).project(kamera);
    return {x: (v.x * .5 + .5) * szer, y: (-v.y * .5 + .5) * wys, z: v.z};
  };
  const zPrzodu = p => p.z > -1 && p.z < 1 && p.x > 0 && p.x < szer && p.y > 0 && p.y < wys - zakryte;
  function trafienie(x, y) {
    mysz.set(x / szer * 2 - 1, 1 - y / wys * 2);
    promien.setFromCamera(mysz, kamera);
    const cele = siatki.filter(s => s.visible && s.material !== duch);
    return promien.intersectObjects(cele, false)[0];
  }
  // W prześwietleniu z zewnątrz da się dotknąć tego, co pod maską i pod autem.
  const podBlacha = c => c.widok !== 'nadwozie';
  const widoczne = c => stan.rentgen && stan.widok === 'nadwozie' ? podBlacha(c) : c.widok === stan.widok;
  function pod(x, y, rodzaj = 'mouse') {
    const t = trafienie(x, y), obiekt = t?.object.userData.obiekt ?? '';
    const c = czescObiektu.get(obiekt);
    let najblizej = null, ile = !c ? TOLERANCJA : stan.czesc ? 0 : PRZY_KROPCE[rodzaj] ?? 12;
    for (const k of kropki) {
      if (!k.widac && !stan.rentgen) continue;
      if (!widoczne(k.c)) continue;
      const e = naEkran(k.p), d = Math.hypot(e.x - x, e.y - y);
      if (d < ile) { ile = d; najblizej = k.c; }
    }
    if (najblizej) return {czesc: najblizej, obiekt: najblizej.obiekty.includes(obiekt) ? obiekt : najblizej.obiekty[0], punkt: t?.point};
    return {czesc: c, obiekt, punkt: t?.point};
  }

  let podPalcem = {};
  function dotkniete({numer, czesc, obiekt, punkt}) {
    if (numer) naZadanie(numer.id);
    else if (czesc) naWybor(czesc.id, obiekt);
    else if (obiekt) {
      naNazwe(obiekt, dane.nazwy[obiekt]);
      if (punkt) pokazNazwe(dane.nazwy[obiekt], punkt);
    }
  }
  let ostatniRuch = 0;
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || orbita.leci || e.timeStamp - ostatniRuch < 60) return;
    ostatniRuch = e.timeStamp;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = pod(x, y);
    canvas.classList.toggle('czesc', !!t.czesc || !!numerPod(x, y) || /^maska/.test(t.obiekt));
  });

  /* --- nakładka: kropki, metka, linia --- */
  let nazwa = null, nazwaId = 0;
  function pokazNazwe(tekst, punkt) {
    if (!tekst || stan.czesc) return;
    clearTimeout(nazwaId);
    nazwa = {tekst, punkt: punkt.clone()};
    nazwaId = setTimeout(() => { nazwa = null; odswiez(); }, 2200);
    odswiez();
  }
  // Metka staje obok części, nigdy na niej: z tej strony, z której linia jest najkrótsza.
  const wZakresie = (x, a, b) => Math.min(Math.max(x, a), Math.max(a, b));
  let bok = '';
  function miejsceMetki(e, mw, mh) {
    let x0 = e.x, x1 = e.x, y0 = e.y, y1 = e.y;
    for (const p of zarysy.get(stan.cel)) {
      const q = naEkran(p);
      x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
    }
    const M = 8, G = 24, px = wZakresie(e.x - mw / 2, M, szer - mw - M), py = wZakresie(e.y - mh / 2, M, wys - dol - mh - M);
    let naj = null;
    for (const [nazwa, x, y, kara] of [['gora', px, y0 - G - mh, 0], ['prawo', x1 + G, py, 16], ['lewo', x0 - G - mw, py, 16], ['dol', px, y1 + G, 40]]) {
      if (x < M || y < M || x + mw > szer - M || y + mh > wys - dol - M || x + mw > zajete.x - 6 && y < zajete.y + 6) continue;
      const dx = Math.max(x - e.x, 0, e.x - x - mw), dy = Math.max(y - e.y, 0, e.y - y - mh);
      const koszt = Math.hypot(dx, dy) + kara - (nazwa === bok ? 40 : 0);         // 40 px: bez skakania przy obrocie
      if (!naj || koszt < naj.koszt) naj = {nazwa, x, y, koszt};
    }
    bok = naj?.nazwa ?? '';
    return naj ?? {x: px, y: e.y > (wys - zakryte) / 2 ? Math.max(M, zajete.y + 6) : wys - dol - mh - M};
  }
  // Numery zadań: te same, co na liście „Teraz”. Na widoku nadwozia widać je także przez blachę.
  const ODSTEP_NUMEROW = 34;
  let numery = [];
  function rysujNumery() {
    const juz = [];
    for (const n of numery) {
      const e = naEkran(n.p);
      n.widac = !stan.czesc && (stan.widok === 'nadwozie' || stan.widok === n.c.widok) && zPrzodu(e);
      n.i.classList.toggle('widac', n.widac);
      if (!n.widac) continue;
      for (const q of juz) {
        const dx = e.x - q.x, dy = e.y - q.y, d = Math.hypot(dx, dy);
        if (d < ODSTEP_NUMEROW) {
          e.x = q.x + (d > 1 ? dx / d : 1) * ODSTEP_NUMEROW;
          e.y = q.y + (d > 1 ? dy / d : 0) * ODSTEP_NUMEROW;
        }
      }
      juz.push(e);
      n.x = e.x;
      n.y = e.y;
      n.i.style.translate = `${e.x.toFixed(1)}px ${e.y.toFixed(1)}px`;
    }
  }
  const numerPod = (x, y) => numery.find(n => n.widac && Math.hypot(n.x - x, n.y - y) < 24);
  function rysujNakladke() {
    rysujNumery();
    for (const k of kropki) {
      const e = naEkran(k.p);
      k.i.style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px)`;
      k.i.classList.toggle('widac', k.widac && !stan.czesc && stan.widok === k.c.widok && zPrzodu(e));
    }
    const {metka, odnosnik, cel} = nakladka;
    const tekst = stan.czesc?.nazwa ?? nazwa?.tekst;
    metka.hidden = !tekst;
    if (!tekst) { odnosnik.setAttribute('d', ''); cel.setAttribute('r', 0); return; }
    if (metka.textContent !== tekst) metka.textContent = tekst;
    metka.classList.toggle('sama', !stan.czesc);
    const e = naEkran(stan.czesc ? punkty.get(stan.cel) : nazwa.punkt);
    const mw = metka.offsetWidth, mh = metka.offsetHeight;
    const m = stan.czesc ? miejsceMetki(e, mw, mh)
      : {x: wZakresie(e.x - mw / 2, 8, szer - mw - 8), y: Math.max(e.y - 38 - mh, zajete.y + 6)};
    metka.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`;
    if (!stan.czesc) { odnosnik.setAttribute('d', ''); cel.setAttribute('r', 0); return; }
    const lx = wZakresie(e.x, m.x + (e.x > m.x ? 12 : 0), m.x + mw - (e.x < m.x + mw ? 12 : 0));
    const ly = wZakresie(e.y, m.y, m.y + mh);
    odnosnik.setAttribute('d', `M${lx.toFixed(1)} ${ly.toFixed(1)}L${e.x.toFixed(1)} ${e.y.toFixed(1)}`);
    cel.setAttribute('cx', e.x.toFixed(1));
    cel.setAttribute('cy', e.y.toFixed(1));
    cel.setAttribute('r', 5);
  }
  // Kropka znika, gdy coś zasłania część. Liczone po zatrzymaniu kamery,
  // porcjami po kilka milisekund, żeby nie blokować następnego ruchu palcem.
  let ktora = 0, inaczej = false, kropkiGotowe = false;
  function sprawdzKropki() {
    if (wRuchu()) return;
    const t0 = performance.now();
    while (ktora < kropki.length) {
      if (performance.now() - t0 > 6) { spoczynekId = setTimeout(sprawdzKropki, 0); return; }
      const k = kropki[ktora++];
      const e = widoczne(k.c) && naEkran(k.p);
      let widac = false;
      if (e && zPrzodu(e)) {
        const t = trafienie(e.x, e.y), dal = kamera.position.distanceTo(k.p);
        widac = !t || k.c.obiekty.includes(t.object.userData.obiekt) || t.distance > dal - .05;
      }
      if (widac !== k.widac) { k.widac = widac; inaczej = true; }
    }
    if (inaczej) odswiez(); else kropkiGotowe = true;
  }

  /* --- wygląd --- */
  function pomaluj() {
    const {lakier, perla, grillWKolorze} = srodowisko;
    const l = wzorce.get('lakier'), g = wzorce.get('grill'), k = wzorce.get('lakier_komora');
    const wykonczenie = {metalness: perla ? .28 : 0, roughness: perla ? .38 : .46};
    l.color.copy(lakier);
    Object.assign(l, wykonczenie);
    k?.color.copy(lakier).multiplyScalar(.8);
    if (g) {
      if (grillWKolorze) { g.color.copy(lakier); Object.assign(g, wykonczenie, {clearcoat: 1}); }
      else { g.color.set('#15171a'); Object.assign(g, {metalness: 0, roughness: .55, clearcoat: .25}); }
    }
    odswiez();
  }
  function motyw() {
    for (const [m, nazwaFarby, jasnosc] of farby) m.color.set(css(nazwaFarby)).multiplyScalar(jasnosc);
    renderer.setClearColor(css('--sciana'));
    const noc = css('--noc') === '1';
    scena.environmentIntensity = noc ? .5 : .78;
    slonce.intensity = noc ? .9 : 1.6;
    unies(osPodnosnika.x);
    duch.uniforms.uKolor.value.set(css('--tusz'));
    tloPrzygaszenia.value.set(css('--posadzka'));
    odswiez();
  }

  function zmien() {
    const na = stan.czesc && !stan.czesc.bezObrysu ? 1 : 0;
    zmiana = {od: przygaszenie.value, na, duchOd: stan.rentgen && !stan.czesc ? 2.2 : 1, ms: spokojnie.matches ? 1 : 320, t0: 0};
    odswiez();
  }
  function rusz(os, na, odpowiedz, pokaz) {
    if (spokojnie.matches) { os.ustaw(na); pokaz(na); } else if (os.cel !== na) os.lec(na, odpowiedz);
  }
  const ruszMaske = otwarta => rusz(osMaski, otwarta ? MASKA_OTWARTA : 0, 620, ustawMaske);

  // Auto jedzie w górę: tak naprawdę opada garaż, więc wszystkie punkty na aucie zostają na swoich miejscach.
  function unies(k) {
    const noc = css('--noc') === '1';
    pokoj.position.y = -PODNOSNIK * k;
    lampa.intensity = (noc ? 2.6 : 3.2) * k;
    cien.material.opacity = (noc ? .8 : .6) * (1 - .8 * k);
  }
  const ruszPodnosnik = wGore => rusz(osPodnosnika, wGore ? 1 : 0, 620, unies);

  /* --- to, czego używa reszta strony --- */
  const api = {
    widok(nazwaWidoku, bezLotu) {
      przeniknij();
      stan.widok = nazwaWidoku;
      ruszMaske(nazwaWidoku === 'silnik');
      ruszPodnosnik(nazwaWidoku === 'spod');
      ubierz();
      zmien();
      for (const k of kropki) k.widac = false;
      if (!bezLotu) doWidoku(nazwaWidoku);
      odswiez();
    },
    rentgen(wlaczony) {
      przeniknij();
      stan.rentgen = wlaczony;
      for (const k of kropki) k.widac = false;
      ubierz();
      zmien();
    },
    // widok: gdzie pokazać część, gdy ma to być inne miejsce niż jej własny widok (prześwietlenie)
    wybierz(id, obiekt, widok = czesci.get(id).widok) {
      const c = czesci.get(id);
      przeniknij();
      nazwa = null;
      if (stan.widok !== widok) {
        stan.czesc = c;
        api.widok(widok, true);
      }
      stan.czesc = c;
      stan.cel = obiekt && punkty.has(obiekt) ? obiekt : klucz(c);
      ubierz();
      zmien();
      doCzesci(c, stan.cel);
    },
    odznacz() {
      if (!stan.czesc) return;
      przeniknij();
      stan.czesc = null;
      ubierz();
      zmien();
      doWidoku(stan.widok);
    },
    // lista: [{id zadania, nr, czesc, status}]
    zadania(lista) {
      zarzace.clear();
      numery = lista.filter(n => czesci.has(n.czesc)).map(n => {
        const c = czesci.get(n.czesc), i = document.createElement('b');
        i.textContent = n.nr;
        i.dataset.status = n.status;
        if (!miejsca.has(c)) zarzace.add(klucz(c));
        return {...n, c, i, p: punkty.get(klucz(c)), widac: false};
      });
      nakladka.numery.replaceChildren(...numery.map(n => n.i));
      ubierz();
      odswiez();
    },
    pokazNazwe: (obiekt, tekst) => pokazNazwe(tekst, pudlo(obiekt).getCenter(new T.Vector3())),
    lakier(kolor, perla) { srodowisko.lakier.set(kolor); srodowisko.perla = perla; pomaluj(); },
    grill(wKolorze) { srodowisko.grillWKolorze = wKolorze; pomaluj(); },
    motyw,
    zaslonieto() { const z = zaslona(); if (Math.min(z.teraz, z.polowa) !== zakryte) odswiez(); },   // arkusz się ruszył
    stan: () => ({widok: stan.widok, rentgen: stan.rentgen, czesc: stan.czesc?.id ?? null}),
    // do testów: czy scena stoi i gdzie na ekranie jest część
    test: {
      spokoj: () => !wRuchu() && !zmiana && !petla.czeka && kropkiGotowe,
      kamera: id => doCzesci(czesci.get(id), klucz(czesci.get(id)), 0),
      poz: () => kamera.position.toArray(),
      ustaw: k => { orbita.ustaw(k); odswiez(); },
      orbita: () => ({...orbita.teraz(), leci: orbita.leci, maska: osMaski.x, podnosnik: osPodnosnika.x}),
      dotkniete: (x, y) => trafienie(x, y)?.point.toArray(),
      naEkran: p => naEkran(new T.Vector3(...p)),
      podporka: () => [pret.stopa, podporka.position.clone().multiplyScalar(2).sub(pret.stopa)].map(p => p.toArray()),
      widno: () => ({wys, zakryte, dol}),
      kolory: () => ['lakier', 'grill'].map(n => '#' + wzorce.get(n).color.getHexString()),
      nacisk: () => numery.find(n => n.i.classList.contains('wcisniety'))?.id ?? naciskany,
      kropki: () => kropki.filter(k => k.i.classList.contains('widac')).map(k => k.c.id),
      gdzie: id => naEkran(punkty.get(klucz(czesci.get(id)))),
      pod: (x, y) => { const t = pod(x, y); return {czesc: t.czesc?.id ?? null, obiekt: t.obiekt}; },
      // odsłonięta część powierzchni zwróconej do kamery i najbardziej środkowy z odsłoniętych punktów
      widac(id) {
        const c = czesci.get(id), n = new T.Vector3(), odsloniete = [];
        let razem = 0;
        for (const s of wObiekcie.get(c.obiekty[0])) {
          const {position, normal} = s.geometry.attributes;
          for (let i = 0; i < position.count; i += Math.max(1, Math.floor(position.count / 40))) {
            const w = new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(s.matrixWorld);
            n.fromBufferAttribute(normal, i).transformDirection(s.matrixWorld);
            if (n.dot(kamera.position.clone().sub(w)) <= 0) continue;
            const e = naEkran(w), t = zPrzodu(e) && trafienie(e.x, e.y);
            razem++;
            if (t && c.obiekty.includes(t.object.userData.obiekt)) odsloniete.push(w);
          }
        }
        const srodek = odsloniete.reduce((a, w) => a.add(w), new T.Vector3()).divideScalar(odsloniete.length || 1);
        odsloniete.sort((a, b) => a.distanceTo(srodek) - b.distanceTo(srodek));
        return {ile: razem ? odsloniete.length / razem : 0, punkt: odsloniete[0]?.toArray().map(x => +x.toFixed(3))};
      },
      // co naprawdę leży pod kotwicą metki, bez 30 px tolerancji
      kotwica(id) { const e = this.gdzie(id); return {na: trafienie(e.x, e.y)?.object.userData.obiekt, punkt: this.widac(id).punkt}; },
      renderer,
    },
  };

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); naUtrate?.(true); });
  canvas.addEventListener('webglcontextrestored', () => { scena.environment = studio(renderer); naUtrate?.(false); odswiez(); });

  pomaluj();
  motyw();
  ubierz();
  rozmiar();
  new ResizeObserver(rozmiar).observe(canvas);

  // Cień jest dodatkiem: gdy się nie wczyta, auto stoi bez niego.
  new T.TextureLoader().load('model/cien.png', t => { cien.material.alphaMap = t; cien.material.needsUpdate = true; cien.visible = true; odswiez(); });

  // Jedyny ruch bez pytania: krótki najazd na początku.
  const start = WIDOKI.nadwozie;
  const r0 = odleglosc(start);
  orbita.ustaw({cel: start.cel, az: 96 * RAD, el: 7 * RAD, r: r0 * 1.12, granice: granice(r0)});
  // Kontur i prześwietlenie pojawiają się dopiero pod palcem. Ich shadery powstają już teraz, żeby pierwsze dotknięcie nie przycięło obrazu.
  const naZapas = new T.Group();
  naZapas.visible = false;
  for (const m of [przeswit, kontury[0], duch]) naZapas.add(new T.Mesh(siatki[0].geometry, m));
  scena.add(naZapas);
  // Najwyżej 4 s: gdyby przeglądarka nie zgłosiła końca, auto i tak się pokaże.
  await Promise.race([renderer.compileAsync(scena, kamera).catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]);
  scena.remove(naZapas);
  doWidoku('nadwozie', 1000);
  return api;
}
