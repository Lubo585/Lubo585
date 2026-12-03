# Pred odoslaním – čo má vlastník doplniť a potvrdiť

Stav k 3. 12. 2026. Tento zoznam nie je súčasťou ponuky; je to pracovná pomôcka.

## Čo sa odosiela

| Č. | Súbor | Rozsah |
|---|---|---|
| – | `Sprievodny-list-UKS.pdf` | 1 strana A4 |
| 1 | `Hmotova-studia-Levocska-11.pdf` | 11 strán A4 na šírku, s 3D obrazmi variantov A, B a C |
| 2 | `Vykresova-priloha-A3.pdf` | 7 listov A3: situácie C, A, B, rezy C, etapy C, bilancie, mapa škôl |

Počty strán sú uvedené v liste aj na titulnej strane štúdie a pri zostavení sa
prepočítajú. Samostatná príloha s vizualizáciou už nie je – obrazy sú priamo v štúdii.

Štúdia je skrátená na podstatné. Podrobnosti, ktoré v nej už nie sú (tabuľka všetkých škôl,
scenáre domácností, typy bytov a zákonné limity, program vybavenosti), ostali v pracovných
textoch `01-program.md` a `02-poloha-a-skoly.md` a vo výkresoch v priečinku `vykresy/`
(schémy podlaží, axonometrie, typické byty).

## 1. Polia, ktoré treba doplniť

V dokumentoch sú označené hranatými zátvorkami `[…]`.

| Čo | Kde |
|---|---|
| Kúpna cena (bez DPH, alebo s uvedením DPH) | list; štúdia s. 1, 2, 10, 11 |
| Kto ponuku predkladá – obchodné meno | štúdia s. 1 |
| Hlavička odosielateľa – obchodné meno, sídlo, IČO, kontaktná osoba, telefón, e-mail | list |
| Miesto a dátum | list |
| Meno, funkcia a podpis osoby oprávnenej konať | list |
| Spôsob výmazu záložného práva pri prevode | štúdia s. 3 |

## 2. Čo treba potvrdiť

Tieto vety sú v liste alebo v štúdii napísané za vlastníka. Odošlite ich len vtedy,
ak platia.

- **Ponuky súčinnosti v liste:** bezodplatná obhliadka areálu; odovzdanie podkladov
  (list vlastníctva, potvrdenie mesta o funkčnom využití, znalecký posudok); súčinnosť
  pri zameraní a odborných posudkoch; rokovanie o dočasnom využití hál a spevnených
  plôch ešte pred prevodom.
- **Predmet ponuky:** celý areál, pozemky C KN 775/1 až 775/5, list vlastníctva č. 1382,
  výmera 10 789 m². Overte podľa aktuálneho listu vlastníctva.
- **Adresáti:** list je adresovaný Ústrednému krízovému štábu pri Ministerstve vnútra SR,
  na vedomie splnomocnencovi vlády SR pre rómske komunity a predsedovi Prešovského
  samosprávneho kraja. Mená v liste nie sú – doplňte ich, ak ich chcete uviesť, a overte
  adresu podateľne.
- **Znalecký posudok:** list sľubuje jeho odovzdanie. Hodnotu posudku štúdia neuvádza.
- **Rozsah ponuky:** len predaj, alebo aj príprava projektu (štúdia s. 11 to uvádza ako
  otvorenú otázku na vlastníka).

## 3. Rozhodnutia o obsahu

- **Realistické obrazy z generátora (AI).** Na titulnej strane a na stranách 4 až 7 sú
  obrazy, ktoré generátor vytvoril z renderov 3D modelu. Polohy, pôdorysy, výšky a počty
  podlaží domov zodpovedajú štúdii; fasády, materiály, zeleň a okolie doplnil generátor.
  Okolie areálu je na nich zobrazené ako lúky s niekoľkými domami, hoci areál leží
  v zastavanej časti mesta. Každý obraz nesie pás s upozornením a vedľa neho je render,
  z ktorého vznikol. Úradný adresát ho napriek tomu môže čítať ako návrh.
  Ak majú byť v štúdii len rendery 3D modelu: prepínač `REALISTICKE = False`
  v `skripty/dokumenty.py`.
- **Názov zdroja „Stará pekáreň – prezentácia pre fond“.** Štúdia ho cituje ako zdroj
  údajov („PDF s. N“). Názov prezrádza, že podklad vznikol pre financujúci fond. Ak to
  adresát nemá vedieť, treba zdroj premenovať, napríklad na „podklad vlastníka“.

## 4. Čo štúdia otvorene uvádza ako nevyriešené

Adresát sa na to bude pýtať. Podrobnosti sú v kapitolách 4 a 7 štúdie.

- Regulatív parkovania z územného plánu (2 státia na byt) nespĺňa žiadny variant;
  odporúčaný variant C má 37 miest z 268. Bez dohody s mestom je to prekážka.
- Dokument z 9. 1. 2026 je potvrdenie mesta o funkčnom využití, nie územné rozhodnutie.
- Hranica areálu vo výkresoch je orientačná. Presnú dá až export parciel z katastra.
- Kapacity škôl a materských škôl nie sú zistené.
- Sústredenie približne 550 obyvateľov na jednom mieste je v rozpore so zásadou
  desegregácie; štúdia preto ponuku formuluje ako jednu z možností.
- Štát na zasadnutí 2. 12. 2026 uviedol, že riešenie hľadá v obci.
- Náklady sú odhad z jednotkových cien vlastníka, nie rozpočet.

## 5. Podklady, ktoré štúdiu spresnia

- export parciel C KN 775/1 až 775/5 z katastra (GeoJSON, WGS84 alebo S-JTSK),
- aktuálny list vlastníctva č. 1382,
- zameranie budov a určenie, ktorý bytový dom je A a ktorý B,
- vlastné fotografie areálu a okolia s dátumom (satelitné zábery z Google Maps sa
  v štúdii nepoužili pre autorské práva).

## Ako doplniť údaje

Polia v bode 1 sa dopĺňajú v zdrojoch, nie v PDF:

- list a titulná strana: `skripty/dokumenty.py`,
- text štúdie: `skripty/obsah.py`,
- prepínač obsahu z bodu 3: `REALISTICKE` na začiatku `skripty/dokumenty.py`.

Potom spustite celý reťazec. Zostaví všetky tri PDF a skontroluje čísla:

```bash
bash skripty/vsetko.sh --offline
```

Polia v liste (hlavička, dátum, podpis) sa dajú doplniť aj ručne po vytlačení.
