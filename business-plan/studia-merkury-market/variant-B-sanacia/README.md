# Merkury Market Stará Ľubovňa – variant B: sanácia pôvodnej haly + prístavba

Pracovná štúdia k rokovaniu (november 2026). Nadväzuje na variant A (novostavba) v nadradenom priečinku.

## Obsah

| Súbor | Popis |
|---|---|
| `Merkury_Market_Stara_Lubovna_variant_B_sanacia_pristavba_SK.pptx / .pdf` | prezentácia v slovenčine (26 strán, vrátane cien pozemkov v Starej Ľubovni) |
| `Merkury_Market_Stara_Lubovna_wariant_B_modernizacja_dobudowa_PL.pptx / .pdf` | prezentácia v poľštine |
| `Rozpocet_Merkury_Market_variant_B.xlsx` | položkový odhad nákladov SK/PL so vzorcami (67 položiek, súhrn bez DPH, porovnanie s novostavbou) |
| `vykresy/` | súčasný stav, situácia, doprava, pôdorys (SK + PL) |
| `vizualizacie/` | fotorealistické vizualizácie (Higgsfield, model GPT Image 2.6) vytvorené z 3D renderov; pôvodné rendery Blender Cycles sú v `vizualizacie/3d-model/` |
| `zdroje/` | skripty: geometria (`layout.py`), výkresy (`draw_b.py`), rozpočet (`cost.py`), prezentácia (`build_deck.py`), 3D scéna (`blender/scene_b.py`) |

## Hlavné parametre

- Hala 45 × 64 m = 2 880 m² (1 667 m² sanácia + 1 213 m² prístavba), severný blok 4 NP ostáva (príjem tovaru, sklad, zázemie)
- Zadný jednosmerný okruh R 12,5 / 5,0 m, odstavný pruh LKW 20 × 3,5 m, v strede okruhu zadné parkovisko (14 šikmých státí)
- Výdaj tovaru napojený na halu: krytý dvor 7,5 × 23,75 m (178 m²) pri severnej stene, brána priamo z predajne, 3 výdajné státia pod prístreškom
- Vonkajšia oplotená zóna 321 m² (108 m² krytých), oplotený sklad stavebnín 349 m²
- 98 parkovacích miest (78 zákazníci + 4 ZŤP + 16 zamestnanci)
- Zastavanosť 36,4 %, zeleň 21,1 % (limity ÚPI: ≤ 50 %, ≥ 20 %)
- Doteraz preinvestované do projektu na architekta: 120 000 € bez DPH (nad rámec odhadu výstavby)
- Odhad investičných nákladov 4,40 mil. € bez DPH (ZRN 3,76 mil. € + 3 % VRN + 6 % projekt a inžiniering + 8 % rezerva), presnosť ±15 %

## Predpoklady

- Rozmery budov odčítané z ortofotomapy a katastra (±0,5 m), bez geodetického zamerania
- Náklady sanácie závisia od stavebno-technického prieskumu ŽB skeletu, základov a strechy
- Administratívna budova (súp. č. 345) je mimo rozsahu
- Referenčné projekty Merkury Market: Olkusz (MOFO Architekci) a Kęty

## Poznámka k vizualizáciám

Fotorealistické zábery vznikli úpravou 3D renderov štúdie v nástroji Higgsfield. Budova, dispozícia areálu a logá zodpovedajú návrhu; okolie, autá, zeleň a drobné detaily sú dotvorené a ilustračné – nejde o fotografie skutočného stavu.
