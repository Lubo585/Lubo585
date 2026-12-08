# Program a kapacita – Levočská 11, Stará Ľubovňa

*Hmotová štúdia – nie je projektová dokumentácia. Generované skriptom `skripty/dokumenty.py` z `vypocet/kapacita.json` (3. 12. 2026); text neupravujte ručne – zmeňte vstupy a spustite `skripty/vsetko.sh`. Sumy sú bez DPH, ak nie je uvedené inak. Značka v hranatých zátvorkách je zdroj údaja.*

## 1. Domácnosti a potreba bytov

Cieľ: 550 osôb, z toho 300 detí (54,5 %) *[zadanie]*. Počet a zloženie domácností nie sú známe. Oporné body: 120 unimobuniek, t. j. 4,58 osoby na jednu *[web – médiá, 2. 12. 2026]*; 555 obyvateľov v 80 obydliach, t. j. 6,9 osoby na obydlie *[web – SMARK 2025]*; 4,3 osoby na domácnosť v marginalizovaných rómskych komunitách *[web – EU SILC MRK 2020]*. Štúdia preto počíta tri scenáre priemernej veľkosti domácnosti *[odhad – model rozdelenia veľkostí domácností]*.

| Osôb na domácnosť | Domácností | 1 – 3 os. | 4 – 5 os. | 6 – 8 os. | 9 a viac | Potreba 2-izb. | 3-izb. | 4-izb. | Bytov spolu |
|---|---|---|---|---|---|---|---|---|---|
| 4,0 | 138 | 58 | 54 | 24 | 2 | 60 | 54 | 26 | 140 |
| 4,6 | 120 | 36 | 48 | 32 | 4 | 40 | 48 | 36 | 124 |
| 5,5 | 100 | 17 | 36 | 38 | 9 | 26 | 36 | 47 | 109 |

Priradenie: 1 – 3 osoby → 2-izbový byt, 4 – 5 osôb → 3-izbový, 6 – 8 osôb → 4-izbový, 9 a viac osôb → dvojica susediacich bytov 4-izbový + 2-izbový (viacgeneračná rodina) *[odhad]*. Skutočnú štruktúru domácností treba zistiť terénnym zisťovaním ešte pred projektom.

## 2. Bytový mix a zákonné limity

### Limity pre sociálne nájomné byty a ako ich návrh plní

| Parameter | Limit | Predpis | Návrh |
|---|---|---|---|
| Najväčší byt | 80 m² vrátane balkóna a lodžie | § 22 ods. 1, § 2 ods. 1 písm. f) zákona č. 443/2010 Z. z. | najväčší byt 78,0 m² (4-izbový s balkónom) |
| Priemerná plocha bytov v dome | 60 m² | § 8 ods. 1, § 11 ods. 1 písm. b) zákona č. 443/2010 Z. z. | najvyšší priemer domu vo variante C 59,4 m² |
| Univerzálne navrhnuté byty | 15 % bytov v budove s výťahom | § 11 ods. 1 písm. d) zákona č. 443/2010 Z. z. | potreba vo variante C 20; bezbariérových bytov na prízemí 10 |
| Výťah | bytový dom s viac ako štyrmi nadzemnými podlažiami | § 33 ods. 2 vyhlášky č. 532/2002 Z. z. | nové domy N1, N3, N4, N5 majú výťah; domy A a B (3 a 4 NP) ho mať nemusia |
| Parkovanie | najmenej 1 stojisko na byt | § 44 ods. 1 vyhlášky č. 532/2002 Z. z. | variant C: 37 miest na 134 bytov – neplní |
| Obytná miestnosť | najmenej 8 m² | STN 73 4301 (znenie neoverené) | najmenšia izba 9,2 m² |

### Typy bytov v module skeletu

| Typ | Plocha (m²) | S balkónom (m²) | Osoby bežne / najviac | Počet vo variante C | Zdroj plochy |
|---|---|---|---|---|---|
| 2-izbový malý | 41,0 | 45,0 | 3 / 4 | 42 | odhad – delenie modulu z PDF s. 9 |
| 2-izbový | 49,0 | 53,0 | 3 / 4 | 16 | odhad – delenie modulu z PDF s. 9 |
| 2-izbový bezbariérový | 60,1 | 64,1 | 3 / 4 | 10 | odhad – delenie modulu z PDF s. 9 |
| 3-izbový malý | 48,8 | 52,8 | 4 / 5 | 6 | PDF s. 9, 10 |
| 3-izbový | 61,0 | 65,0 | 5 / 6 | 44 | PDF s. 9, 10 |
| 4-izbový | 74,0 | 78,0 | 7 / 8 | 16 | odhad – delenie modulu z PDF s. 9 |

