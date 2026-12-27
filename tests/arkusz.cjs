// Arkusz na telefonie: palec, rzuty, pisanie i układ przy każdej wysokości.
const {otworz, spokoj} = require('./serwer.cjs');
const {przyklad} = require('./przyklad.cjs');
const {KLATKA, blisko, film} = require('./gesty.cjs');

const ZAKLADKA_ZADANIA = '[data-zakladka=zadania]';

module.exports = ({sprawdz, uklad}) => {
  // Wszystko, co jeździ razem: krawędź arkusza, środek kadru (tam, gdzie patrzy kamera), pasek widoków i lista.
  const stan = s => s.evaluate(() => {
    const scena = document.getElementById('scena').getBoundingClientRect(), a = document.getElementById('arkusz').getBoundingClientRect();
    const t = window.scenaTest.test, pasek = document.getElementById('widoki').getBoundingClientRect();
    return {
      wys: scena.bottom - a.top, dol: a.bottom, calosc: scena.height, srodek: t.naEkran(t.orbita().cel).y, pasek: scena.bottom - pasek.bottom,
      lista: document.getElementById('panel').scrollTop, przykryta: document.getElementById('scena').hasAttribute('data-przykryta'), opis: document.getElementById('uchwyt').getAttribute('aria-label'),
    };
  });
  const wysokosci = c => ({nisko: 132, polowa: Math.round(c / 2), wysoko: c - 64});
  const uchwyt = async s => { const r = await s.locator('#uchwyt').boundingBox(); return {x: r.x + r.width / 2, y: r.y + 25}; };
  // Przejścia CSS idą prawdziwym zegarem, nie zatrzymanym.
  const az = async f => { for (let i = 0; i < 40; i++) { if (await f()) return true; await new Promise(ok => setTimeout(ok, 50)); } return false; };
  const klawisz = (s, k) => s.evaluate(k => document.getElementById('uchwyt').dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true})), k);

  async function palecNaUchwycie(b, srv) {
    const f = await film(b, srv, {claude: {baza: przyklad()}}), {s, palec, klatki, stoi, nacisnij} = f;
    await stoi();
    const p0 = await stan(s), H = wysokosci(p0.calosc);
    let teraz = p0;
    const gdzie = async () => { await klatki(40); await stoi(); teraz = await stan(s); return Object.keys(H).find(k => blisko(teraz.wys, H[k], .6)); };
    sprawdz('arkusz: strona otwiera się z arkuszem na pół ekranu', blisko(p0.wys, H.polowa, .6), JSON.stringify(p0));

    // Palec prowadzi arkusz, a razem z nim auto i przyciski widoków, w tej samej klatce.
    let u = await uchwyt(s), blad = 0, bladAuta = 0, bladPaska = 0;
    await palec.na(u.x, u.y);
    for (let i = 1; i <= 12; i++) {
      await palec.do(u.x, u.y + 14 * i);
      await klatki();
      const p = await stan(s);
      blad = Math.max(blad, Math.abs(p.wys - (H.polowa - 14 * i)));
      bladAuta = Math.max(bladAuta, Math.abs(p.srodek - p0.srodek - 7 * i));
      bladPaska = Math.max(bladPaska, Math.abs(p.pasek - p.wys - 16));
    }
    sprawdz('arkusz: idzie za palcem co do piksela', blad < .6, `${blad.toFixed(2)} px`);
    sprawdz('arkusz: auto zostaje na środku tego, co widać, w tej samej klatce', bladAuta < 1, `${bladAuta.toFixed(2)} px`);
    sprawdz('arkusz: przyciski widoków jadą na jego krawędzi', bladPaska < .6, `${bladPaska.toFixed(2)} px`);
    await klatki(10);
    await palec.precz();
    sprawdz('arkusz: puszczony wolno staje na najbliższej wysokości', await gdzie() === 'nisko', `${teraz.wys}`);
    sprawdz('arkusz: opis dla czytnika ekranu mówi, jak stoi', /zwinięty/.test(teraz.opis), teraz.opis);

    // Rzuty: arkusz staje tam, dokąd by doleciał.
    const wyniki = [];
    for (const [skad, v, cel] of [['nisko', .45, 'polowa'], ['nisko', 1.3, 'wysoko'], ['wysoko', -.5, 'polowa'], ['wysoko', -1.4, 'nisko'], ['nisko', .1, 'nisko'], ['polowa', .6, 'wysoko'], ['polowa', -.5, 'nisko']]) {
      while (await gdzie() !== skad) await klawisz(s, teraz.wys < H[skad] ? 'ArrowUp' : 'ArrowDown');
      u = await uchwyt(s);
      await palec.na(u.x, u.y);
      let y = u.y;
      for (let i = 1; i <= 6; i++) { y -= v * KLATKA; await palec.do(u.x, y); await klatki(); }
      const przed = (await stan(s)).wys;
      await palec.precz();
      await klatki();
      const pierwsza = ((await stan(s)).wys - przed) / KLATKA, koniec = await gdzie();
      wyniki.push({skad, v, cel, koniec, pierwsza});
    }
    sprawdz('arkusz: rzut wybiera wysokość, do której by doleciał', wyniki.every(w => w.koniec === w.cel), wyniki.filter(w => w.koniec !== w.cel).map(w => `${w.skad} ${w.v}: ${w.koniec} zamiast ${w.cel}`).join(', '));
    const rzuty = wyniki.filter(w => Math.abs(w.v) > .4);
    sprawdz('arkusz: po puszczeniu nie zwalnia, tylko leci dalej w tę samą stronę', rzuty.every(w => w.pierwsza / w.v > .95), rzuty.map(w => (w.pierwsza / w.v).toFixed(2)).join(' '));

    // Złapany w locie staje pod palcem i idzie dalej za nim.
    while (await gdzie() !== 'polowa') await klawisz(s, teraz.wys < H.polowa ? 'ArrowUp' : 'ArrowDown');
    await nacisnij('#uchwyt');
    await klatki(7);
    const wLocie = await stan(s);
    u = await uchwyt(s);
    await palec.na(u.x, u.y);
    await klatki(6);
    const zlapany = await stan(s);
    await palec.do(u.x, u.y + 30);
    await klatki();
    const pociagniety = await stan(s);
    sprawdz('arkusz: złapany w locie nie skacze', wLocie.wys > H.polowa + 20 && wLocie.wys < H.wysoko - 20 && blisko(zlapany.wys, wLocie.wys, .6) && blisko(pociagniety.wys, wLocie.wys - 30, .6), `${wLocie.wys} ${zlapany.wys} ${pociagniety.wys}`);
    await klatki(8);
    await palec.precz();
    await gdzie();

    // Opór nad najwyższą wysokością.
    while (await gdzie() !== 'wysoko') await klawisz(s, 'ArrowUp');
    sprawdz('arkusz: przy najwyższej wysokości przyciski sceny znikają też dla klawiatury', teraz.przykryta && await az(() => s.evaluate(() => ['#lakier', '#rentgen', '#widoki button'].every(w => getComputedStyle(document.querySelector(w)).visibility === 'hidden'))));
    u = await uchwyt(s);
    await palec.na(u.x, u.y);
    for (let i = 1; i <= 5; i++) { await palec.do(u.x, u.y - 12 * i); await klatki(); }
    const ponad = (await stan(s)).wys - H.wysoko;
    await klatki(8);
    await palec.precz();
    sprawdz('arkusz: za granicą stawia opór i wraca', ponad > 8 && ponad < 40 && await gdzie() === 'wysoko', `${ponad.toFixed(1)} px`);

    // Stuknięcie w uchwyt i w pasek sceny, który został u góry.
    await palec.na(195, 40);
    await klatki(2);
    await palec.precz();
    sprawdz('arkusz: dotknięcie resztki sceny ją odsłania i niczego nie wybiera', await gdzie() === 'polowa' && !(await s.evaluate(() => window.scenaTest.stan())).czesc);
    const po = [];
    for (let i = 0; i < 3; i++) { u = await uchwyt(s); await palec.na(u.x, u.y); await klatki(3); await palec.precz(); po.push(await gdzie()); }
    sprawdz('arkusz: stuknięcie w uchwyt: wysoko, połowa, wysoko', po.join() === 'wysoko,polowa,wysoko', po.join());
    sprawdz('arkusz: konsola bez błędów', !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await f.k.close();
  }

  // Na treści: co jest przewijaniem listy, a co ciągnięciem arkusza.
  async function palecNaTresci(b, srv) {
    const f = await film(b, srv, {claude: {baza: przyklad()}}), {s, klatki, stoi, surowy} = f;
    await stoi();
    const H = wysokosci((await stan(s)).calosc);
    async function przeciagnij(dy, x = 195) {
      const r = await s.locator('#panel').boundingBox(), y = r.y + Math.min(60, r.height / 2) + (dy < 0 && r.height > 200 ? 200 : 0);
      await surowy('touchStart', x, y);
      let w = [];
      for (let i = 1; i <= 8; i++) { await surowy('touchMove', x, y + dy * i / 8); await klatki(); w.push((await stan(s)).wys); }
      await klatki(8);
      await surowy('touchEnd');
      await klatki(60);
      await stoi();
      return {...await stan(s), w};
    }
    const a = await przeciagnij(-150);
    sprawdz('lista przy połowie ekranu: palec w górę przewija listę, arkusz stoi', a.lista > 60 && blisko(a.wys, H.polowa, .6), `lista ${a.lista}, arkusz ${a.wys}`);
    const c = await przeciagnij(60);
    sprawdz('lista przewinięta: palec w dół przewija ją z powrotem, arkusz stoi', c.lista < a.lista && blisko(c.wys, H.polowa, .6), `lista ${c.lista}, arkusz ${c.wys}`);
    await s.evaluate(() => { document.getElementById('panel').scrollTop = 0; });
    const d = await przeciagnij(170);
    sprawdz('lista na samej górze: palec w dół ciągnie arkusz', d.lista === 0 && d.w[7] < H.polowa - 140 && blisko(d.wys, H.nisko, .6), `w trakcie ${d.w[7]}, na końcu ${d.wys}`);
    const e = await przeciagnij(-60);
    sprawdz('zwinięty arkusz: palec w górę go podnosi, a lista się nie przewija', e.lista === 0 && e.w[7] > H.nisko + 30, `w trakcie ${e.w[7]}, na końcu ${e.wys}, lista ${e.lista}`);

    // Zwinięty: dotknięcie części go podnosi, zmiana widoku nie.
    while (!blisko((await stan(s)).wys, H.nisko, .6)) { await klawisz(s, 'ArrowDown'); await klatki(60); }
    await f.nacisnij('#widoki [data-widok=silnik]');
    await stoi();
    sprawdz('zwinięty arkusz: zmiana widoku go nie rusza', blisko((await stan(s)).wys, H.nisko, .6));
    const cz = await s.evaluate(() => {
      const r = document.getElementById('plotno').getBoundingClientRect(), t = window.scenaTest.test;
      for (let y = 120; y < r.height - 210; y += 8) for (let x = 30; x < r.width - 30; x += 8) {
        const o = t.pod(x, y);
        if (o.czesc && document.elementFromPoint(r.x + x, r.y + y)?.id === 'plotno') return {x: r.x + x, y: r.y + y, id: o.czesc};
      }
    });
    await f.palec.na(cz.x, cz.y);
    await klatki(2);
    await f.palec.precz();
    await klatki(60);
    await stoi();
    const g = await stan(s);
    sprawdz('zwinięty arkusz: dotknięta część podnosi go do połowy', blisko(g.wys, H.polowa, .6) && await s.isVisible('#karta h2') && (await s.evaluate(() => window.scenaTest.stan())).czesc === cz.id, `${g.wys}`);
    sprawdz('arkusz i treść: konsola bez błędów', !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await f.k.close();
  }

  // iPhone oddaje gest stronie tylko wtedy, gdy strona zatrzyma już pierwszy ruch palca. Chromium jest łagodniejsze, więc
  // sprawdzamy to na zdarzeniach złożonych ręcznie: co strona zatrzymała i co z tego wyszło.
  async function pierwszyRuch(b, srv) {
    const f = await film(b, srv, {claude: {baza: przyklad()}}), {s, klatki, stoi, nacisnij} = f;
    await stoi();
    const H = wysokosci((await stan(s)).calosc);
    const gest = (wzor, ruchy) => s.evaluate(([wzor, ruchy]) => {
      const el = document.querySelector(wzor), r = el.getBoundingClientRect(), x = r.x + Math.min(40, r.width / 2), y = r.y + r.height / 2;
      const wyslij = (typ, dx, dy) => {
        const t = new Touch({identifier: 5, target: el, clientX: x + dx, clientY: y + dy}), e = new TouchEvent(typ, {bubbles: true, cancelable: true, touches: typ === 'touchend' ? [] : [t], changedTouches: [t]});
        el.dispatchEvent(e);
        return e.defaultPrevented;
      };
      wyslij('touchstart', 0, 0);
      const zatrzymane = ruchy.map(([dx, dy]) => wyslij('touchmove', dx, dy));
      return {zatrzymane, koniec: wyslij('touchend', ...ruchy.at(-1) ?? [0, 0])};
    }, [wzor, ruchy]);
    const karta = async () => { await klatki(4); return s.evaluate(() => !document.getElementById('karta').hidden && document.querySelector('#karta h2').textContent); };
    const wiersz = '#teraz [data-zadanie]';

    let g = await gest(wiersz, [[0, 1], [0, 2]]);
    const otwarta = await karta();
    sprawdz('pierwszy ruch: drżący palec na górze listy dalej otwiera wiersz', g.zatrzymane[0] && g.koniec && otwarta === await s.evaluate(() => document.querySelector('#teraz [data-zadanie] span').firstChild.data), JSON.stringify([g, otwarta]));
    sprawdz('pierwszy ruch: i nie rusza arkusza', blisko((await stan(s)).wys, H.polowa, .6), `${(await stan(s)).wys}`);
    await nacisnij('#panel #wroc');
    await klatki(40);
    g = await gest(wiersz, [[0, -1], [0, -12]]);
    sprawdz('pierwszy ruch: w górę przy połowie ekranu należy do listy', !g.zatrzymane.some(Boolean) && !g.koniec, JSON.stringify(g));
    g = await gest(wiersz, [[2, 0], [14, 3]]);
    sprawdz('pierwszy ruch: w bok zostaje przeglądarce', !g.zatrzymane.some(Boolean), JSON.stringify(g));
    g = await gest(wiersz, [[0, 1], [0, 10], [0, 40]]);
    sprawdz('pierwszy ruch: w dół na samej górze listy od razu bierze arkusz', g.zatrzymane.every(Boolean) && await karta() === false, JSON.stringify(g));
    await klatki(60);
    while (!blisko((await stan(s)).wys, H.nisko, .6)) { await klawisz(s, 'ArrowDown'); await klatki(60); }
    g = await gest(wiersz, [[0, -1], [0, -10]]);
    sprawdz('pierwszy ruch: w górę na zwiniętym arkuszu od razu bierze arkusz', g.zatrzymane.every(Boolean), JSON.stringify(g));
    await klatki(60);

    // Pola formularza przeglądarka obsługuje sama, dopóki ruch nie jest wyraźny.
    await klawisz(s, 'ArrowUp');
    await nacisnij(ZAKLADKA_ZADANIA);
    await nacisnij('#zadania [data-zadanie=olej]');
    await nacisnij('#karta .akcje .glowny');
    await klatki(60);
    g = await gest('#dzien', [[0, 1], [0, 3]]);
    sprawdz('pierwszy ruch: drgnięcie na dacie zostaje przeglądarce', !g.zatrzymane.some(Boolean) && !g.koniec, JSON.stringify(g));
    const szybko = '#karta .wybor label:nth-of-type(2)', wybor = await s.locator(szybko).count();
    if (wybor) { await gest(szybko, [[0, 1]]); sprawdz('pierwszy ruch: drżący palec dalej zaznacza odpowiedź', await s.locator(`${szybko} input`).isChecked()); }
    await s.evaluate(() => { document.getElementById('panel').scrollTop = 0; });
    g = await gest('#zrobione-km', [[0, 1]]);
    await klatki(60);
    sprawdz('pierwszy ruch: dotknięte pole dostaje kursor, a arkusz staje wysoko', await s.evaluate(() => document.activeElement.id) === 'zrobione-km' && blisko((await stan(s)).wys, H.wysoko, .6), `${JSON.stringify(g)} ${(await stan(s)).wys}`);
    const u = await uchwyt(s);
    await f.palec.na(u.x, u.y);
    for (let i = 1; i <= 6; i++) { await f.palec.do(u.x, u.y + 50 * i); await klatki(); }
    await klatki(8);
    await f.palec.precz();
    await klatki(60);
    sprawdz('pisanie: arkusz ściągnięty w dół zabiera ze sobą klawiaturę', !await s.evaluate(() => document.activeElement.matches('input, textarea')) && blisko((await stan(s)).wys, H.polowa, .6), `${(await stan(s)).wys}`);
    sprawdz('pierwszy ruch: konsola bez błędów', !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await f.k.close();
  }

  // Przycisk myszy puszczony poza ramką strony: zdarzenie nie dochodzi, a mysz wraca już bez przycisku.
  async function zgubionaMysz(b, srv) {
    const f = await film(b, srv, {w: 700, h: 900, dotyk: false}), {s, klatki, stoi, poza} = f;
    await stoi();
    const mysz = (id, typ, x, y, buttons) => s.evaluate(([id, typ, x, y, buttons]) => document.getElementById(id).dispatchEvent(new PointerEvent(typ, {bubbles: true, pointerId: 77, pointerType: 'mouse', button: typ === 'pointerdown' ? 0 : -1, buttons, clientX: x, clientY: y})), [id, typ, x, y, buttons]);
    const u = await uchwyt(s), przed = await stan(s);
    await mysz('uchwyt', 'pointerdown', u.x, u.y, 1);
    for (const d of [40, 80, 120]) { await mysz('uchwyt', 'pointermove', u.x, u.y + d, 1); await klatki(); }
    const wRece = await stan(s);
    await mysz('uchwyt', 'pointermove', u.x, u.y - 300, 0);
    await klatki(60);
    const po = (await stan(s)).wys;
    await mysz('uchwyt', 'pointermove', u.x, u.y + 200, 0);
    await klatki(60);
    sprawdz('zgubiona mysz: arkusz przestaje za nią iść i staje na którejś wysokości', blisko(wRece.wys, przed.wys - 120, .6) && Object.values(wysokosci(przed.calosc)).some(h => blisko(h, po, .6)) && (await stan(s)).wys === po, `${wRece.wys} ${po} ${(await stan(s)).wys}`);
    await stoi();
    await mysz('plotno', 'pointerdown', 350, 200, 1);
    for (const d of [30, 60]) { await mysz('plotno', 'pointermove', 350 + d, 200, 1); await klatki(); }
    const obrot = await poza();
    await mysz('plotno', 'pointermove', 80, 200, 0);
    await klatki(200);
    const potem = await poza();
    await mysz('plotno', 'pointermove', 600, 200, 0);
    await klatki(20);
    sprawdz('zgubiona mysz: auto przestaje się za nią obracać', !potem.leci && (await poza()).az === potem.az && Math.sign(potem.az - obrot.az) <= 0 && !await s.evaluate(() => document.getElementById('plotno').classList.contains('trzyma')), JSON.stringify([obrot.az, potem.az, (await poza()).az]));
    await f.k.close();
  }

  // Pisanie: w chwili ustawienia kursora pole stoi już tam, gdzie zostanie, a obraz dojeżdża bez skoku.
  async function pisanie(b, srv) {
    const f = await film(b, srv, {claude: {baza: przyklad()}}), {s, palec, klatki, stoi, nacisnij} = f;
    await stoi();
    const H = wysokosci((await stan(s)).calosc);
    await s.evaluate(() => {
      window.kursor = [];
      addEventListener('focusin', e => { if (e.target.matches('input, textarea')) { const r = e.target.getBoundingClientRect(); window.kursor.push({id: e.target.id, y: r.top, dol: innerHeight}); } }, true);
    });
    const gora = id => s.evaluate(id => document.getElementById(id).getBoundingClientRect().top, id);
    await nacisnij(ZAKLADKA_ZADANIA);
    await nacisnij('#zadania [data-zadanie=olej]');
    await nacisnij('#karta .akcje .glowny');
    await klatki(40);
    const pole = await s.evaluate(() => { const p = document.querySelector('#karta input[inputmode=numeric]'); p.scrollIntoView({block: 'center'}); const r = p.getBoundingClientRect(); return {id: p.id, x: r.x + 60, y: r.y + r.height / 2, gora: r.top}; });
    await palec.na(pole.x, pole.y);
    await klatki(3);
    await palec.precz();
    const tor = [await gora(pole.id)];
    for (let i = 0; i < 60; i++) { await klatki(); tor.push(await gora(pole.id)); }
    const kursor = (await s.evaluate(() => window.kursor)).find(k => k.id === pole.id), kroki = tor.slice(1).map((y, i) => y - tor[i]), po = await stan(s);
    sprawdz('pisanie: arkusz staje wysoko', blisko(po.wys, H.wysoko, .6), `${po.wys}`);
    sprawdz('pisanie: w chwili ustawienia kursora pole jest w górnej części ekranu', kursor && kursor.y < kursor.dol * .4 && kursor.y > 64, JSON.stringify(kursor));
    sprawdz('pisanie: kursor stoi od razu tam, gdzie pole zostanie', kursor && blisko(kursor.y, tor.at(-1), 1.5), `${kursor?.y} ${tor.at(-1)}`);
    sprawdz('pisanie: pole nie skacze spod palca', blisko(tor[0], pole.gora, 1.5) && kroki.every(k => k < .5 && k > -45), `${pole.gora} → ${tor.slice(0, 6).map(y => y.toFixed(0)).join(' ')}`);
    await nacisnij('#panel #wroc');
    await klatki(60);
    sprawdz('pisanie: po zamknięciu karty arkusz wraca na poprzednią wysokość', blisko((await stan(s)).wys, H.polowa, .6), `${(await stan(s)).wys}`);

    // Data i lista wyboru nie otwierają klawiatury, więc arkusz zostaje.
    await nacisnij('#karta .akcje .glowny');
    await klatki(40);
    await s.evaluate(() => document.querySelector('#karta input[type=date]').focus());
    await klatki(40);
    sprawdz('pisanie: wybór daty nie rusza arkusza', blisko((await stan(s)).wys, H.polowa, .6), `${(await stan(s)).wys}`);

    // Pole otwierane przyciskiem: przebieg na zakładce „Auto”.
    await nacisnij('[data-zakladka=auto]');
    await nacisnij('#przebieg .drugi');
    await klatki(60);
    const przebieg = await stan(s);
    sprawdz('pisanie: „Zmień” przy przebiegu podnosi arkusz i ustawia kursor', blisko(przebieg.wys, H.wysoko, .6) && await s.evaluate(() => document.activeElement.id) === 'km' && await gora('km') < 330, `${przebieg.wys} ${await gora('km')}`);
    await s.evaluate(() => [...document.querySelectorAll('#przebieg-form button')].find(b => b.textContent === 'Anuluj').click());
    await klatki(60);
    sprawdz('pisanie: „Anuluj” opuszcza arkusz', blisko((await stan(s)).wys, H.polowa, .6), `${(await stan(s)).wys}`);
    sprawdz('pisanie: konsola bez błędów', !f.bledy.length, f.bledy.slice(0, 3).join(' | '));
    await f.k.close();
  }

  // Każda wysokość w trzech rozmiarach telefonu: nic się nie nakłada, wszystko da się nacisnąć.
  async function wysokosciWRozmiarach(b, srv) {
    for (const [w, h, motyw] of [[360, 640, 'light'], [390, 844, 'dark'], [700, 900, 'light']]) {
      const {s, k, bledy} = await otworz(b, srv.adres, {w, h, motyw, claude: {baza: przyklad()}});
      const ekrany = [['start', async () => {}], ['karta części', () => s.evaluate(() => document.querySelector('#lista [data-czesc=bagnet_skrzyni]').click())], ['przewodnik', () => s.evaluate(() => { document.querySelector('[data-zakladka=zadania]').click(); document.querySelector('#zadania [data-zadanie=kontrola]').click(); document.querySelector('#karta .akcje .glowny').click(); })]];
      for (const [ekran, otworzEkran] of ekrany) {
        await otworzEkran();
        for (const n of ['nisko', 'polowa', 'wysoko']) {
          for (let i = 0; i < 3; i++) await klawisz(s, 'ArrowDown');
          for (let i = 0; i < ['nisko', 'polowa', 'wysoko'].indexOf(n); i++) await klawisz(s, 'ArrowUp');
          await spokoj(s);
          const nazwa = `${w}×${h}, ${ekran}, ${n}`;
          await uklad(s, nazwa);
          const zle = await s.evaluate(() => {
            const widac = e => e.checkVisibility({visibilityProperty: true, opacityProperty: true}) && e.getBoundingClientRect().width > 0;
            const uchwyt = document.getElementById('uchwyt').getBoundingClientRect(), panel = document.getElementById('panel').getBoundingClientRect(), wynik = [];
            const przyciski = [...document.querySelectorAll('#przybory button, #widoki button, #uchwyt, #zakladki button')].filter(widac);
            for (const e of przyciski) {
              const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
              if (!e.contains(t)) wynik.push(`${e.id || e.textContent.trim()} zasłania ${t?.id || t?.className || t?.tagName}`);
              for (const i of przyciski) if (i !== e) { const q = i.getBoundingClientRect(); if (r.left < q.right - .5 && q.left < r.right - .5 && r.top < q.bottom - .5 && q.top < r.bottom - .5) wynik.push(`${e.id || e.textContent.trim()} nachodzi na ${i.id || i.textContent.trim()}`); }
            }
            const zakladki = document.getElementById('zakladki').getBoundingClientRect(), tytul = document.querySelector('h1').getBoundingClientRect();
            if (panel.bottom > zakladki.top + .5) wynik.push('panel wchodzi pod zakładki');
            if (tytul.bottom > uchwyt.top + 14 && getComputedStyle(document.querySelector('h1')).opacity !== '0') wynik.push(`tytuł ucięty: ${tytul.bottom | 0} > ${uchwyt.top + 14 | 0}`);
            // Podpis części i numery zadań stoją w odsłoniętej części sceny.
            if (!document.getElementById('scena').hasAttribute('data-przykryta')) {
              const pasek = document.getElementById('widoki').getBoundingClientRect(), gora = document.getElementById('przybory').getBoundingClientRect();
              for (const e of [document.getElementById('metka'), ...document.querySelectorAll('#numery .widac')]) {
                const r = e.getBoundingClientRect();
                if (!e.hidden && r.width && (r.bottom > pasek.top + .5 || r.right > gora.left && r.top < gora.bottom - .5)) wynik.push(`${e.id || 'numer ' + e.textContent} pod przyciskami`);
              }
            }
            return wynik;
          });
          sprawdz(`${nazwa}: nic się nie nakłada`, !zle.length, zle.slice(0, 4).join(', '));
        }
      }
      sprawdz(`${w}×${h}: konsola bez błędów`, !bledy.length, bledy.slice(0, 3).join(' | '));
      await k.close();
    }
    // Obok sceny arkusza nie ma: panel zajmuje całą wysokość, a po obróceniu telefonu wraca na pół ekranu.
    const {s, k} = await otworz(b, srv.adres, {w: 844, h: 390});
    const obok = () => s.evaluate(() => ({uchwyt: document.getElementById('uchwyt').offsetParent !== null, panel: document.getElementById('panel').getBoundingClientRect().bottom, okno: innerHeight, wys: document.getElementById('arkusz').getBoundingClientRect().height, scena: document.getElementById('scena').clientHeight}));
    const poziom = await obok();
    sprawdz('telefon w poziomie: panel stoi obok, bez uchwytu', !poziom.uchwyt && blisko(poziom.panel, poziom.okno, 1), JSON.stringify(poziom));
    await s.setViewportSize({width: 390, height: 844});
    await spokoj(s);
    const pion = await obok();
    sprawdz('po obróceniu telefonu arkusz wraca na pół ekranu', pion.uchwyt && blisko(pion.wys, pion.scena / 2, 1), JSON.stringify(pion));
    await k.close();
  }

  // Bez animacji: arkusz idzie za palcem, a po puszczeniu od razu jest na miejscu.
  async function bezRuchu(b, srv) {
    const f = await film(b, srv, {spokojnie: true}), {s, palec, klatki, stoi} = f;
    await stoi();
    const H = wysokosci((await stan(s)).calosc), u = await uchwyt(s);
    await palec.na(u.x, u.y);
    for (let i = 1; i <= 5; i++) { await palec.do(u.x, u.y - 30 * i); await klatki(); }
    const wRece = (await stan(s)).wys;
    await klatki(8);
    await palec.precz();
    await klatki(2);
    sprawdz('mniej ruchu: arkusz idzie za palcem i staje bez animacji', blisko(wRece, H.polowa + 150, .6) && blisko((await stan(s)).wys, H.polowa, .6) || blisko((await stan(s)).wys, H.wysoko, .6), `${wRece} → ${(await stan(s)).wys}`);
    await f.k.close();
  }

  return {
    arkusz_uchwyt: palecNaUchwycie,
    arkusz_tresc: async (b, srv) => { await palecNaTresci(b, srv); await bezRuchu(b, srv); },
    arkusz_dotyk: async (b, srv) => { await pierwszyRuch(b, srv); await zgubionaMysz(b, srv); },
    arkusz_pisanie: pisanie,
    arkusz_rozmiary: wysokosciWRozmiarach,
  };
};
