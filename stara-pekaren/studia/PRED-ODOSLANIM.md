# Pred odoslaním – čo má vlastník doplniť a potvrdiť

Stav k 8. 12. 2026. Tento zoznam nie je súčasťou ponuky; je to pracovná pomôcka.

## Čo sa odosiela

| Č. | Súbor | Rozsah |
|---|---|---|
| – | `Sprievodny-list-UKS.pdf` | 1 strana A4 |
| 1 | `Hmotova-studia-Levocska-11.pdf` | 12 strán A4 na šírku, s 3D obrazmi variantov A, B a C, leteckými zábermi okolia a fotografiami škôl |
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
| Spôsob výmazu záložného práva pri prevode | štúdia s. 3 |
| Vlastnoručný podpis konateľa (meno a funkcia sú vytlačené) | list |

Už doplnené podľa údajov vlastníka z 5. a 8. 12. 2026:

- **predkladateľ: BauHausEurope s. r. o.** – titulná strana štúdie (obchodné meno, sídlo, IČO),
  hlavička listu (sídlo, IČO, DIČ, IČ DPH, konateľ, telefón, e-mail) a podpis listu (meno
  a funkcia konateľa). Údaje sú prevzaté tak, ako ich vlastník uviedol; oproti obchodnému
  registru ich štúdia neoverovala;
- **miesto a dátum listu: Banská Bystrica 8. 12. 2026** – dátum podľa pokynu vlastníka, miesto
  podľa sídla firmy. Ak sa list podpisuje inde alebo v iný deň, zmeňte `MIESTO_LISTU`
  a `DATUM_LISTU`. Údaj „Stav podkladov 3. 12. 2026“ na titulnej strane štúdie ostáva – je to
  deň, ku ktorému sú overené podklady, nie dátum ponuky;
- **harmonogram variantu C: prvé trvalé byty v 12. mesiaci, všetky v 24. mesiaci** (cieľ vlastníka
  z 8. 12. 2026; predtým 16. a 38. mesiac) – list a štúdia s. 2, 6 až 9 a 11, výkresy č. 6 a 7.
  Štúdia k tomu doplnila dva odhady, ktoré treba potvrdiť: rekonštrukcia domov A a B za 6 mesiacov
  (podklad uvádza sanáciu hál do 10 mesiacov) a dom N1 za 6 mesiacov, lebo sa dá začať až
  po uvoľnení plochy modulov v 18. mesiaci;
- **kúpna cena: dohodou** – list a štúdia s. 1, 2 a 12; suma sa nikde neuvádza.
- **kapitola 7 (riziká, otvorené otázky, zoznam zdrojov) je zo štúdie vypustená** na pokyn vlastníka z 8. 12. 2026.
  Značky zdrojov pri číslach v texte ostali; titulná strana uvádza, že úplný zoznam zdrojov poskytne vlastník
  na vyžiadanie – majte ho pripravený (`podklady/`, funkcia `zdroje()` v `skripty/obsah.py`).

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
- **Rozsah ponuky:** len predaj, alebo aj príprava projektu (štúdia to už neuvádza –
  kapitola s otvorenými otázkami je vypustená).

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

Adresát sa na to bude pýtať. Podrobnosti sú v zhrnutí (s. 2) a v kapitole 4 štúdie; samostatná kapitola o rizikách je vypustená.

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

- list a titulná strana: `skripty/dokumenty.py` (kúpna cena `KUPNA_CENA`, miesto a dátum listu `MIESTO_LISTU`, `DATUM_LISTU`),
- údaje predkladateľa (sídlo, IČO, DIČ, IČ DPH, konateľ, telefón, e-mail): `podklady/predkladatel.json`. Súbor nie je
  vo verejnom repozitári, rovnako ako sprievodný list, ktorý ich obsahuje; bez súboru ostanú v liste polia `[…]`,
- text štúdie: `skripty/obsah.py`,
- prepínače obsahu z bodu 3: `REALISTICKE`, `LETECKY_ZABER` a `FOTO_SKOL` na začiatku `skripty/dokumenty.py`.

Potom spustite celý reťazec. Zostaví všetky tri PDF a skontroluje čísla:

```bash
bash skripty/vsetko.sh --offline
```

Predávajúci je podľa údajov vlastníka platiteľ DPH (§ 4, od 1. 9. 2020). Štúdia uvádza sumy bez DPH a režim DPH
pri prevode areálu nerieši – pred rokovaním o cene ho treba posúdiť s daňovým poradcom.
