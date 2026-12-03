# Pred odoslaním – čo má vlastník doplniť a potvrdiť

Stav k 3. 12. 2026. Tento zoznam nie je súčasťou ponuky; je to pracovná pomôcka.

## Čo sa odosiela

| Č. | Súbor | Rozsah |
|---|---|---|
| – | `Sprievodny-list-UKS.pdf` | 1 strana A4 |
| 1 | `Hmotova-studia-Levocska-11.pdf` | 20 strán A4 na šírku |
| 2 | `Vykresova-priloha-A3.pdf` | 13 listov A3 |
| 3 | `Priloha-vizualizacia.pdf` | 4 strany A4 na šírku |

Počty strán sú uvedené v liste aj na titulnej strane štúdie a pri zostavení sa
prepočítajú. Ak niektorú prílohu vynecháte úplne, treba ju vyškrtnúť aj zo zoznamu
príloh v liste (`skripty/dokumenty.py`).

## 1. Polia, ktoré treba doplniť

V dokumentoch sú označené hranatými zátvorkami `[…]`.

| Čo | Kde |
|---|---|
| Kúpna cena (bez DPH, alebo s uvedením DPH) | list; štúdia s. 1, 2, 18, 19 |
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
- **Rozsah ponuky:** len predaj, alebo aj príprava projektu (štúdia s. 19 to uvádza ako
  otvorenú otázku na vlastníka).

## 3. Rozhodnutia o obsahu

- **Obraz z generátora (AI).** Posledná strana prílohy s vizualizáciou je obraz, v ktorom
  si generátor doplnil fasády, okná, strechy, okolitú zástavbu aj lávku cez tok. Je
  označený varovaním, ale úradný adresát ho môže čítať ako návrh. Bezpečnejšie je poslať
  prílohu bez tejto strany: prepínač `AI_OBRAZ = False` v `skripty/dokumenty.py`. Príloha
  má potom 3 strany a počet sa v liste aj na titulnej strane opraví sám.
- **Názov zdroja „Stará pekáreň – prezentácia pre fond“.** Štúdia ho cituje ako zdroj
  údajov („PDF s. N“). Názov prezrádza, že podklad vznikol pre financujúci fond. Ak to
  adresát nemá vedieť, treba zdroj premenovať, napríklad na „podklad vlastníka“.
- **Titulná strana s renderom.** Na titulnej strane je render hmôt variantu C. Ak má byť
  titulná strana bez obrázka: prepínač `TITUL_RENDER = False` v `skripty/dokumenty.py`.

## 4. Čo štúdia otvorene uvádza ako nevyriešené

Adresát sa na to bude pýtať. Podrobnosti sú v kapitole 8 štúdie.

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
- prepínače obsahu z bodu 3: `AI_OBRAZ` a `TITUL_RENDER` na začiatku `skripty/dokumenty.py`.

Potom spustite celý reťazec. Zostaví všetky štyri PDF a skontroluje čísla:

```bash
bash skripty/vsetko.sh --offline
```

Polia v liste (hlavička, dátum, podpis) sa dajú doplniť aj ručne po vytlačení.
