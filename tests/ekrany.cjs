// Ekrany z zapisem: pierwsze pytania, przebieg, „Zrobione”, przewodnik, historia i praca bez zapisu.
// Baza jest udawana, a dwa okna tej samej przeglądarki to telefon i komputer.
const fs = require('fs'), path = require('path');
const {otworz, spokoj} = require('./serwer.cjs');
const {dzien, przyklad} = require('./przyklad.cjs');

const VIN = '1J4FJB8S6XL000001';                               // zmyślony numer z poprawną cyfrą kontrolną
const zadania = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../app/data/tasks.json'), 'utf8')).zadania;
const zadanie = id => zadania.find(z => z.id === id);

const czysty = t => t.replace(/\u2060/g, '').replace(/\s+/g, ' ').trim();
const tekst = async (s, c) => czysty(await s.innerText(c));
const czekaj = (s, c, wzor) => s.waitForFunction(([c, w]) => { const e = document.querySelector(c); return e && new RegExp(w).test(e.textContent.replace(/\u2060/g, '').replace(/\s+/g, ' ')); }, [c, wzor.source], {timeout: 15000})
  .catch(async () => { throw new Error(`${c}: czekam na ${wzor}, a jest: ${(await s.locator(c).first().textContent({timeout: 500}).catch(() => 'nic'))?.slice(0, 300)}`); });
const baza = s => s.evaluate(() => window.udawany.czytaj());
const dokumenty = async (s, warunek) => Object.entries(await baza(s)).filter(([sciezka, d]) => warunek(sciezka, d));
const wpisy = (s, id) => dokumenty(s, (k, w) => k.startsWith('services/') && w.zadanie === id);
const okno = (b, srv, opcje = {}) => otworz(b, srv.adres, {bez3D: true, claude: {baza: przyklad()}, ...opcje});
const doZadania = async (s, id) => {
  await s.click('[data-zakladka=zadania]');
  if (await s.isVisible('#karta')) await s.click('[data-zakladka=zadania]');
  await s.click(`#zadania [data-zadanie=${id}]`);
};
const zdjecie = {name: 'zdjecie.png', mimeType: 'image/png'};
const duzeZdjecie = s => s.evaluate(async () => {              // 2400 × 1800, większe niż to, co strona zapisuje
  const c = Object.assign(document.createElement('canvas'), {width: 2400, height: 1800}), g = c.getContext('2d');
  g.fillStyle = '#a53'; g.fillRect(0, 0, 2400, 1800);
  return new Promise(ok => c.toBlob(b => b.arrayBuffer().then(a => ok([...new Uint8Array(a)]))));
}).then(b => ({...zdjecie, buffer: Buffer.from(b)}));

