# Hmotová štúdia – Levočská 11, Stará Ľubovňa

Priečinok obsahuje podklady, výpočty a výstupy hmotovej štúdie sociálneho nájomného
bývania na areáli bývalej pekárne (Levočská 11, Stará Ľubovňa). Štúdia je prílohou
ponuky na odkúpenie celého areálu štátom.

Adresáti: Ústredný krízový štáb / MV SR, splnomocnenec vlády SR pre rómske komunity,
Prešovský samosprávny kraj.

## Záväzné pravidlá

1. **Všetko po slovensky** – texty, názvy súborov výstupov, popisy vo výkresoch, komentáre
   v skriptoch, commit správy.
2. **Sumy sú bez DPH**, ak nie je výslovne uvedené inak. Pri prevzatej sume s DPH to vždy napíš.
3. **Každé číslo má zdroj.** Povolené typy zdroja:
   - `PDF s. N` – strana podkladu `podklady/Stara-pekaren-prezentacia-pre-fond.pdf`,
   - `potvrdenie MsÚ s. N` – `podklady/Potvrdenie-MsU-funkcne-vyuzitie-2026-01-09.pdf`
     (územnoplánovacia informácia z 9. 1. 2026; nie je to územné rozhodnutie),
   - `predpis` – zákon, vyhláška, norma s paragrafom / článkom a odkazom,
   - `web` – verejný zdroj s URL a dátumom,
   - `výpočet` – výstup skriptu vo `vypocet/` (číslo musí byť v JSON),
   - `odhad` – vlastný predpoklad štúdie.
4. **Odhady sú vždy označené** slovom „odhad“ (v texte, tabuľke aj vo výkrese) a je pri nich
   uvedené, z čoho vychádzajú.
5. **Nič si nevymýšľaj.** Ak údaj chýba, napíš „nezistené“ alebo ho zaraď do otvorených
   otázok (`podklady/otvorene-otazky.md`). Nedopĺňaj mená, dátumy, čísla uznesení ani
   parametre budov, ktoré nie sú v podkladoch.
6. **Štúdia nie je architektonický projekt.** Každý výkres nesie označenie
   „hmotová štúdia – nie je projektová dokumentácia“. Statika, požiarna bezpečnosť,
   preslnenie, denné osvetlenie, odstupy, hluk a siete sa overujú až v projekte.
7. **Kúpna cena: „dohodou“** (údaj vlastníka, 5. 12. 2026). Suma sa v dokumentoch neuvádza.
   Predkladateľ ponuky: BauHausEurope s. r. o. (údaj vlastníka, 5. a 8. 12. 2026). Kúpna cena je
   v `skripty/dokumenty.py` (`KUPNA_CENA`) a v `skripty/obsah.py`; miesto a dátum listu tamže
   (`MIESTO_LISTU`, `DATUM_LISTU`). Sídlo, IČO, DIČ, IČ DPH, konateľ a kontakt sú
   v `podklady/predkladatel.json` (nie je v repozitári); bez súboru ostanú v liste polia `[…]`.
8. **Vecný tón.** Bez hodnotenia rozhodnutí štátu, obce či mesta; bez stigmatizujúcich
   formulácií o obyvateľoch.
9. **Geometria:** situácia zo s. 6 PDF je len ilustračná. Súbor
   `podklady/parcely-775.geojson` je do dodania exportu z katastra **orientačný**
   (odvodený z OpenStreetMap a kalibrovaný na výmeru z LV). Bilancie plôch sa počítajú
   z výmery 10 789 m² (PDF s. 4), nie z nakreslenej hranice.
10. **Jeden zdroj pravdy pre čísla:** `vypocet/kapacita.json` (generuje `vypocet/kapacita.py`).
    Texty, výkresy aj PDF preberajú čísla odtiaľ; po zmene vstupov spusti celý reťazec
    (`skripty/vsetko.sh`) a kontrolu (`skripty/kontrola.py`).

## Štruktúra

| Cesta | Obsah |
|---|---|
| `podklady/` | pôvodné PDF, potvrdenie MsÚ, fakty, situácia v Kolačkove, právny rámec, geometria, otvorené otázky |
| `podklady/foto-okolie/` | satelitné zábery okolia z Google Maps – podklad okolia v 3D scéne a leteckého záberu v štúdii; zábery nie sú v repozitári (pozri README) |
| `podklady/foto-skoly/` | fotografie škôl prevzaté z verejných webov a `zaznam.json` so zdrojmi a stavom práv; fotografie nie sú v repozitári (pozri README) |
| `vypocet/` | `vstupy.json`, `kapacita.py`, `kapacita.json` |
| `skripty/` | geometria, dostupnosť, mapa škôl, výkresy, dáta 3D scény, zostavenie PDF, `kontrola.py`, `vsetko.sh` (celý reťazec) |
| `studia/` | výsledné PDF: skrátená štúdia (12 strán, bez kapitoly o rizikách a zdrojoch – vypustená na pokyn vlastníka 8. 12. 2026; s 3D obrazmi variantov A, B, C, leteckými zábermi okolia a fotografiami škôl; PDF nie je v repozitári), sprievodný list, výkresová príloha A3 (7 listov); pracovné texty `01-program.md` a `02-poloha-a-skoly.md`, mapa, `vykresy/`; `PRED-ODOSLANIM.md` (čo má vlastník doplniť) |
| `studia/vizualizacia/` | 3D scéna hmôt (okolie a varianty A, B, C), rendery, rendery v leteckom zábere a realistické obrazy z generátora (AI), všetky s popisným pásom (pozri README); vkladajú sa priamo do štúdie |

## Citlivosť

Podkladové PDF je pracovný dokument dlžníka pre financujúci fond (úverové podmienky,
ťarchy). Nezverejňuj ho ani údaje o úvere mimo okruhu adresátov bez súhlasu vlastníka.

Repozitár je verejný. Do repozitára sa preto **neukladajú** (pozri `.gitignore`): podkladové
PDF dlžníka, sken potvrdenia MsÚ, `podklady/fakty.md`, `podklady/otvorene-otazky.md`,
`podklady/udaje-doverne.json` (hodnota posudku, zostatok záložného práva), satelitné zábery
Google Maps a obrazy, ktoré ich obsahujú (`studia/letecky-zaber-okolie.jpg`,
`studia/letecky-zaber-areal.jpg`, `studia/vizualizacia/*-zaber*.jpg`), fotografie škôl prevzaté z webov, neoznačené rendery,
PDF štúdie (obsahuje letecký záber a fotografie škôl), `podklady/predkladatel.json` (konateľ,
telefón, e-mail) a sprievodný list (PDF aj HTML zdroj), ktorý tieto kontaktné údaje obsahuje. Tieto súbory má vlastník v archíve;
reťazec `skripty/vsetko.sh --offline` beží aj bez nich – štúdia sa potom zostaví bez strán
s leteckými zábermi a fotografiami a s rendermi bez záberu.

Obsah tretích osôb v štúdii: letecký záber Google Maps vždy s uvedením práv pri obraze,
fotografie škôl vždy so zdrojom; súhlas nositeľov práv k fotografiám si pred odoslaním
vyžiada vlastník (`studia/PRED-ODOSLANIM.md`, bod 3).
