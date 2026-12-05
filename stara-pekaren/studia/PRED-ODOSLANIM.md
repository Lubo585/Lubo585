# Pred odoslaním – čo má vlastník doplniť a potvrdiť

Stav k 5. 12. 2026. Tento zoznam nie je súčasťou ponuky; je to pracovná pomôcka.

## Čo sa odosiela

| Č. | Súbor | Rozsah |
|---|---|---|
| – | `Sprievodny-list-UKS.pdf` | 1 strana A4 |
| 1 | `Hmotova-studia-Levocska-11.pdf` | 13 strán A4 na šírku, s 3D obrazmi variantov A, B a C, leteckými zábermi okolia a fotografiami škôl |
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
| Hlavička odosielateľa – sídlo, IČO, kontaktná osoba, telefón, e-mail (obchodné meno je doplnené) | list |
| Miesto a dátum | list |
| Meno, funkcia a podpis osoby oprávnenej konať | list |
| Spôsob výmazu záložného práva pri prevode | štúdia s. 3 |

Už doplnené podľa údajov vlastníka z 5. 12. 2026:

- **predkladateľ: BauHausEurope s.r.o.** – titulná strana štúdie, hlavička a podpis listu;
  obchodné meno je napísané tak, ako ho uvádza podklad, overte ho podľa obchodného registra;
- **kúpna cena: dohodou** – list a štúdia s. 1, 2, 12 a 13; suma sa nikde neuvádza.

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
- **Rozsah ponuky:** len predaj, alebo aj príprava projektu (štúdia s. 13 to uvádza ako
  otvorenú otázku na vlastníka).

## 3. Rozhodnutia o obsahu

- **Realistické obrazy z generátora (AI).** Na titulnej strane a na stranách 6 až 9 sú
  obrazy, ktoré generátor vytvoril z renderov 3D modelu a z leteckého záberu okolia
  (Google Maps). Polohy, pôdorysy, výšky a počty podlaží domov zodpovedajú štúdii; fasády,
  materiály a zeleň doplnil generátor. Okolie (cesta, tok, chodníky, lúky, okolité domy)
  vykreslil podľa leteckého záberu, v detailoch sa však od skutočnosti líši. Každý obraz
  nesie pás s upozornením a vedľa neho je render 3D modelu vložený do leteckého záberu,
  z ktorého vznikol. Úradný adresát ho napriek tomu môže čítať ako návrh.
  Ak majú byť v štúdii len rendery 3D modelu: prepínač `REALISTICKE = False`
  v `skripty/dokumenty.py`.
- **Letecké zábery Google Maps (strana 4, jeden výrez na strane 5 a malé náhľady na stranách 6, 8 a 9).** Zásady
  Google pre mapové produkty dovoľujú použitie obsahu Google Maps v tlačených obchodných
  dokumentoch (správy, ponuky, prezentácie), ak sú dodržané podmienky služby a pri obraze
  je uvedený Google aj dodávatelia snímok [web – https://about.google/brand-resource-center/products-and-services/geo-guidelines/,
  časti „Print“ a „Required attribution“, 3. 12. 2026]. Uvedenie práv je v páse priamo pod
  každým záberom – neodstraňujte ho ani neorezávajte. Tie isté zásady nedovoľujú obsah
  „výrazne meniť“: na stranách 4 a 5 sú do záberov doplnené len značky a popisy; malé náhľady
  sú však záber premietnutý do šikmého pohľadu s vloženým 3D modelom. Či je takáto úprava
  v súlade so zásadami, posúďte; ak nie, prepínač `LETECKY_ZABER = False`
  v `skripty/dokumenty.py` stranu 4, výrez na strane 5 aj náhľady vypustí (štúdia použije rendery bez záberu).
  Zásady sa týkajú tlače; na web štúdiu so záberom nedávajte bez ďalšieho overenia.
  Dátum snímania záberu Google neuvádza – stav na mieste môže byť iný.
