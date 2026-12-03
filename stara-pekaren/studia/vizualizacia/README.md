# 3D vizualizácia hmôt – varianty A, B a C

Ilustračné obrazy k hmotovej štúdii; nie sú návrhom architekta ani projektovou
dokumentáciou. Obrazy sú priamo v štúdii (`studia/Hmotova-studia-Levocska-11.pdf`): variant C
na titulnej strane a na stranách 4 a 5, variant A na strane 6, variant B na strane 7.
Prepínačom `REALISTICKE` v `skripty/dokumenty.py` sa dajú realistické obrazy z generátora
nahradiť rendermi 3D modelu.

## Čo je čo

| Súbor | Čo to je | Odkiaľ |
|---|---|---|
| `A-render.jpg`, `B-render.jpg`, `C-render.jpg` | render 3D modelu hmôt variantu, nadhľad od juhozápadu | 3D scéna z dát štúdie |
| `C-render-vychod.jpg` | render variantu C od juhovýchodu, spoza toku | 3D scéna z dát štúdie |
| `*-render-maly.jpg` | ten istý render s jedným riadkom pásu väčším písmom (malé náhľady v štúdii) | `skripty/oznac_vizualizacie.py` |
| `A-realisticky.jpg`, `B-realisticky.jpg`, `C-realisticky.jpg`, `C-realisticky-vychod.jpg` | **realistický obraz vytvorený generátorom (AI)** z príslušného renderu | Higgsfield, 3D Jutsu |
| `scena.glb` | 3D model scény s variantom C (dá sa otvoriť v bežnom prehliadači 3D modelov) | export zo scény |
| `scena.json` | dáta scény v lokálnych súradniciach (metre): okolie a všetky tri varianty | `skripty/vizualizacia_3d.py` |
| `scena_bpy_1.py` | skript pre Blender 5.x: terén, okolie, kamery, svetlá | `skripty/vizualizacia_3d.py` |
| `scena_bpy_2_A.py`, `scena_bpy_2_B.py`, `scena_bpy_2_C.py` | skript pre Blender 5.x: jeden variant návrhu (nahradí predošlý) | `skripty/vizualizacia_3d.py` |
| `scena_bpy_render.py` | nastavenie a spustenie renderu | ručne |
| `surove/` | rendery a obrazy z generátora bez popisného pásu (nie sú v repozitári) | – |

Každý obrázok nesie na spodnom okraji pás s označením. Pás dopĺňa
`skripty/oznac_vizualizacie.py`; obrázky zo `surove/` bez neho ďalej nešír.

## Čo zodpovedá štúdii a čo nie

**Zo štúdie [výpočet – `vypocet/kapacita.json`, `vypocet/vstupy.json`]:** poloha, pôdorys,
počet podlaží a výška hmôt každého variantu, komunikácie, parkoviská a počet státí,
ihriská, záhrada materskej školy, dvory a stojiská odpadu.

**Ilustračné už v 3D modeli:**

- okná, balkóny, vstupy a farby fasád – pravidelný raster podľa počtu podlaží, nie návrh fasád,
- hranica areálu – orientačná, do dodania exportu z katastra,
- okolité budovy, cesty a tok – pôdorysy z OpenStreetMap (© prispievatelia OpenStreetMap, ODbL);
  zobrazené sú len budovy v blízkom okolí,
- výšky a strechy okolitých budov – **odhad** (počet podlaží z OpenStreetMap × 3 m, inak 6 m;
  malé budovy so šikmou strechou),
- stromy a vozidlá – ilustračné; nejde o návrh sadových úprav,
- terén – zobrazený ako rovina; skutočný sklon územia nie je zohľadnený.

**Na realistických obrazoch navyše:** generátor zachoval polohy, pôdorysy, výšky a počty
podlaží domov, cesty a plochy v areáli (porovnané s rendermi). Fasády, okná, balkóny,
materiály striech, zeleň, vozidlá a okolie si doplnil sám. Okolie areálu vyzerá na obrazoch
ako lúky s niekoľkými domami, hoci areál leží v zastavanej časti mesta; tok Jakubianka je
na niektorých obrazoch užší než v modeli. Tieto detaily nezodpovedajú skutočnosti ani návrhu.

## Ako to vzniklo

1. `skripty/vizualizacia_3d.py` pripraví `scena.json` a skripty pre Blender.
2. Scéna bola postavená a vyrenderovaná v hostovanej službe Higgsfield 3D Jutsu
   (Blender v cloude). Do služby išla len geometria v lokálnych súradniciach, bez adresy,
   mien a údajov o projekte. Varianty sa stavali postupne (A, B, C); v scéne ostal variant C.
3. Realistické obrazy vznikli piatimi generovaniami z renderov (štyri použité, jedno
   opakované pre variant A; spolu 12,5 kreditu účtu Higgsfield, stav 3. 12. 2026).

Skripty `scena_bpy_*.py` sa dajú spustiť aj v bežnom Blenderi 5.x – v `scena_bpy_render.py`
treba riadok s `artifacts.file(...)` nahradiť cestou k výstupnému PNG.
