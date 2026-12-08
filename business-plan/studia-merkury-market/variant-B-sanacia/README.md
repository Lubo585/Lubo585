# Merkury Market Stará Ľubovňa – variant B: sanácia pôvodnej haly + prístavba

Pracovná štúdia k rokovaniu (november 2026). Nadväzuje na variant A (novostavba) v nadradenom priečinku.

## Obsah

| Súbor | Popis |
|---|---|
| `Merkury_Market_Stara_Lubovna_jedna_strana_SK.pptx / .pdf`, `Merkury_Market_Stara_Lubovna_jedna_strona_PL.pptx / .pdf` | zhrnutie ponuky na jednej strane (SK + PL) na rýchle rozhodnutie: cena areálu po zľave, náklady výstavby, čo cena obsahuje, trh a poloha potoka |
| `Merkury_Market_Stara_Lubovna_variant_B_sanacia_pristavba_SK.pptx / .pdf` | prezentácia v slovenčine (33 strán, vrátane rezu územím k potoku, cien pozemkov, fotografií haly zvnútra a kancelárií a súhrnu hodnoty projektu) |
| `Merkury_Market_Stara_Lubovna_wariant_B_modernizacja_dobudowa_PL.pptx / .pdf` | prezentácia v poľštine |
| `Rozpocet_Merkury_Market_variant_B.xlsx` | položkový odhad nákladov SK/PL so vzorcami (67 položiek, súhrn bez DPH, porovnanie s novostavbou) |
| `vykresy/` | súčasný stav, situácia, doprava, pôdorys a schematický rez územím k potoku `rez_*.png` (SK + PL) |
| `vizualizacie/` | fotorealistické vizualizácie (Higgsfield, model GPT Image 2.6) vytvorené z 3D renderov; pôvodné rendery Blender Cycles sú v `vizualizacie/3d-model/`; letecké zábery sú aj s popisom potoka (`aerial_*_sk.jpg`, `aerial_*_pl.jpg`) |
| `zdroje/` | skripty: geometria (`layout.py`), výkresy (`draw_b.py`), rozpočet (`cost.py`), prezentácia (`build_deck.py`), jednostranové zhrnutie (`build_onepager.py`), popisy na leteckých záberoch (`annot.py`), 3D scéna (`blender/scene_b.py`) |

## Hlavné parametre

- Hala 45 × 64 m = 2 880 m² (1 667 m² sanácia + 1 213 m² prístavba), severný blok 4 NP ostáva (príjem tovaru, sklad, zázemie)
- Zadný jednosmerný okruh R 12,5 / 5,0 m, odstavný pruh LKW 20 × 3,5 m, v strede okruhu zadné parkovisko (14 šikmých státí)
- Výdaj tovaru napojený na halu: krytý dvor 7,5 × 23,75 m (178 m²) pri severnej stene, brána priamo z predajne, 3 výdajné státia pod prístreškom
- Vonkajšia oplotená zóna 321 m² (108 m² krytých), oplotený sklad stavebnín 349 m²
- 98 parkovacích miest (78 zákazníci + 4 ZŤP + 16 zamestnanci)
- Zastavanosť 36,4 %, zeleň 21,1 % (limity ÚPI: ≤ 50 %, ≥ 20 %)
- Potok Jakubianka tečie v zahĺbenom koryte približne 40 m od haly, orientačne 6–8 m pod úrovňou areálu (hrubý odhad z výškového modelu EU-DEM 25 m; presnú hodnotu určí geodetické zameranie)
- Hodnota projektu podľa predávajúceho (bez DPH): pozemok 10 789 m² × 150 €/m² = 1 618 350 € + hala so základmi 810 000 € + zrekonštruované kancelárie 300 m² 200 000 € + predplatené služby architekta 120 000 € + siete, prípojky a povolenia (úspora oproti zelenej lúke, časová úspora 8–12 mesiacov) 400 000 € = 3 148 350 €; zľava 730 000 €; cena po zľave 2 418 350 €
- Dopyt podľa predávajúceho: termálne kúpele Rauschenbach vo Vyšných Ružbachoch (8 km) – projekt A 8 300 000 € (93 apartmánov), projekt B 17 200 000 € (182 apartmánov + wellness a termy); stavebniny sa plánujú nakupovať hlavne v Merkury Market
- Povolenia podľa predávajúceho: územné konanie trvalo 4 roky (podané 2022, rozhodnuté 2026); rekonštrukcia haly na ohlásenie stavby; predávajúci sa zaväzuje pomôcť s povolením na dobudovanie haly
- Odhad investičných nákladov 4,40 mil. € bez DPH (ZRN 3,76 mil. € + 3 % VRN + 6 % projekt a inžiniering + 8 % rezerva), presnosť ±15 %

## Predpoklady

- Rozmery budov odčítané z ortofotomapy a katastra (±0,5 m), bez geodetického zamerania
- Náklady sanácie závisia od stavebno-technického prieskumu ŽB skeletu, základov a strechy
- Administratívna budova (súp. č. 345) je mimo rozsahu
- Referenčné projekty Merkury Market: Olkusz (MOFO Architekci) a Kęty

## Poznámka k vizualizáciám

Fotorealistické zábery vznikli úpravou 3D renderov štúdie v nástroji Higgsfield. Budova, dispozícia areálu a logá zodpovedajú návrhu; okolie, autá, zeleň, podoba brehov potoka a drobné detaily sú dotvorené a ilustračné – nejde o fotografie skutočného stavu.
