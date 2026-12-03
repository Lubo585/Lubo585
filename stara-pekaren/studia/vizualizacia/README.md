# 3D vizualizácia hmôt – variant C

Ilustračná príloha k hmotovej štúdii; nie je to návrh architekta ani projektová
dokumentácia. Obrázky sú zostavené do `studia/Priloha-vizualizacia.pdf` (príloha č. 3
ponuky) a render č. 1 je na titulnej strane štúdie. Obraz z generátora (AI) sa dá z prílohy
vynechať prepínačom `AI_OBRAZ` v `skripty/dokumenty.py`.

## Čo je čo

| Súbor | Čo to je | Odkiaľ |
|---|---|---|
| `3d-01-nadhlad-juhozapad.jpg` | render hmôt, nadhľad od juhozápadu | 3D scéna z dát štúdie |
| `3d-02-pohlad-z-urovne-ulice.jpg` | render hmôt, pohľad z úrovne ulice od juhozápadu | 3D scéna z dát štúdie |
| `3d-03-nadhlad-juhovychod.jpg` | render hmôt, nadhľad od juhovýchodu spoza toku | 3D scéna z dát štúdie |
| `render-titul.jpg` | render č. 1 bez popisného pásu, len pre titulnú stranu štúdie (popis je pod obrázkom) | `skripty/oznac_vizualizacie.py` |
| `ai-01-ilustracia-nadhlad.jpg` | **ilustračný obraz vytvorený generátorom (AI)** z renderu č. 1 | Higgsfield, 3D Jutsu |
| `scena.glb` | 3D model scény (dá sa otvoriť v bežnom prehliadači 3D modelov) | export zo scény |
| `scena.json` | dáta scény v lokálnych súradniciach (metre) | `skripty/vizualizacia_3d.py` |
| `scena_bpy_1.py`, `scena_bpy_2.py`, `scena_bpy_render.py` | skripty pre Blender 5.x, ktorými sa scéna postavila a vyrenderovala | `skripty/vizualizacia_3d.py` |
| `podklad-axonometria-C.png` | axonometria bez popisov | `skripty/vykresy.py` |
| `surove/` | rendery a AI obraz bez popisného pásu | – |

Každý obrázok nesie na spodnom okraji pás s označením. Pás dopĺňa
`skripty/oznac_vizualizacie.py`; obrázky zo `surove/` bez neho ďalej nešír.

## Čo zodpovedá štúdii a čo nie

**Zo štúdie [výpočet – `vypocet/kapacita.json`, `vypocet/vstupy.json`]:** poloha, pôdorys,
počet podlaží a výška ôsmich hmôt variantu C (dva jestvujúce bytové domy, dve haly,
štyri novostavby), komunikácie, parkoviská, ihriská, záhrada MŠ, dvory a stojiská odpadu.

**Orientačné alebo ilustračné:**

- hranica areálu – orientačná, do dodania exportu z katastra (`podklady/otvorene-otazky.md`),
- okolité budovy, cesty a tok – pôdorysy z OpenStreetMap (© prispievatelia OpenStreetMap, ODbL),
- výšky okolitých budov – **odhad** (počet podlaží z OpenStreetMap × 3 m, inak 6 m),
- stromy – ilustračné, rozmiestnené náhodne v zeleni; nejde o návrh sadových úprav,
- terén – zobrazený ako rovina; skutočný sklon územia nie je zohľadnený.

**Na AI obraze navyše:** generátor zachoval polohu a približný tvar hmôt, ale fasády, okná,
balkóny, strechy, počet podlaží nižších domov a hál, okolitú zástavbu, lávku cez tok,
vozidlá a zeleň si doplnil sám. Tieto detaily nezodpovedajú skutočnosti ani návrhu. Obraz
slúži len na predstavu o mierke zástavby.

## Ako to vzniklo

1. `skripty/vizualizacia_3d.py` pripraví `scena.json` a skripty pre Blender.
2. Scéna bola postavená a vyrenderovaná v hostovanej službe Higgsfield 3D Jutsu
   (Blender v cloude). Do služby išla len geometria v lokálnych súradniciach, bez adresy,
   mien a údajov o projekte.
3. Ilustračný obraz vznikol jedným generovaním z renderu č. 1 (spotreba 2,5 kreditu
   účtu Higgsfield, stav 3. 12. 2026).

Skripty `scena_bpy_*.py` sa dajú spustiť aj v bežnom Blenderi 5.x – v `scena_bpy_render.py`
treba riadok s `artifacts.file(...)` nahradiť cestou k výstupnému PNG.
