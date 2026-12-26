# Jeep

Prywatna strona 3D do dbania o Jeepa Cherokee Sport 1999 (4.0L, automat AW4, 4x4 NV231): terminy, rdza, a później objawy i odczyt z auta.

- [Plan](docs/plan.md): etapy, decyzje, sposób sprawdzania
- [Notatki z instrukcji serwisowej](docs/notatki-z-instrukcji.md): fakty z numerami stron PDF

## Gdzie co jest

| Katalog | Zawartość |
|---|---|
| `app/` | strona: zwykłe moduły JS, bez budowania. Publikuje się ją w całości, z `index.html` na górze |
| `app/data/parts.json` | karty części: opis, kroki, numery stron, ustawienie kamery |
| `model/` | skrypty, które budują model 3D, i gotowy `xj.glb` do podglądu |
| `tests/` | sprawdzanie strony w Chromium |

## Polecenia

```
node tests/ui.cjs                 # wszystkie testy, około minuty (Playwright i Chromium)
node tests/ui.cjs telefon         # jedna część: telefon, telefon2, laptop, laptop2, przeglad, drobne, rozmiary
python model/build_xj.py          # nowy model (Python 3.13, bpy 5.3.1, numpy)
```

Strony w Claude nie podają plików `.glb` ani `.bin`, dlatego skrypt zapisuje model także jako tekst w `app/model/xj.json`.

## Prawa autorskie

Instrukcja serwisowa w PDF jest chroniona i nie trafia do repozytorium ani na stronę. Są tu tylko fakty z numerem strony i własne opisy. three.js (MIT) i czcionka Barlow (OFL) mają swoje licencje obok plików.