- **Fotografie škôl (strana 5).** Trinásť fotografií je prevzatých z webov škôl, mesta,
  regionálnych médií (lms.sk), STVR a portálu kampo.sk. Žiadna nemá voľnú licenciu;
  autorské práva patria autorom a prevádzkovateľom webov. Zdroj je uvedený pri každej
  fotografii a úplný zoznam s adresami je v `podklady/foto-skoly/zaznam.json`, uvedenie
  zdroja však súhlas nenahrádza. **Pred odoslaním si vyžiadajte súhlas** nositeľov práv,
  alebo fotografie nahraďte vlastnými, alebo ich vypustite prepínačom `FOTO_SKOL = False`
  v `skripty/dokumenty.py`. Ďalej:
  - fotografie zachytávajú starší stav (roky 2008 až 2026, pri štyroch rok nezistený);
  - pri budove ZŠ Podsadek na Levočskej ulici zdroj neuvádza číslo domu;
  - **štyri fotografie majú neistú identifikáciu** a je to pri nich napísané: ZŠ Podsadek 140
    (budova určená nepriamo), Spojená škola sv. Anny (budova v čase predchádzajúcej školy,
    upravená fotografia), Spojená škola Jarmočná 108 (adresa pri fotografii neuvedená),
    Centrum voľného času (na fotografii je Kino Tatra, ktoré centrum prevádzkuje). Overte
    ich, alebo ich zo štúdie vyraďte (`do_studie: false` v `podklady/foto-skoly/zaznam.json`);
  - MŠ Komenského 8 fotografiu nemá (nenašla sa); namiesto nej je výrez leteckého záberu
    Google Maps s krúžkom v adresnom bode – ktorá budova je materská škola, určené nie je.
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
- **Na overenie – budova ZŠ Podsadek na Levočskej ulici.** Štúdia ju podľa rešerše uvádza
  ako elokované pracovisko Levočská 22 so špeciálnymi triedami. Podľa článku lms.sk zo
  16. 9. 2026 je zrekonštruovaná budova na Levočskej ulici od septembra 2026 kmeňovou
  školou pre starších žiakov a v Podsadku ostáva pracovisko pre mladších
  [web – https://www.lms.sk/video-koniec-dvojzmennosti-v-podsadku-ziaci-uz-vyuzivaju-vynovene-priestrory, 3. 12. 2026].
  Štúdia sa podľa článku nemenila; stav overte na meste alebo v škole.
- Sústredenie približne 550 obyvateľov na jednom mieste je v rozpore so zásadou
  desegregácie; štúdia preto ponuku formuluje ako jednu z možností.
- Štát na zasadnutí 2. 12. 2026 uviedol, že riešenie hľadá v obci.
- Náklady sú odhad z jednotkových cien vlastníka, nie rozpočet.

## 5. Podklady, ktoré štúdiu spresnia

- export parciel C KN 775/1 až 775/5 z katastra (GeoJSON, WGS84 alebo S-JTSK),
- aktuálny list vlastníctva č. 1382,
- zameranie budov a určenie, ktorý bytový dom je A a ktorý B,
- vlastné fotografie areálu, okolia a škôl s dátumom – nahradia prevzaté fotografie škôl
  a doplnia letecký záber Google Maps, ktorého dátum snímania nie je známy.

## Ako doplniť údaje

Polia v bode 1 sa dopĺňajú v zdrojoch, nie v PDF:

- list a titulná strana: `skripty/dokumenty.py` (predkladateľ a kúpna cena: `PREDKLADATEL`, `KUPNA_CENA`),
- text štúdie: `skripty/obsah.py`,
- prepínače obsahu z bodu 3: `REALISTICKE`, `LETECKY_ZABER` a `FOTO_SKOL` na začiatku `skripty/dokumenty.py`.

Potom spustite celý reťazec. Zostaví všetky tri PDF a skontroluje čísla:

```bash
bash skripty/vsetko.sh --offline
```

Polia v liste (hlavička, dátum, podpis) sa dajú doplniť aj ručne po vytlačení.