Zákonný limit 80 m² vrátane balkóna nedovoľuje byt väčší než 4-izbový. Pre domácnosti s deviatimi a viac členmi štúdia navrhuje susediace dvojice bytov na podlažiach typu Q. Vo variante C je 4-izbových bytov 16 (11,9 %); pri scenári 4,6 osoby ich chýba 20, pri scenári 5,5 osoby 31 *[výpočet]* – ak sa potvrdia väčšie domácnosti, treba v projekte zmeniť skladbu podlaží v prospech typu Q.

## 3. Občianska vybavenosť

| Zariadenie | Plocha | Zdroj plochy |
|---|---|---|
| Komunitné centrum (spoločenská miestnosť, klubovňa, učebňa, kuchynka, kancelária, sklad, hygiena, stredisko osobnej hygieny a práčovňa) | 260 m² | odhad – horná hranica typu komunitného centra s maximálnymi nárokmi (200 – 250 m² úžitkovej plochy podľa parametrov MV SR pre OP ĽZ z roku 2016) zaokrúhlená nahor |
| Terénna sociálna práca a správa domov (2 kancelárie, poradenská miestnosť, zázemie, domovník) | 90 m² | odhad |
| Ambulancia (všeobecný lekár pre deti a dorast + sesterská / asistent osvety zdravia, čakáreň, hygiena) | 110 m² | odhad – ambulancia min. 13 m², prípravovňa 10 m², čakáreň 10 m² (vyhláška MZ SR č. 236/2025 Z. z.) × 2 pracoviská + hygiena a zázemie |
| Materská škola / detské centrum – 3 triedy, spolu do 60 detí | 500 m² | odhad – herňa a spálňa najmenej 3 m² na dieťa (§ 2 ods. 2 vyhlášky MZ SR č. 75/2023 Z. z.) + jedáleň, šatne, hygiena, výdajňa, zázemie; spolu cca 8 m² na dieťa |
| Ihriská a pobytové plochy (detské ihrisko, ihrisko pre najmenších, multifunkčné ihrisko) | 1 200 m² | odhad – cieľ najmenej 4 m² na dieťa (300 detí); odporúčací ukazovateľ Štandardov minimálnej vybavenosti obcí (2010) je 0,8 + 0,7 m² na obyvateľa |

Vnútorné priestory spolu 960 m² *[odhad]*. Vo variante C sú umiestnené takto: komunitné centrum a viacúčelová hala vo veľkej hale (896 m²), materská škola v malej hale (456 m²), ambulancia a terénna sociálna práca na prízemí domu B (327,5 m²); spolu 1 679,8 m² podlažnej plochy. Vybavenosť má slúžiť aj obyvateľom okolia, nie len areálu.

## 4. Varianty

- **Variant A – haly ostávajú na obchod.** Domy A a B sa nadstavia na 8 NP, prvé dve podlažia ostávajú nebytové (priliehajú k halám), dva nové 8-podlažné domy na dnešnom parkovisku. Kapacita 531 osôb cieľ nedosahuje (−19); nesie statické riziko nadstavby na skelete z roku 1989 *[PDF s. 18]*.
- **Variant B – haly nahradené nižšími domami.** Haly sa zbúrajú; osem domov s 3 – 5 NP, materská škola a komunitné centrum na prízemiach. Najviac zelene (39,0 %) a najnižšia zástavba, ale obyvatelia čakajú na byty mimo areálu do 25. mesiaca *[výpočet; čas – odhad]*.
- **Variant C – etapy bez sťahovania mimo areál.** Dočasné moduly ihneď na dvore za domom B, haly (skrátené o krajné polia, aby domy A a B dostali denné svetlo) slúžia od začiatku ako vybavenosť; domy A a B sa len rekonštruujú; štyri nové domy so 6 NP po etapách *[výpočet]*.

