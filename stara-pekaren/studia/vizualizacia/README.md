# 3D vizualizácia hmôt – varianty A, B a C

Ilustračné obrazy k hmotovej štúdii; nie sú návrhom architekta ani projektovou
dokumentáciou. Obrazy sú priamo v štúdii (`studia/Hmotova-studia-Levocska-11.pdf`): variant C
na titulnej strane a na stranách 5 a 6, variant A na strane 7, variant B na strane 8.
Prepínačom `REALISTICKE` v `skripty/dokumenty.py` sa dajú realistické obrazy z generátora
nahradiť rendermi 3D modelu; prepínač `LETECKY_ZABER` vypúšťa letecký záber Google Maps.

## Čo je čo

| Súbor | Čo to je | Odkiaľ |
|---|---|---|
| `A-render.jpg`, `B-render.jpg`, `C-render.jpg` | render 3D modelu hmôt variantu, nadhľad od juhozápadu | 3D scéna z dát štúdie |
| `C-render-vychod.jpg` | render variantu C od juhovýchodu, spoza toku | 3D scéna z dát štúdie |
| `*-render-maly.jpg` | ten istý render s jedným riadkom pásu väčším písmom (malé náhľady v štúdii) | `skripty/oznac_vizualizacie.py` |
| `A-zaber.jpg`, `B-zaber.jpg`, `C-zaber.jpg`, `C-zaber-vychod.jpg` a `*-zaber-maly.jpg` | render 3D modelu vložený do leteckého záberu Google Maps (záber premietnutý na rovinu terénu); **nie sú v repozitári** – obsahujú obsah Google | `skripty/okolie_z_fotky.py`, `skripty/oznac_vizualizacie.py` |
| `A-realisticky.jpg`, `B-realisticky.jpg`, `C-realisticky.jpg`, `C-realisticky-vychod.jpg` | **realistický obraz vytvorený generátorom (AI)** z príslušného renderu a z renderu v leteckom zábere ako referencie okolia | Higgsfield, 3D Jutsu |
| `scena.glb` | 3D model scény s variantom C (dá sa otvoriť v bežnom prehliadači 3D modelov) | export zo scény |
| `scena.json` | dáta scény v lokálnych súradniciach (metre): okolie a všetky tri varianty | `skripty/vizualizacia_3d.py` |
| `scena_bpy_1.py` | skript pre Blender 5.x: terén, okolie, kamery, svetlá | `skripty/vizualizacia_3d.py` |
| `scena_bpy_2_A.py`, `scena_bpy_2_B.py`, `scena_bpy_2_C.py` | skript pre Blender 5.x: jeden variant návrhu (nahradí predošlý) | `skripty/vizualizacia_3d.py` |
| `scena_bpy_render.py` | nastavenie a spustenie renderu v troch prechodoch: obraz, tieňový prechod, maska terénu | ručne |
| `surove/` | rendery (s tieňovým prechodom a maskou terénu), rendery v leteckom zábere a obrazy z generátora bez popisného pásu (nie sú v repozitári) | – |

Každý obrázok nesie na spodnom okraji pás s označením. Pás dopĺňa
`skripty/oznac_vizualizacie.py`; obrázky zo `surove/` bez neho ďalej nešír.

## Čo zodpovedá štúdii a čo nie

**Zo štúdie [výpočet – `vypocet/kapacita.json`, `vypocet/vstupy.json`]:** poloha, pôdorys,
počet podlaží a výška hmôt každého variantu, komunikácie, parkoviská a počet státí,
ihriská, záhrada materskej školy, dvory a stojiská odpadu.

**Ilustračné už v 3D modeli:**

- okná, balkóny, vstupy a farby fasád – pravidelný raster podľa počtu podlaží, nie návrh fasád,
- hranica areálu – orientačná, do dodania exportu z katastra,
- okolité budovy, cesty a tok – pôdorysy z OpenStreetMap (© prispievatelia OpenStreetMap, ODbL;
  `podklady/osm/budovy-okolie.json`),
- výšky a tvar striech okolitých budov – **odhad** (počet podlaží z OpenStreetMap × 3 m, inak 6 m;
  malé budovy so šikmou strechou),
- farby striech okolitých budov a polohy stromov mimo areálu – odčítané z leteckého záberu
  Google Maps (`skripty/okolie_z_fotky.py` → `podklady/okolie-z-fotky.json`); polohy stromov sú
  **odhad** z farby záberu, výšky stromov sú ilustračné; pôdorysy, v ktorých je na zábere
  zeleň, sa do scény neberú,
- stromy v areáli a vozidlá – ilustračné; nejde o návrh sadových úprav,
- terén – zobrazený ako rovina; skutočný sklon územia nie je zohľadnený.

**Render v leteckom zábere (`*-zaber*.jpg`):** tam, kde je v renderi terén mimo areálu (zem,
cesty, chodníky, tok), je namiesto schematického terénu vložený letecký záber Google Maps
premietnutý do pohľadu kamery; tiene hmôt sú prenesené z tieňového prechodu. Záber je plochý –
budovy a stromy mimo areálu sú preto stále z 3D modelu a strechy či koruny stromov zo záberu
ležia „na zemi“ pod nimi alebo vedľa nich. Dátum snímania záberu Google neuvádza.

**Na realistických obrazoch navyše:** generátor zachoval polohy, pôdorysy, výšky a počty
podlaží domov, cesty a plochy v areáli (porovnané s rendermi). Fasády, okná, balkóny,
materiály striech, zeleň a vozidlá si doplnil sám. Okolie – cestu, tok, chodníky, lúky,
záhrady a dvory – vykreslil podľa renderu v leteckom zábere, ktorý dostal ako referenciu;
v polohe a tvare týchto prvkov sa so záberom zhoduje, v detailoch (povrchy, koruny stromov,
drobné stavby, autá na ceste) si vypomáha sám. Okolité budovy majú výšky z odhadu, nie zo
skutočnosti. Obraz nie je fotografia ani návrh.

## Ako to vzniklo

1. `skripty/vizualizacia_3d.py` pripraví `scena.json` a skripty pre Blender.
2. Scéna bola postavená a vyrenderovaná v hostovanej službe Higgsfield 3D Jutsu
   (Blender v cloude). Do služby išla len geometria v lokálnych súradniciach, bez adresy,
   mien a údajov o projekte. Varianty sa stavali postupne; `scena.glb` je variant C s okolím podľa
   leteckého záberu (revízia 8 projektu), v hostovanej scéne je naposledy postavený variant B.
3. `skripty/okolie_z_fotky.py` podložil pod rendery letecký záber Google Maps (lokálne,
   z prechodov renderu: obraz, tieňový prechod, maska terénu).
4. Realistické obrazy vytvoril generátor z renderu a z renderu v leteckom zábere ako
   referencie okolia. Do služby išli obrazy bez adresy, názvov a štítkov mapy.
   Prvá sada (päť generovaní pred doplnením okolia, 12,5 kreditu) bola nahradená druhou
   sadou so skutočným okolím (štyri generovania, 10 kreditov); spolu 22,5 kreditu účtu
   Higgsfield, stav 3. 12. 2026.

Skripty `scena_bpy_*.py` sa dajú spustiť aj v bežnom Blenderi 5.x – v `scena_bpy_render.py`
treba funkciu `vystup` nahradiť uložením do súboru PNG.
