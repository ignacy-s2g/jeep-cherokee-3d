// Udaje w testach window.claude: bazę, zapis plików, zdjęcia i podmianę strony na nową wersję. Baza leży w localStorage, więc dwa okna
// tej samej przeglądarki widzą te same dane, tak jak telefon i komputer na prawdziwej stronie.
// Tryby: normalnie, brak (tu nie ma bazy), milczy (nikt nie odpowiada), odmowa (zapis odrzucony).
module.exports = function udawanyClaude({tryb = 'normalnie', baza = {}, pliki = 'zapisuje'} = {}) {
  const KLUCZ = 'udawana-baza';
  if (localStorage.getItem(KLUCZ) === null) localStorage.setItem(KLUCZ, JSON.stringify(baza));
  const czytaj = () => JSON.parse(localStorage.getItem(KLUCZ));
  const kanal = new BroadcastChannel(KLUCZ), sluchacze = new Set();
  const powiadom = () => sluchacze.forEach(f => f());
  kanal.onmessage = powiadom;
  const zmien = f => { const b = czytaj(); f(b); localStorage.setItem(KLUCZ, JSON.stringify(b)); powiadom(); kanal.postMessage(1); };
  const ster = window.udawany = {tryb, pliki, zapisane: [], wyslane: [], usuniete: [], zapisow: 0, czytaj, zmien};
  const zamroz = o => { if (o && typeof o === 'object') { Object.values(o).forEach(zamroz); Object.freeze(o); } return o; };
  const wycinek = (sciezka, tresc) => zamroz({
    id: sciezka.split('/').at(-1), exists: tresc !== undefined, data: () => tresc && zamroz(structuredClone(tresc)),
    metadata: {fromCache: false, hasPendingWrites: false},
  });
  const pisz = async f => {
    ster.zapisow++;
    if (ster.tryb === 'milczy') return new Promise(() => {});
    await new Promise(ok => setTimeout(ok, 5));
    if (ster.tryb === 'odmowa') throw {code: 'invalid_argument', message: 'write refused'};
    zmien(f);
  };
  const sluchaj = (daj, dalej) => {
    let stare = null;
    const f = () => { if (ster.tryb === 'milczy') return; const w = daj(), n = JSON.stringify([w.exists, w.docs?.map(d => [d.id, d.data()]), w.data?.()]); if (n !== stare) { stare = n; dalej(w); } };
    sluchacze.add(f);
    setTimeout(f, 5);
    return () => sluchacze.delete(f);
  };
  const segmenty = (s, parzyste) => { if (!s || s.split('/').length % 2 !== (parzyste ? 0 : 1)) throw new TypeError(`zła ścieżka: ${s}`); };
  const doc = sciezka => {
    segmenty(sciezka, true);
    const daj = () => wycinek(sciezka, czytaj()[sciezka]);
    return {
      id: sciezka.split('/').at(-1), path: sciezka, get: async () => daj(), onSnapshot: dalej => sluchaj(daj, dalej),
      set: d => pisz(b => { b[sciezka] = JSON.parse(JSON.stringify(d)); }),
      update: d => pisz(b => { if (!b[sciezka]) throw {code: 'invalid_argument', message: 'missing'}; Object.assign(b[sciezka], JSON.parse(JSON.stringify(d))); }),
      delete: () => pisz(b => { delete b[sciezka]; }),
    };
  };
  const collection = zbior => {
    segmenty(zbior, false);
    const daj = () => {
      const b = czytaj(), docs = Object.keys(b).filter(k => k.startsWith(`${zbior}/`) && k.split('/').length === zbior.split('/').length + 1).sort().map(k => wycinek(k, b[k]));
      return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: false, hasPendingWrites: false}};
    };
    return {path: zbior, doc: id => doc(`${zbior}/${id ?? Math.random().toString(36).slice(2, 12)}`), get: async () => daj(), onSnapshot: dalej => sluchaj(daj, dalej)};
  };
  const downloads = {save: async ({filename, data}) => {
    if (ster.pliki !== 'zapisuje') throw {code: ster.pliki, message: 'save refused'};
    ster.zapisane.push({filename, data: typeof data === 'string' ? data : await new Response(data).text()});
    return {status: 'saved'};
  }};
  const assets = {
    upload: async plik => {
      if (ster.tryb === 'odmowa') throw {code: 'invalid_argument', message: 'upload refused'};
      const obraz = await createImageBitmap(plik), id = `zdj${Math.random().toString(36).slice(2, 10)}`;
      ster.wyslane.push({id, typ: plik.type, bajty: plik.size, szer: obraz.width, wys: obraz.height});
      return {id, url: `/_blob/${id}`, sizeBytes: plik.size, contentType: plik.type};
    },
    delete: async id => { ster.usuniete.push(id); },
  };
  // Nowa wersja strony: Claude pyta o stan, wczytuje stronę od nowa i oddaje go po starcie.
  const HOT = 'udawany-stan';
  let migawka = () => ({});
  const hot = {snapshot: f => { migawka = f; }, ready: f => { const d = sessionStorage.getItem(HOT); sessionStorage.removeItem(HOT); f(d ? JSON.parse(d) : {}); }};
  ster.nowaWersja = () => { sessionStorage.setItem(HOT, JSON.stringify(migawka())); location.reload(); };
  const uslugi = {db: {doc, collection}, downloads, assets};
  for (const u of Object.values(uslugi)) Object.freeze(u);
  window.claude = Object.freeze({hot: Object.freeze(hot), use: async nazwa => ster.tryb === 'brak' ? null : uslugi[nazwa] ?? null});
};