| Ukazovateľ | Variant A | Variant B | Variant C (odporúčaný) |
|---|---|---|---|
| Počet bytov | **121** | **138** | **134** |
| z toho 2- / 3- / 4-izbové | 53 / 46 / 22 | 70 / 48 / 20 | 68 / 50 / 16 |
| Bezbariérové byty na prízemí | 4 | 8 | 10 |
| Kapacita – osoby bežne / najviac | **531** / 652 | **584** / 722 | **560** / 694 |
| Rozdiel oproti cieľu 550 osôb | −19 | +34 | +10 |
| Najviac podlaží (limit 8 NP) | 8 NP | 5 NP | 6 NP |
| Podlažná plocha spolu | 12 369 m² | 11 381 m² | 11 434 m² |
| z toho občianska vybavenosť / obchod | 1 305 m² / 1 952 m² | 1 302 m² / – | 1 680 m² / – |
| Zastavanosť (limit 50 %) | 3 254 m² · 30,2 % | 2 602 m² · 24,1 % | 3 304 m² · 30,6 % |
| Zeleň (limit najmenej 20 %) | 3 136 m² · 29,1 % | 4 206 m² · 39,0 % | 3 419 m² · 31,7 % |
| Ihriská a pobytové plochy · na dieťa | 589 m² · 2,0 m² | 1 111 m² · 3,7 m² | 1 316 m² · 4,4 m² |
| Parkovanie: návrh / regulatív 2 na byt | 115 / 323 | 42 / 276 | 37 / 268 |
| Hustota | 492 osôb/ha | 541 osôb/ha | 519 osôb/ha |
| Náklady – odhad, bez DPH | 16,7 mil. € – 21,6 mil. € | 16,4 mil. € – 21,3 mil. € | 15,0 mil. € – 19,5 mil. € |
| Náklady na byt – odhad | 137 635 € – 178 925 € | 118 547 € – 154 111 € | 112 101 € – 145 732 € |
| Prvé trvalé byty (mesiac od rozhodnutia) | 24. | 25. | 12. |
| Dočasné bývanie počas výstavby | mimo areálu | mimo areálu | v areáli (moduly) |

Náklady sú **odhad**: jednotkové ceny 600 a 1 200 €/m² sú údaje vlastníka bez rozpočtu a ponúk *[PDF s. 8, 12, 18]*; bez kúpnej ceny areálu a bez dočasných modulov. Výkresy: `studia/vykresy/`.

## 5. Regulatívy mesta a výnimky

| Regulatív (potvrdenie MsÚ z 9. 1. 2026) | Variant A | Variant B | Variant C |
|---|---|---|---|
| podlažnosť (max. 8 NP) | 8 NP – plní | 5 NP – plní | 6 NP – plní |
| zastavanosť (max. 50 %) | 30,2 % – plní | 24,1 % – plní | 30,6 % – plní |
| zeleň (min. 20 %) | 29,1 % – plní | 39,0 % – plní | 31,7 % – plní |
| parkovanie (2 miesta na byt) | 115 z 323 miest – **neplní** | 42 z 276 miest – **neplní** | 37 z 268 miest – **neplní** |
| polyfunkčnosť (najmenej 2 funkcie) | bývanie + občianska vybavenosť + obchod – plní | bývanie + občianska vybavenosť – plní | bývanie + občianska vybavenosť – plní |
| bez ustúpeného podlažia | hmoty bez ustúpených podlaží – plní | hmoty bez ustúpených podlaží – plní | hmoty bez ustúpených podlaží – plní |
| detské ihrisko v zámere | 589 m² – plní | 1 111 m² – plní | 1 316 m² – plní |
| stojisko na odpad v zámere | 3 stojiská (odhad) – plní | 4 stojiská (odhad) – plní | 4 stojiská (odhad) – plní |

### Parkovanie – čo treba dohodnúť s mestom

Regulatív 2 státia na byt je záväzná časť územného plánu. Pre variant C znamená 268 stojísk; pri 25 m² na stojisko vrátane príjazdu *[odhad]* by zabrali 6 700 m², t. j. 62,1 % areálu – na teréne sa to nedá splniť bez straty bytov alebo ihrísk. Návrh má 37 miest (0,28 na byt); ani vyhláškové minimum 1 stojisko na byt (134) nie je splnené, chýba 97 miest. Štúdia vychádza z predpokladu nízkej motorizácie domácností *[odhad – bez údajov o počte áut]*. Postup, ktorým možno záväzný regulatív pre sociálne nájomné bývanie znížiť (zmena a doplnok územného plánu alebo iný postup), musí určiť mesto; bez toho je navrhnutá kapacita neuskutočniteľná. Stojiská pre občiansku vybavenosť podľa STN 73 6110 určí projekt a v bilancii nie sú.