module.exports = ({sprawdz, stan}) => {
  const konsola = (nazwa, bledy) => { const inne = bledy.filter(t => !/WebGL/.test(t)); sprawdz(`${nazwa}: konsola bez błędów`, !inne.length, inne.slice(0, 3).join(' | ')); };
  const komunikat = s => tekst(s, '#karta .akcje [role=status]');
  const glowny = s => s.click('#karta .akcje .glowny');

  /* ---------- pierwsze pytania ---------- */

  async function start(b, srv) {
    const {s, k, bledy} = await okno(b, srv, {claude: {}});
    await s.waitForSelector('.zaproszenie');
    sprawdz('start: nic nie zapisuje się samo', !Object.keys(await baza(s)).length);
    sprawdz('start: przed odpowiedziami nie ma listy zaległości ani przebiegu', !await s.isVisible('#teraz .zadania') && !await s.isVisible('#przebieg'));
    await s.click('.zaproszenie .glowny');
    await glowny(s);
    sprawdz('start: pusty przebieg nie przechodzi', /Wpisz liczbę z licznika/.test(await komunikat(s)));
    await s.fill('#start-km', '287.400');
    await glowny(s);
    await czekaj(s, '#karta h2', /Jak najczęściej/);
    await s.click('#karta .akcje .odnosnik');
    await s.fill('#start-km', '187 400');
    await glowny(s);
    await czekaj(s, '#karta h2', /Jak najczęściej/);
    const licznik = await dokumenty(s, x => x.startsWith('odometer/'));
    sprawdz('start: poprawiony przebieg zastępuje błędny', licznik.length === 1 && licznik[0][1].km === 187400 && licznik[0][1].dzien === dzien(0), JSON.stringify(licznik));

    await glowny(s);
    sprawdz('start: sposób jazdy wymaga odpowiedzi', /Wybierz jedną/.test(await komunikat(s)));
    await s.click('#karta .wybor label:has-text("nie wiem")');
    await glowny(s);
    await czekaj(s, '#karta h2', /Kiedy robiono/);
    const {jazda, jazdaOdpowiedz} = (await baza(s))['car/profile'];
    sprawdz('start: „nie wiem” liczy według gęstszego harmonogramu', jazda === 'B' && jazdaOdpowiedz === 'nie wiem', `${jazda} ${jazdaOdpowiedz}`);

    const rok = new Date().getFullYear() - 1;
    await s.selectOption('#rok-olej', String(rok));
    await s.selectOption('#miesiac-olej', '5');
    await s.fill('#km-olej', '190000');
    await glowny(s);
    sprawdz('start: dawny przebieg nie może być większy od dzisiejszego', /musiało być mniej/.test(await komunikat(s)) && !(await wpisy(s, 'olej')).length);
    await s.fill('#km-olej', '180 000');
    await glowny(s);
    await czekaj(s, '#karta h2', /Co ma Twoje auto/);
    const olej = await wpisy(s, 'olej');
    sprawdz('start: dawny serwis jest zapisany jako przybliżony', olej.length === 1 && olej[0][1].okolo === true && olej[0][1].km === 180000 && olej[0][1].dzien === `${rok}-05-01`, JSON.stringify(olej));

    await s.click('#karta .wybor:has-text("Klimatyzacja") label:has-text("Nie") >> nth=0');
    await s.fill('#vin', 'ABC');
    await glowny(s);
    sprawdz('start: zły VIN zatrzymuje i mówi dlaczego', (await komunikat(s)).length > 10 && /Co ma/.test(await tekst(s, '#karta h2')), await komunikat(s));
    await s.fill('#vin', VIN);
    await s.evaluate(() => window.udawany.nowaWersja());
    await czekaj(s, '#karta h2', /Co ma Twoje auto/);
    await s.waitForFunction(() => document.querySelector('#karta .wybor input:checked'));
    sprawdz('nowa wersja strony: odpowiedzi zostają, a numer VIN nie jest przenoszony', await s.inputValue('#vin') === '' && await s.isChecked('#karta .wybor:has-text("Klimatyzacja") input >> nth=1'));
    await s.fill('#vin', VIN);
    await glowny(s);
    await czekaj(s, '#karta h2', /Auto jest zapisane/);
    const profil = (await baza(s))['car/profile'];
    sprawdz('start: numer VIN nie trafia do bazy, tylko wynik', !JSON.stringify(await baza(s)).includes(VIN) && profil.vin?.zgodny === true && profil.klima === 'nie' && profil.start === dzien(0), JSON.stringify(profil));

    await s.click('#kalendarz .drugi');
    await czekaj(s, '#kalendarz-stan', /otwórz ten plik/);
    await s.click('[data-k=proba]');
    await czekaj(s, '#kalendarz-stan', /odezwać o/);
    const [staly, proba] = await s.evaluate(() => window.udawany.zapisane);
    sprawdz('przypomnienie: stałe wydarzenie co miesiąc', staly.filename === 'jeep-kontrola-miesieczna.ics' && /RRULE:FREQ=MONTHLY;BYDAY=1SA/.test(staly.data) && (await baza(s))['car/profile'].kalendarz === dzien(0));
    const [r, m, d, g, min] = proba.data.match(/DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)00Z/).slice(1).map(Number), za = (Date.UTC(r, m - 1, d, g, min) - Date.now()) / 60000;
    sprawdz('przypomnienie: próba odezwie się za 10 minut', za > 9 && za <= 11 && proba.data.includes('BEGIN:VALARM'), `${za} min`);
    await s.evaluate(() => { window.udawany.pliki = 'declined'; });
    await s.click('#kalendarz .drugi');
    await czekaj(s, '#kalendarz-stan', /nie został zapisany/);

    await s.click('#karta .akcje .drugi');
    await s.waitForSelector('#teraz .zadania');
    sprawdz('start: potem „Teraz” z trzema zadaniami i przebiegiem', await s.locator('#teraz .zadania li').count() === 3 && await s.isVisible('#przebieg'));
    await doZadania(s, 'raz_w_roku');
    sprawdz('start: bez klimatyzacji nie ma jej w przeglądzie', !/klimatyzacji/i.test(await tekst(s, '#karta .kroki')), await tekst(s, '#karta .kroki'));
    konsola('start', bledy);
    await k.close();
  }

  /* ---------- przebieg i dwa urządzenia ---------- */

  async function przebieg(b, srv) {
    const {s, k, bledy} = await okno(b, srv), licznik = () => dokumenty(s, x => x.startsWith('odometer/'));
    const wpisz = async (km, w = s) => { await w.fill('#km', km); await w.click('#przebieg-form .glowny'); };
    await czekaj(s, '#przebieg strong', /187 400 km/);
    await s.click('#przebieg .wiersz .drugi');
    sprawdz('przebieg: kursor od razu w polu', await s.evaluate(() => document.activeElement.id) === 'km');
    await wpisz('');
    sprawdz('przebieg: puste pole nie zapisuje', /Wpisz liczbę/.test(await tekst(s, '#przebieg-stan')) && (await licznik()).length === 2);
    await wpisz('1874000');
    sprawdz('przebieg: siedem cyfr nie przechodzi', /Wpisz liczbę/.test(await tekst(s, '#przebieg-stan')) && (await licznik()).length === 2);
    await wpisz('18765');
    sprawdz('przebieg: mniej niż ostatnio wymaga potwierdzenia', /To mniej niż ostatnio/.test(await tekst(s, '#przebieg-stan')) && (await licznik()).length === 2);
    await wpisz('287500');
    sprawdz('przebieg: podejrzanie dużo też wymaga potwierdzenia', /To o 100 100 km więcej/.test(await tekst(s, '#przebieg-stan')) && (await licznik()).length === 2, await tekst(s, '#przebieg-stan'));
    await wpisz('187.500');
    await s.waitForSelector('#przebieg-form', {state: 'hidden'});
    sprawdz('przebieg: zapisany i pokazany', /187 500 km/.test(await tekst(s, '#przebieg strong')) && await tekst(s, '#przebieg-stan') === 'Zapisano.');

    const {s: s2, bledy: bledy2} = await okno(b, srv, {kontekst: k});
    await czekaj(s2, '#przebieg strong', /187 500 km/);
    await s.click('#przebieg .wiersz .drugi');
    await s.fill('#km', '1879');
    await s2.click('#przebieg .wiersz .drugi');
    await wpisz('187650', s2);
    await czekaj(s, '#przebieg strong', /187 650 km/);
    sprawdz('dwa okna: nowy przebieg przychodzi sam, wpisywany tekst zostaje', await s.inputValue('#km') === '1879' && await s.isVisible('#przebieg-form'));
    await s.evaluate(() => window.udawany.nowaWersja());
    await s.waitForSelector('#przebieg-form', {state: 'visible'});
    sprawdz('nowa wersja strony: wpisywany przebieg zostaje', await s.inputValue('#km') === '1879');

    const przed = (await licznik()).length;
    await s.evaluate(() => { window.udawany.tryb = 'odmowa'; });
    await wpisz('187700');
    await czekaj(s, '#przebieg-stan', /nie pozwolił/);
    sprawdz('odmowa: tekst zostaje w polu', await s.inputValue('#km') === '187700' && (await licznik()).length === przed);
    await s.evaluate(() => { window.udawany.tryb = 'normalnie'; });
    await s.click('#przebieg-form .glowny');
    await s.waitForSelector('#przebieg-form', {state: 'hidden'});
    sprawdz('odmowa: ponowienie zapisuje jeden wpis', (await licznik()).length === przed + 1);
    konsola('przebieg', [...bledy, ...bledy2]);
    await k.close();
  }

  /* ---------- „Zrobione” ---------- */

  async function zrobione(b, srv) {
    const {s, k, bledy} = await okno(b, srv);
    const toast = wzor => czekaj(s, '#powiadomienie', wzor);
    await s.click('#teraz [data-zadanie=hamulce]');
    await glowny(s);
    await s.click('#karta form .glowny');
    await toast(/Zapisane\. Następny raz za 19 000 km lub 18 miesięcy\./);
    let [w] = await wpisy(s, 'hamulce');
    sprawdz('zrobione: dwa dotknięcia zapisują dzisiejszy dzień i ostatni przebieg', w[1].dzien === dzien(0) && w[1].km === 187400 && w[1].kmOkolo === true, JSON.stringify(w));
    sprawdz('zrobione: wracamy do „Teraz”, a zadania już tam nie ma', await s.isVisible('#teraz') && !await s.locator('#teraz [data-zadanie=hamulce]').count());
    await s.click('#powiadomienie button');
    await toast(/Cofnięte/);
    await s.waitForSelector('#teraz [data-zadanie=hamulce]');
    sprawdz('zrobione: cofnięcie usuwa wpis i zadanie wraca', !(await wpisy(s, 'hamulce')).length);

    await doZadania(s, 'filtr_powietrza');
    await glowny(s);
    await s.fill('#dzien', dzien(200));
    sprawdz('zrobione: dawna data czyści dzisiejszy przebieg', await s.inputValue('#zrobione-km') === '');
    await s.fill('#zrobione-km', '187300');
    await glowny(s);
    sprawdz('zrobione: przebieg sprzeczny z późniejszym odczytem nie przechodzi', /licznik pokazywał dopiero 183 100 km\. Popraw datę albo przebieg/.test(await komunikat(s)) && !(await wpisy(s, 'filtr_powietrza')).length, await komunikat(s));
    await s.fill('#zrobione-km', '180 500');
    await s.fill('#koszt', '1 250,50');
    await s.fill('#notatka', '<b>wkład</b> & uszczelka');
    await s.setInputFiles('#zdjecia', await duzeZdjecie(s));
    await s.waitForSelector('.zdjecia img');
    const wysokosc = () => s.getAttribute('#uchwyt', 'aria-label'), przed = await wysokosc();
    await s.evaluate(() => window.udawany.nowaWersja());
    await czekaj(s, '#karta h2', /Zrobione: filtr/);
    await s.waitForFunction(() => document.getElementById('notatka').value);
    sprawdz('nowa wersja strony: formularz zostaje wypełniony', await s.inputValue('#dzien') === dzien(200) && await s.inputValue('#zrobione-km') === '180 500' && await s.inputValue('#koszt') === '1 250,50');
    sprawdz('nowa wersja strony: arkusz zostaje tak wysoko, jak był przy pisaniu', /cały ekran/.test(przed) && await wysokosc() === przed, `${przed} → ${await wysokosc()}`);
    await s.setInputFiles('#zdjecia', await duzeZdjecie(s));
    await glowny(s);
    await toast(/Zapisane/);
    [w] = await wpisy(s, 'filtr_powietrza');
    sprawdz('zrobione: koszt, notatka i dawna data', w[1].koszt === 1250.5 && w[1].km === 180500 && w[1].dzien === dzien(200) && w[1].notatka === '<b>wkład</b> & uszczelka' && !w[1].kmOkolo, JSON.stringify(w));
    const [foto] = await s.evaluate(() => window.udawany.wyslane);
    sprawdz('zdjęcie: zmniejszone do 1600 px i zapisane przy wpisie', foto.typ === 'image/jpeg' && foto.szer === 1600 && foto.wys === 1200 && w[1].zdjecia?.[0] === foto.id, JSON.stringify(foto));

    await s.click('[data-zakladka=historia]');
    await s.click(`[data-wpis="${w[0].split('/')[1]}"]`);
    await s.waitForFunction(() => document.querySelector('#karta img.zdjecie')?.naturalWidth > 0);
    sprawdz('historia: wpis pokazuje koszt, notatkę i zdjęcie', /1250,5 zł|1 250,5 zł/.test(await tekst(s, '#karta')) && (await tekst(s, '#karta')).includes('<b>wkład</b> & uszczelka'), await tekst(s, '#karta'));
    await s.click('[data-k=usun]');
    await toast(/Wpis usunięty/);
    sprawdz('historia: zdjęcie czeka na „Cofnij”', !(await s.evaluate(() => window.udawany.usuniete)).length && !(await wpisy(s, 'filtr_powietrza')).length);
    await s.click('#powiadomienie button');
    await toast(/Cofnięte/);
    sprawdz('historia: cofnięcie przywraca ten sam wpis', JSON.stringify(await wpisy(s, 'filtr_powietrza')) === JSON.stringify([w]));
    await s.click(`[data-wpis="${w[0].split('/')[1]}"]`);
    await s.click('[data-k=usun]');
    await toast(/Wpis usunięty/);
    await s.click('[data-wpis=b]');
    await s.click('[data-k=usun]');
    await toast(/Odczyt usunięty/);
    sprawdz('historia: po zamknięciu powiadomienia zdjęcie też znika', (await s.evaluate(() => window.udawany.usuniete)).join() === foto.id);
    await s.click('#powiadomienie button');
    await toast(/Cofnięte/);

    // coś się wydarzyło: zadanie bez terminu wchodzi do „Teraz” i znika po zrobieniu
    await doZadania(s, 'woda');
    await glowny(s);
    await toast(/czeka w „Teraz”/);
    await czekaj(s, '#karta .stan', /po zdarzeniu/);
    await s.click('[data-zakladka=zadania]');
    sprawdz('zdarzenie: trafia na listę do sprawdzenia', await s.isVisible('#zadania section:has(h2:text-is("Do sprawdzenia")) [data-zadanie=woda]'));
    await s.click('#zadania [data-zadanie=woda]');
    await glowny(s);
    await s.click('#karta form .glowny');
    await toast(/^Zapisane\./);
    sprawdz('zdarzenie: po zrobieniu wraca do „Gdy coś się wydarzy”', await s.isVisible('#zadania section:has(h2:text-is("Gdy coś się wydarzy")) [data-zadanie=woda]'));

    await k.grantPermissions(['clipboard-read', 'clipboard-write']);
    await doZadania(s, 'hamulce');
    await s.click('.powiedz .drugi');
    await toast(/Skopiowane/);
    sprawdz('kopiuj: tekst dla warsztatu jest w schowku', czysty(await s.evaluate(() => navigator.clipboard.readText())) === czysty(zadanie('hamulce').powiedz));
    konsola('zrobione', bledy);
    await k.close();
  }

  /* ---------- przewodnik ---------- */

  async function przewodnik(b, srv) {
    const {s, k, bledy} = await otworz(b, srv.adres, {skala: .5, claude: {baza: przyklad()}}), punkty = zadanie('kontrola').punkty;
    const toast = wzor => czekaj(s, '#powiadomienie', wzor);
    await doZadania(s, 'kontrola');
    await glowny(s);
    for (const [i, p] of punkty.entries()) {
      await czekaj(s, '#karta h2', new RegExp(`^${p.nazwa}$`));
      await spokoj(s);
      const {czesc} = await stan(s);
      sprawdz(`przewodnik: punkt ${i + 1}, auto pokazuje ${p.czesc}`, czesc === p.czesc, `pokazuje ${czesc}`);
      if (i === 0) {
        sprawdz('przewodnik: przypomina uwagę z poprzedniego razu', /Zgłoszone .*Pęknięcia na boku prawej tylnej\. „W porządku” zamknie/.test(await tekst(s, '.dawna')), await tekst(s, '.dawna'));
        await s.click('#karta .akcje .drugi');
        await s.fill('#uwaga-tekst', 'Mało bieżnika');
        await s.setInputFiles('#uwaga-zdjecie', await duzeZdjecie(s));
        await s.click('#karta form .glowny');
      } else if (i === 3) await s.click('#karta .akcje .odnosnik');
      else if (i === 5) {
        await s.click('#panel #wroc');
        await czekaj(s, '#karta .stan', /Zaczęte 5 z 8/);
        sprawdz('przewodnik: przerwany czeka na dokończenie', await tekst(s, '#karta .akcje .glowny') === 'Dokończ' && (await wpisy(s, 'kontrola')).filter(([, w]) => w.wTrakcie).length === 1);
        await glowny(s);
        await czekaj(s, '#karta h2', /^Światła$/);
        await glowny(s);
      } else await glowny(s);
    }
    await czekaj(s, '#karta h2', /To już wszystko/);
    sprawdz('przewodnik: podsumowanie', /W porządku: 6\. Coś nie gra: 1\. Pominięte: płyn hamulcowy\./.test(await tekst(s, '#karta')), await tekst(s, '#karta'));
    await s.fill('#koniec-km', '187 900');
    await s.click('#karta form .glowny');
    await toast(/Zapisane\. Następny raz za /);
    const nowy = (await wpisy(s, 'kontrola')).filter(([x]) => x !== 'services/k1').map(([, w]) => w);
    sprawdz('przewodnik: jeden wpis, zakończony, z uwagą i zdjęciem', nowy.length === 1 && !('wTrakcie' in nowy[0]) && nowy[0].km === 187900 && nowy[0].punkty.hamulcowy === 'pominiete' && nowy[0].uwagi.length === 1 && nowy[0].uwagi[0].tekst === 'Mało bieżnika' && !!nowy[0].uwagi[0].zdjecie, JSON.stringify(nowy));

    await s.click('[data-zakladka=auto]');
    await czekaj(s, '#przebieg strong', /187 900 km/);
    sprawdz('przewodnik: uwaga stoi pierwsza w „Teraz”, stara jej nie dubluje', await s.locator('#teraz [data-uwaga]').count() === 1 && /Mało bieżnika/.test(await tekst(s, '#teraz li:first-child')), await tekst(s, '#teraz'));
    await s.click('#teraz [data-uwaga]');
    await s.waitForFunction(() => document.querySelector('#karta img.zdjecie')?.naturalWidth > 0);
    await glowny(s);
    await toast(/Uwaga zamknięta/);
    sprawdz('uwaga: „Naprawione” zdejmuje ją z „Teraz”', !await s.locator('#teraz [data-uwaga]').count());
    await s.click('#powiadomienie button');
    await toast(/Cofnięte/);
    await s.waitForSelector('#teraz [data-uwaga]');
    konsola('przewodnik', bledy);
    await k.close();
  }

  /** Ten sam przegląd na dwóch urządzeniach i nowa wersja strony w trakcie pisania. */
  async function dwaokna(b, srv) {
    const {s, k, bledy} = await okno(b, srv), {s: s2, bledy: bledy2} = await okno(b, srv, {kontekst: k});
    for (const w of [s, s2]) await w.waitForSelector('#teraz .zadania');
    await doZadania(s, 'kontrola');
    await glowny(s);
    await glowny(s);
    await glowny(s);
    await czekaj(s, '#karta h2', /^Akumulator$/);
    await doZadania(s2, 'kontrola');
    await czekaj(s2, '#karta .akcje', /Dokończ/);
    await glowny(s2);
    sprawdz('dwa okna: drugie zaczyna tam, gdzie skończyło pierwsze', await tekst(s2, '#karta h2') === 'Akumulator', await tekst(s2, '#karta h2'));
    await glowny(s2);
    await czekaj(s, '#karta h2', /^Płyn hamulcowy$/);
    sprawdz('dwa okna: pierwsze przechodzi dalej samo', true);

    await s.click('.postep li:nth-child(2) button');           // poprawka już sprawdzonego punktu
    await s.click('#karta .akcje .drugi');
    await s.fill('#uwaga-tekst', 'Ubyło pół zbiorniczka');
    await s2.click('#karta .akcje .glowny');
    await czekaj(s2, '#karta h2', /^Płyn wspomagania$/);
    sprawdz('dwa okna: pisana uwaga nie znika, gdy drugie idzie dalej', await s.inputValue('#uwaga-tekst') === 'Ubyło pół zbiorniczka' && await tekst(s, '#karta h2') === 'Płyn chłodniczy');
    await s.evaluate(() => window.udawany.nowaWersja());
    await s.waitForFunction(() => document.getElementById('uwaga-tekst')?.value);
    sprawdz('nowa wersja strony: uwaga i punkt zostają', await s.inputValue('#uwaga-tekst') === 'Ubyło pół zbiorniczka' && await tekst(s, '#karta h2') === 'Płyn chłodniczy', await tekst(s, '#karta h2'));
    await s.click('#karta form .glowny');
    await czekaj(s, '#karta h2', /^Płyn wspomagania$/);
    // Zapis idzie w tle, więc czekamy na bazę, a nie na ekran.
    const wBazie = async (co, ile = 5000) => { for (let i = 0; ; i++) { const w = (await wpisy(s, 'kontrola')).map(([, x]) => x).filter(x => x.wTrakcie); if (co(w[0]) || i * 50 > ile) return w; await s.waitForTimeout(50); } };
    const w = await wBazie(x => x?.uwagi.length);
    sprawdz('dwa okna: jeden wspólny wpis', w.length === 1 && w[0].punkty.chlodniczy === 'uwaga' && w[0].punkty.akumulator === 'ok' && w[0].punkty.hamulcowy === 'ok' && Object.keys(w[0].punkty).length === 4, JSON.stringify(w));
    sprawdz('dwa okna: uwaga trafia do właściwego punktu', w[0].uwagi.length === 1 && w[0].uwagi[0].punkt === 'chlodniczy');

    // Drugie okno pamięta stare „w porządku” przy płynie chłodniczym. Jego następna odpowiedź nie może skasować uwagi.
    await glowny(s2);
    await czekaj(s, '#karta h2', /^Światła$/);
    const [po] = await wBazie(x => x?.punkty.wspomaganie);
    sprawdz('dwa okna: odpowiedź z drugiego nie kasuje uwagi z pierwszego', po.punkty.chlodniczy === 'uwaga' && po.uwagi[0]?.tekst === 'Ubyło pół zbiorniczka', JSON.stringify(po));
    sprawdz('dwa okna: drugie pokazuje uwagę przy właściwym punkcie', await s2.getAttribute('.postep li:nth-child(2) button', 'data-wynik') === 'uwaga');

    // Pierwsze ogląda sprawdzony punkt, a drugie odpowiada na inny: pierwsze zostaje, gdzie było.
    await s.click('.postep li:nth-child(1) button');
    await czekaj(s, '#karta h2', /^Opony$/);
    await glowny(s2);
    await s.waitForFunction(() => document.querySelector('.postep li:nth-child(6) button').dataset.wynik === 'ok');
    sprawdz('dwa okna: odpowiedź z drugiego nie zabiera sprzed oczu oglądanego punktu', await tekst(s, '#karta h2') === 'Opony', await tekst(s, '#karta h2'));
    await s.click('.postep li:nth-child(7) button');

    for (const punkt of ['skrzynia', 'olej']) { await czekaj(s, '#karta h2', new RegExp(`^${zadanie('kontrola').punkty.find(p => p.id === punkt).nazwa}$`)); await glowny(s); }
    await czekaj(s, '#karta h2', /To już wszystko/);
    await s.click('#karta form .glowny');
    await czekaj(s, '#powiadomienie', /Zapisane/);
    await s2.waitForTimeout(300);
    if (/Płyn|Światła|Olej/.test(await tekst(s2, '#karta h2'))) await glowny(s2);
    sprawdz('dwa okna: skończony przegląd nie wraca do „w trakcie”', !(await wpisy(s, 'kontrola')).some(([, x]) => x.wTrakcie), JSON.stringify((await wpisy(s, 'kontrola')).map(([, x]) => x.wTrakcie)));
    konsola('dwa okna', [...bledy, ...bledy2]);
    await k.close();
  }

  /* ---------- historia w pliku ---------- */

  async function historia(b, srv) {
    const {s, k, bledy} = await okno(b, srv), cala = await baza(s);
    await s.click('[data-zakladka=historia]');
    const lata = await s.locator('#historia section:has(.zadania) h2').allInnerTexts();
    sprawdz('historia: od najnowszej, podzielona na lata', lata.length >= 2 && [...lata].sort().reverse().join() === lata.join() && await s.locator('#historia [data-wpis]').count() === Object.keys(cala).length - 1, lata.join());
    await s.click('#kopia .przyciski button');
    await czekaj(s, '#kopia-stan', /Kopia zapisana/);
    const [plik] = await s.evaluate(() => window.udawany.zapisane);
    sprawdz('kopia: plik z całą historią', plik.filename === `jeep-historia-${dzien(0)}.json` && JSON.parse(plik.data).wpisy.length === 5);
    konsola('historia', bledy);
    await k.close();

    const pusta = await okno(b, srv, {claude: {}}), n = pusta.s, wczytaj = tresc => n.setInputFiles('#kopia-plik', {name: 'kopia.json', mimeType: 'application/json', buffer: Buffer.from(tresc)});
    await n.click('[data-zakladka=historia]');
    await wczytaj('{"a":1}');
    await czekaj(n, '#kopia-stan', /To nie jest kopia/);
    await wczytaj(plik.data);
    await czekaj(n, '#kopia', /Nowych: 7\./);
    sprawdz('kopia: przed wczytaniem pyta', !Object.keys(await baza(n)).length);
    await n.click('#kopia .glowny');
    await czekaj(n, '#kopia-stan', /Historia wczytana/);
    const po = await baza(n), klucze = o => JSON.stringify(Object.entries(o).sort().map(([x, d]) => [x, Object.entries(d).sort()]));
    sprawdz('kopia: po wczytaniu dane są takie same', klucze(po) === klucze(cala), klucze(po).slice(0, 300));
    await wczytaj(plik.data);
    await czekaj(n, '#kopia', /Nowych: 0\./);
    sprawdz('kopia: drugie wczytanie niczego nie powiela', true);
    konsola('kopia', pusta.bledy);
    await pusta.k.close();

    // wpis z nieznanym zadaniem, np. z przyszłej wersji strony, i dużo wpisów
    const duzo = {...przyklad(), 'services/x': {zadanie: 'cos_z_przyszlosci', dzien: dzien(3), uwagi: [{punkt: 'nieznany', tekst: 'x'}]}};
    for (let i = 0; i < 60; i++) duzo[`odometer/s${i}`] = {km: 100000 + i * 100, dzien: dzien(2000 - i * 10), zapisano: '2020-01-01T00:00:00.000Z'};
    const o3 = await okno(b, srv, {claude: {baza: duzo}});
    await o3.s.click('[data-zakladka=historia]');
    await o3.s.click('[data-wpis=x]');
    sprawdz('historia: nieznany wpis się otwiera i nie psuje „Teraz”', /cos_z_przyszlosci/.test(await tekst(o3.s, '#karta h2')));
    await o3.s.click('#panel #wroc');
    const przed = await o3.s.locator('#historia [data-wpis]').count();
    await o3.s.click('[data-k=starsze]');
    sprawdz('historia: starsze wpisy na żądanie', przed === 40 && await o3.s.locator('#historia [data-wpis]').count() > 40, String(przed));
    konsola('historia, dużo wpisów', o3.bledy);
    await o3.k.close();
  }

  /* ---------- bez zapisu ---------- */

  async function bezzapisu(b, srv) {
    for (const [claude, wzor, nazwa] of [[{tryb: 'brak'}, /tylko na stronie otwartej w Claude/, 'brak bazy'], [null, /tylko na stronie otwartej w Claude/, 'poza Claude'], [{tryb: 'milczy'}, /Zapis nie odpowiada/, 'baza milczy']]) {
      const {s, k, bledy} = await okno(b, srv, {claude});
      await czekaj(s, '#teraz [role=status]', wzor);
      await doZadania(s, 'filtr_powietrza');
      sprawdz(`${nazwa}: zadanie da się przeczytać, ale nie zapisać`, /Odegnij trzy zatrzaski/.test(await tekst(s, '#karta')) && await s.isDisabled('#karta .akcje .glowny'));
      await doZadania(s, 'kontrola');
      sprawdz(`${nazwa}: przegląd się nie zaczyna`, await s.isDisabled('#karta .akcje .glowny'));
      await s.click('[data-zakladka=historia]');
      sprawdz(`${nazwa}: historia mówi, co się dzieje`, wzor.test(await tekst(s, '#historia')));
      konsola(nazwa, bledy);
      await k.close();
    }
    // baza milknie w trakcie: wpis czeka w formularzu, a po powrocie zapisuje się raz
    const {s, k, bledy} = await okno(b, srv);
    await s.click('#teraz [data-zadanie=hamulce]');
    await glowny(s);
    await s.fill('#notatka', 'klocki 6 mm');
    await s.evaluate(() => { window.udawany.tryb = 'milczy'; });
    await s.click('#karta form .glowny');
    await czekaj(s, '#zrobione-stan', /Zapis nie odpowiada/);
    sprawdz('baza milknie: wpis czeka w formularzu', await s.inputValue('#notatka') === 'klocki 6 mm' && !(await wpisy(s, 'hamulce')).length);
    await s.evaluate(() => { window.udawany.tryb = 'normalnie'; });
    await s.click('#karta form .glowny');
    await czekaj(s, '#powiadomienie', /Zapisane/);
    sprawdz('baza milknie: po powrocie jest jeden wpis', (await wpisy(s, 'hamulce')).length === 1);
    konsola('baza milknie', bledy);
    await k.close();
  }

  /* ---------- poruszanie się po stronie ---------- */

  async function nawigacja(b, srv) {
    const {s, k, bledy} = await okno(b, srv);
    await s.waitForSelector('#teraz .zadania');
    const naTeraz = await s.locator('#teraz .zadania button').evaluateAll(l => l.map(e => e.dataset.k));
    for (const x of naTeraz) {
      await s.click(`#teraz [data-k="${x}"]`);
      if (x.startsWith('u-')) await s.click('#karta .odnosnik');
      sprawdz(`trzy dotknięcia: ${x} ma opis, co zrobić`, /Jak to zrobić|Po kolei|Powiedz w warsztacie/.test(await tekst(s, '#karta')) || await s.locator('#karta .kroki').count() > 0);
      await s.click('[data-zakladka=auto]');
    }
    await s.click('[data-zakladka=zadania]');
    const przewin = () => s.evaluate(() => document.getElementById('panel').scrollTop);
    await s.locator('#zadania [data-zadanie=reduktor]').scrollIntoViewIfNeeded();
    const bylo = await przewin();
    await s.click('#zadania [data-zadanie=reduktor]');
    sprawdz('nawigacja: karta zaczyna się od góry', await przewin() === 0 && bylo > 0, `${bylo}`);
    await glowny(s);
    sprawdz('nawigacja: powrót mówi, dokąd prowadzi', await tekst(s, '#panel #wroc') === 'Płyn w reduktorze', await tekst(s, '#panel #wroc'));
    await s.click('[data-zakladka=historia]');
    await s.click('[data-zakladka=zadania]');
    sprawdz('nawigacja: zakładka pamięta otwartą kartę', /Zrobione: płyn w reduktorze/.test(await tekst(s, '#karta h2')));
    await s.click('#panel #wroc');
    await s.click('#panel #wroc');
    sprawdz('nawigacja: powrót oddaje przewinięcie i fokus', Math.abs(await przewin() - bylo) < 2 && await s.evaluate(() => document.activeElement.dataset.zadanie) === 'reduktor', `${await przewin()} zamiast ${bylo}`);
    await s.click('#zadania [data-zadanie=reduktor]');
    await s.click('[data-zakladka=zadania]');
    sprawdz('nawigacja: dotknięcie czynnej zakładki wraca na jej początek', await s.isVisible('#zadania') && !await s.isVisible('#karta'));
    await s.click('[data-zakladka=auto]');
    await s.click('#lista [data-czesc=kolo]');
    sprawdz('nawigacja: karta części pokazuje jej zadania', await s.isVisible('#karta [data-zadanie=rotacja]') && await s.isVisible('#karta [data-zadanie=kontrola]'));
    await s.click('#karta [data-zadanie=rotacja]');
    await s.keyboard.press('Escape');
    sprawdz('nawigacja: Escape cofa o jedną kartę', await tekst(s, '#karta h2') === 'Koło i opona', await tekst(s, '#karta h2'));
    await s.click('#panel #wroc');
    await s.click('[data-k=dane]');
    await s.click('[data-k=zmien-1]');
    await s.click('#karta .wybor label:has-text("asfalt")');
    await glowny(s);
    await czekaj(s, '#karta', /Odstępy z harmonogramu A/);
    sprawdz('dane auta: zmiana sposobu jazdy przelicza terminy', (await baza(s))['car/profile'].jazda === 'A');
    await doZadania(s, 'olej');
    sprawdz('dane auta: odstęp z harmonogramu A', /Co 12 000 km lub 6 miesięcy/.test(await tekst(s, '#karta .fakty')), await tekst(s, '#karta .fakty'));
    konsola('nawigacja', bledy);
    await k.close();
  }

  return {start, przebieg, zrobione, przewodnik, dwaokna, historia, bezzapisu, nawigacja};
};
