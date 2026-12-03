# Satelitné zábery okolia z Google Maps

Zábery aktuálneho okolia areálu stiahnuté z Google Maps (satelitná vrstva) dňa 3. 12. 2026.
Samotné zábery (`*.png`) nie sú v repozitári; v repozitári sú len záznamy o nich (`*.json`).

| Súbor | Rozsah | Na čo slúži |
|---|---|---|
| `sat-okolie-detail.png` | približne 900 × 900 m, bez štítkov a ovládacích prvkov, sever hore | farby striech a polohy stromov v 3D scéne; podklad terénu v renderoch; záber areálu zblízka v štúdii (`studia/letecky-zaber-areal.jpg`, výrez 440 m) |
| `sat-okolie-stredne.png` | širší výrez okolia | letecký záber so školami v štúdii (`studia/letecky-zaber-okolie.jpg`, výrez 1 300 m) |
| `sat-okolie-siroke.png` | približne 3,5 × 3,5 km | pozadie pri podkladaní záberu pod rendery |
| `sat-ms-komenskeho.png` | približne 400 × 400 m so stredom v adresnom bode Komenského 8 | výrez pri škole, ku ktorej sa nenašla fotografia (`studia/foto-skoly/ms-komenskeho-zaber.jpg`) |
| `sat-01-areal.png` až `sat-04-mesto.png` | snímky obrazovky s ovládacími prvkami mapy | prvé pracovné zábery, v štúdii nepoužité |

Presná adresa URL, stred záberu, mierka a údaje o právach sú pri každom zábere v súbore
`<meno>.json` (staršie zábery v `zaznam.json`).

## Čo o záberoch platí

- **Zdroj:** Google Maps, satelitná vrstva [web – adresy v `*.json`, 3. 12. 2026].
- **Dátum snímania: nezistené.** Google ho pri záberoch neuvádza; „aktuálne“ znamená len
  to, čo Google v deň stiahnutia zobrazoval. Stav na mieste môže byť iný.
- **Rozlíšenie:** približne 0,4 m na bod obrazu; podrobnejšie snímky Google pre toto miesto
  neposkytuje.
- **Práva:** Snímky © 2026 Airbus, CNES / Airbus, Eurosense/Geodis Slovakia, Maxar
  Technologies, Údaje máp © 2026 Google. Toto uvedenie práv musí byť pri každom obraze,
  ktorý záber obsahuje.
- **Použitie v štúdii:** zásady Google pre mapové produkty dovoľujú obsah Google Maps
  v tlačených obchodných dokumentoch (správy, ponuky, prezentácie) pri dodržaní podmienok
  služby a s uvedením práv pri obraze; obsah sa nesmie výrazne meniť
  [web – https://about.google/brand-resource-center/products-and-services/geo-guidelines/, 3. 12. 2026].
  V štúdii sú zábery na strane 4 (okolie so značkami škôl, areál zblízka), jeden výrez na
  strane 5 a malé náhľady „render v leteckom zábere“. Posúdenie, či sú náhľady v súlade so zásadami, je na vlastníkovi
  (`studia/PRED-ODOSLANIM.md`, bod 3).
- **Zverejnenie:** zábery ani obrazy, ktoré ich obsahujú, sa nedávajú do verejného repozitára
  ani na web.

## Čo sa zo záberu odvodilo

`skripty/okolie_z_fotky.py` → `podklady/okolie-z-fotky.json`: trieda farby strechy každej
okolitej budovy (priemer farby záberu v pôdoryse z OpenStreetMap), zoznam pôdorysov, v ktorých
je na zábere zeleň (do scény sa neberú), a polohy stromov – **odhad** z farby záberu.

## Čo sa nepodarilo

**Street View (pohľady z ulice) sa stiahnuť nepodarilo.** Panoráma sa na mape našla, ale
Google obrazové dlaždice tomuto prostrediu neposkytol (odpoveď 403), takže snímky vyšli
čierne a boli zmazané. Prístup cez internú službu Google bol zablokovaný a neobchádzal sa.
Zásady Google navyše zábery Street View v tlači nedovoľujú.

**Čo dodať namiesto toho:** vlastné fotografie areálu a okolia (ideálne s dátumom).
Odporúčané pohľady: vjazd z Levočskej ulice, oba bytové domy, haly, severná hranica pri toku,
východná hranica, pohľad na susednú zástavbu.