## 6. Posúdenie podľa zásad desegregácie a inklúzie

Posúdenie podľa Stratégie rovnosti, inklúzie a participácie Rómov do roku 2030 a metodického výkladu zásad desegregácie, degetoizácie a destigmatizácie (verzia 2.0 zo 17. 7. 2024) *[web – Úrad vlády SR, Úrad splnomocnenca vlády SR pre rómske komunity]*. Číselný limit koncentrácie v týchto dokumentoch nie je.

- **V prospech zámeru:** areál je v zastavanom území okresného mesta, nie na jeho okraji; školy, zdravotná starostlivosť a úrady sú do 15 minút pešo; bývanie má vodu, kanalizáciu a kúrenie, ktoré osada nemá *[web – SMARK 2025]*; fyzická izolácia sa oproti dnešnému stavu zmenšuje.
- **Proti zámeru v plnom rozsahu:** všetkých približne 550 ľudí na jednom areáli (519 osôb/ha *[výpočet]*) môže vytvoriť novú sociálne homogénnu lokalitu. Stratégia odporúča sťahovanie do integrovaného prostredia; výklad zásad žiada, aby nevzniklo nové geto a aby služby neboli určené len jednej komunite.
- **Opatrenia zapracované v návrhu:** vybavenosť otvorená okoliu (materská škola, ihriská, ambulancia, komunitné centrum), areál bez oplotenia, žiaci rozdelení do viacerých škôl, byty rôznych veľkostí v každom dome.
- **Opatrenia na rozhodnutie štátu a mesta:** a) zmiešané obsadenie – časť bytov pre iných žiadateľov o nájomný byt z mesta; b) čiastočné riešenie – etapy 1 a 2 dávajú 107 bytov pre 447 osôb a zvyšok domácností v iných lokalitách; c) asistenti bývania, terénna sociálna práca a správa domov od prvého dňa *[výpočet]*.

## 7. Odporúčanie

**Odporúčame variant C.** Dôvody:

- je jediný, v ktorom ľudia bývajú v areáli od začiatku a nesťahujú sa dvakrát; prvé trvalé byty sú v 12. mesiaci (variant A v 24., variant B v 25.);
- nepotrebuje nadstavbu – odpadá statické riziko a položka 685 025 € *[PDF s. 12]*;
- haly slúžia od prvého dňa (jedáleň, hygiena, výdaj pomoci, učebne) a potom natrvalo ako materská škola a komunitné centrum – rieši sa tým chýbajúca kapacita materských škôl;
- má najnižší odhad nákladov (15,0 mil. € – 19,5 mil. €) a kapacitu 560 osôb s rezervnou sekciou N2;
- najviac 6 NP – nižšia zástavba než variant A.

**Slabé miesta variantu C:** málo 4-izbových bytov (16), parkovanie hlboko pod regulatívom, neznámy stav hál, byty v severnom trakte domov A, B a N1 s oknami len na sever (preslnenie), súbeh stavby a bývania v moduloch na jednom pozemku.

## 8. Etapy odporúčaného variantu

Mesiace sa počítajú od rozhodnutia o kúpe a odovzdania areálu. Trvania sú **odhad**. Prvé byty v 12. a všetky v 24. mesiaci sú cieľ vlastníka z 8. 12. 2026 *[odhad]*. Predpokladá 6 mesiacov na projekt a povolenie, rekonštrukciu domov A a B za 6 mesiacov a stavbu nových domov spolu za 18 mesiacov *[odhad]*; podklad vlastníka uvádza stavbu domov 18 mesiacov a sanáciu hál do 10 mesiacov *[PDF s. 13]*. Dom N1 možno začať až po uvoľnení plochy modulov v 18. mesiaci, na jeho stavbu ostáva 6 mesiacov – toto rozdelenie je odhad štúdie a overí sa v pláne organizácie výstavby *[odhad]*.

