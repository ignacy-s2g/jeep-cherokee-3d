// Zdjęcia do wpisów. Zmniejszamy je w telefonie: 1600 px wystarcza, żeby porównać to samo miejsce po roku,
// a przerysowany plik nie zawiera już współrzędnych, w których zrobiono zdjęcie.
const BOK = 1600, LIMIT = 60000;

async function zmniejsz(plik) {
  const obraz = new Image(), adres = URL.createObjectURL(plik), plotno = document.createElement('canvas');
  try {                                                        // obrazek, nie createImageBitmap: starsze Safari nie obraca w nim zdjęć
    obraz.src = adres;
    await obraz.decode();
    const {naturalWidth: w, naturalHeight: h} = obraz, k = Math.min(1, BOK / Math.max(w, h));
    plotno.width = Math.round(w * k);
    plotno.height = Math.round(h * k);
    plotno.getContext('2d').drawImage(obraz, 0, 0, plotno.width, plotno.height);
  } catch { throw {code: 'zdjecie'}; } finally { URL.revokeObjectURL(adres); }
  return new Promise((ok, zle) => plotno.toBlob(b => b ? ok(b) : zle({code: 'zdjecie'}), 'image/jpeg', .82));
}

export function stworzZdjecia(claude = globalThis.claude) {
  const pliki = (claude?.use?.('assets') ?? Promise.resolve(null)).catch(() => null);
  return {
    gotowe: pliki.then(Boolean),
    adres: id => `/_blob/${id}`,
    async wyslij(plik) {
      const b = await zmniejsz(plik);
      let z;
      const cisza = new Promise((_, zle) => { z = setTimeout(() => zle({code: 'cisza'}), LIMIT); });
      try { return (await Promise.race([(await pliki).upload(b), cisza])).id; } finally { clearTimeout(z); }
    },
    async usun(numery) { for (const id of numery) await (await pliki)?.delete(id).catch(() => {}); },
  };
}