| Etapa | Mesiace | Bytov v etape | Bytov spolu | Osôb v trvalých bytoch | Osôb v moduloch | Modulov treba |
|---|---|---|---|---|---|---|
| Etapa 0 – dočasné bývanie | 0 – 3 | 0 | 0 | 0 | 550 | 120 |
| Etapa 1 – rekonštrukcia domov A a B, materská škola | 0 – 12 | 26 | 26 | 108 | 442 | 97 |
| Etapa 2 – nové domy N3, N4, N5 | 6 – 18 | 81 | 107 | 447 | 103 | 23 |
| Etapa 3 – nový dom N1, dokončenie areálu | 18 – 24 | 27 | 134 | 550 | 0 | 0 |

- **Etapa 0:** 120 modulov 6,06 × 2,44 m v 2 úrovniach zaberie 887 m² zo zóny 1 365 m² na dvore za domom B (65,0 %); na osobu 3,2 m² *[odhad – typ a počet modulov určí štát]*. Veľká hala: hygiena, jedáleň, výdaj pomoci, učebne, sociálna práca.
- **Etapa 1:** rekonštrukcia domov A a B (26 bytov), materská škola v malej hale, ambulancia *[výpočet]*.
- **Etapa 2:** domy N3, N4 a N5 mimo zóny modulov (81 bytov); po nasťahovaní ostáva 23 modulov *[výpočet]*.
- **Etapa 3:** zvyšné moduly sa sústredia do severovýchodného rohu (666 m²), na uvoľnenej ploche vznikne dom N1 (27 bytov); potom ihriská a zeleň *[výpočet; plocha zóny – odhad]*. Rezervná sekcia N2 ostáva pre prípad väčšej potreby.
- **Podmienky:** požiarna bezpečnosť a odstupy modulov, oddelenie staveniska od obývanej časti, zimná prevádzka modulov a napojenie na siete sa overia v projekte.

## 9. Náklady – odhad

**Celý výpočet je odhad.** Jednotkové ceny 600 a 1 200 €/m² sú údaje vlastníka bez rozpočtu a bez ponúk dodávateľov *[PDF s. 8, 12, 18]* a slúžia len ako referencia. Sumy sú bez DPH.

| Položka (bez DPH) | Jednotková cena a zdroj | Variant A | Variant B | Variant C |
|---|---|---|---|---|
| Rekonštrukcia existujúcich podlaží domov A a B | 600 €/m² – PDF s. 8, 12 | 1 370 784 € | 1 370 784 € | 1 370 784 € |
| Nadstavba domov A a B | 1 200 €/m² – PDF s. 8, 12 | 3 521 280 € | – | – |
| Statika nadstavby na 8 NP | PDF s. 12 | 685 025 € | – | – |
| Novostavby bytových domov | 1 200 €/m² – odhad podľa ceny nadstavby | 6 237 696 € | 10 915 968 € | 9 356 544 € |
| Prestavba hál na vybavenosť | odhad z PDF s. 7 | – | – | 692 783 € |
| Sanácia hál pre obchod | PDF s. 7 | 1 000 010 € | – | – |
| Búranie vedľajších objektov | PDF s. 7, 12 | 25 000 € | 25 000 € | 25 000 € |
| Búranie hál | 150 €/m² – odhad bez podkladu | – | 292 800 € | 89 955 € |
| Areálové úpravy, siete a prípojky | PDF s. 12 | 472 580 € | 472 580 € | 472 580 € |
| Projekt, dozor, riadenie a rezerva | 25,1 % – odhad podľa pomeru v PDF s. 12 | 3 341 406 € | 3 282 360 € | 3 013 919 € |
| **Spolu – dolný odhad** |  | **16 653 781 €** | **16 359 492 €** | **15 021 565 €** |
| **Spolu – horný odhad (+30 %)** | odhad – ceny bez ponúk | **21 649 915 €** | **21 267 340 €** | **19 528 034 €** |
| Na byt (dolný – horný odhad) | výpočet | 137 635 € – 178 925 € | 118 547 € – 154 111 € | 112 101 € – 145 732 € |

**V odhade nie je:** kúpna cena areálu – **dohodou**; dočasné moduly a ich prevádzka (zabezpečuje štát); vnútorné vybavenie materskej školy, ambulancie a komunitného centra; prevádzka (správa domov, asistenti bývania, terénna sociálna práca); vyvolané investície v školách; DPH. Samotná stavba bytových domov vo variante C vychádza na 1 336 € na m² podlahovej plochy bytu bez DPH *[výpočet]*.
