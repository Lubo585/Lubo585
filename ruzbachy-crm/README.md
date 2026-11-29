# Aparthotel Ružbachy – CRM projektu

Interná webová aplikácia na riadenie projektu aparthotela: prevádzka a financovanie,
rozpočet dokončenia, apartmány, investori a klienti, harmonogram, tendre, povolenia,
riziká a úlohy. Beží celá v prehliadači. Vychádza z aplikácie Jadran Hills CRM
(vetva `claude/wonderful-mendel-ebwmr1`, priečinok `jadran-hills-crm`) a zdieľa s ňou
vzhľad, výpočtový model výstavby aj spôsob ukladania.

> **Dôverné dáta projektu nie sú v repozitári.** Repozitár je verejný, preto obsahuje
> len kód aplikácie a vymyslený ukážkový aparthotel. Skutočné údaje (vlastník, hodnota
> nehnuteľnosti, rozpočet, kontakty) sú v priečinku `private/`, ktorý je v `.gitignore`.

## Moduly

| Modul | Čo robí |
|---|---|
| Prehľad | Rozpočet dokončenia, hodnota nehnuteľnosti, tržby a prevádzkový zisk, hodnota po dokončení, únosná pôžička, peňažné toky, míľniky, úlohy a riziká |
| Karta projektu | Základné údaje, pozemky, budova, technické parametre so zdrojom |
| Galéria | Vizualizácie, pôdorysy, rezy a fotografie |
| Prevádzka a financovanie | Scenáre obsadenosti a ceny za noc, EBITDA, únosná pôžička podľa úroku a krytia úrokov, hodnota po dokončení podľa výnosovej miery, požadovaná pôžička |
| Ekonomika výstavby | Rozpočet nákladov (plán / zazmluvnené / uhradené), mesačný cash-flow, financovanie, scenáre a citlivosť; variant predaja apartmánov investorom |
| Rozpočet stavby | Stavebná cena na m² rozdelená na oddiely, vybavenie spoločných priestorov a vonkajšie úpravy |
| Apartmány a cenník | 101 apartmánov s plochami, cenník a stav predaja pre variant predaja investorom |
| Investori a klienti | Kontakty podľa fázy rokovania, história komunikácie |
| Harmonogram | Fázy od podpisu financovania po nábeh prevádzky |
| Dodávatelia a tendre | Tendrové balíky z oddielov rozpočtu, porovnanie ponúk |
| Povolenia a dokumenty | Kontrolný zoznam krokov pre Slovensko, register dokumentov s odkazmi |
| Riziká, Úlohy | Register rizík s maticou, zoznam úloh s termínmi |
| Nastavenia a dáta | Export / import JSON, obnova, uvítanie a asistent |

Prevádzkový model je v `src/lib/hotel.ts`, model výstavby v `src/lib/calc.ts`. Šablóna
projektu (apartmány po podlažiach, rozpočet, harmonogram, povolenia, riziká, úlohy) je
v `src/data/templates.ts` a `src/data/boqTemplate.ts`.

### Čo je v šablóne odhad

- Rozdelenie stavebnej ceny na m² medzi oddiely sú orientačné podiely; položky sú označené
  ako odhad (O) a majú sa nahradiť položkovým rozpočtom.
- Plochy apartmánov vznikajú delením ubytovacej plochy podlažia, nie z návrhu dispozícií.
- Kontrolný zoznam povolení je pracovný; rozsah a názvy konaní treba overiť na úradoch.

## Spustenie

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run lint
```

## Zostavenie a nahranie na web

Sú tri spôsoby, líšia sa tým, kde sú dáta.

**1. Statické súbory, dáta v prehliadači.** Najjednoduchšie nahranie na ľubovoľný hosting.

```bash
npm run build
```

Obsah priečinka `dist/` nahrajte na web (napríklad do `/crm/`). Každý používateľ má dáta
vo vlastnom prehliadači a prenáša ich exportom a importom JSON. Pozor: ak pri zostavení
existuje `private/*.params.json`, údaje projektu sa pribalia do stránky a uvidí ich každý,
kto pozná adresu. Na verejný web zostavujte bez priečinka `private/`.

**2. Verejný web s CRM po prihlásení.** Prezentačná stránka pre kupujúcich a pod
adresou `/crm/` aplikácia s prihlásením; dáta sú v databáze Supabase.

```bash
npm run build:web
```

Výsledok je v `dist-web/`; jeho obsah sa nahrá do koreňa webu. Podrobnosti sú v časti
Verejný web nižšie.

**3. Stránka na claude.ai.** Dáta sú v databáze stránky, prístup riadi zdieľanie stránky.

```bash
npm run build:artifact
```

Výsledok `dist-artifact/page.html` neobsahuje žiadne súkromné dáta; projekt sa do
databázy stránky nahrá importom JSON.

`npm run build:single` zabalí aplikáciu do jedného súboru `dist-single/index.html`.

## Dáta projektu

- **Bez súkromných dát** aplikácia po otvorení ponúkne import JSON alebo ukážkový projekt.
- **So súkromnými dátami:** ak pri zostavení existuje `private/*.params.json` (parametre
  podľa typu `ProjectParams` v `src/data/templates.ts`), aplikácia sa nimi po prvom
  otvorení naplní.
- Súbor na import vznikne zo súkromných parametrov testom `private/export.test.ts`
  (`npx vitest run private`), výstup je `private/*.seed.json`.
- Zálohu a prenos medzi zariadeniami rieši export / import v časti Nastavenia a dáta.

## Verejný web

`npm run build:web` zostaví do `dist-web` web pre bežný webhosting (stačí statický obsah):

- **`/` – prezentačná stránka** (`web/index.html`, štýly a skript v `web/site/`):
  úvod s vizualizáciou, interaktívny 3D model, prehliadač apartmánov po podlažiach
  s pôdorysom, plochou a cenou každej jednotky, lokalita a dopytový formulár.
  Písmo aj obrázky sú na vlastnej doméne; stránka nepoužíva súbory cookie.
- **`/crm/` – CRM s prihlásením** (`src/web/`). Vpravo hore na stránke je odkaz
  Prihlásenie. Účty nevznikajú registráciou, ale jednorazovým prístupovým kódom.

### Apartmány a ceny na webe

Zoznam jednotiek je v `web/public/data/apartmany.json`: číslo, typ, plocha, cena,
poloha na pôdoryse podlažia a kresba pôdorysu. Cena je plocha interiéru × cena za m²
vrátane DPH, zaokrúhlená na stovky. CRM počíta cenník tým istým pravidlom
(Apartmány a cenník); keď sa cena v CRM zmení, treba upraviť aj tento súbor a web
znova nasadiť. Pôdorysy podlaží sú v `web/public/plans/`.

Jednotky, pri ktorých ešte nie je vyriešený vstup z chodby alebo majú atypický tvar,
majú na webe poznámku, že sa dispozícia upravuje.

### Databáza a prístup do CRM

1. Vytvorte projekt Supabase pre tento aparthotel a spustite v ňom
   `supabase/schema.sql`.
2. Nasaďte funkciu Edge `supabase/functions/crm-join`; overuje prístupové kódy a ako
   jediná pracuje so servisným kľúčom.
3. Adresu projektu a verejný kľúč doplňte do `.env.web`
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_WS`, `VITE_SUPABASE_KEY`).
4. Prvý vlastník sa prihlási kódom vlastníka, ďalších ľudí pozýva v časti Nastavenia
   a dáta. Dáta projektu nahrá importom súboru JSON.

Kým Supabase nie je nastavený, web sa zostaví, ale prihlásenie ani dopytový formulár
nefungujú; `scripts/check-web.mjs --strict` (používa ho nasadenie) vtedy zostavenie zastaví.

Dopyty z formulára sa ukladajú do tabuľky `inquiries` a v CRM sú v časti Dopyty z webu.

### Kontakt a ochrana údajov

V `.env.web` doplňte `VITE_CONTACT_EMAIL` (zobrazí sa pri formulári) a `VITE_OPERATOR`
(názov, sídlo a IČO prevádzkovateľa webu v časti Ochrana osobných údajov). Formulár
zbiera osobné údaje, prevádzkovateľ preto musí byť pred spustením webu uvedený.

### Nasadenie

Workflow `.github/workflows/deploy-ruzbachy.yml` web zostaví a nahrá cez FTP. Spustí sa
ručne alebo pri zmene v tomto priečinku na vetve `main`; bez údajov hostingu sa preskočí.
Potrebné GitHub Secrets: `VR_FTP_SERVER`, `VR_FTP_USERNAME`, `VR_FTP_PASSWORD`,
voliteľne `VR_FTP_DIR` (webový priečinok domény). Na hostingu treba certifikát SSL –
bez zabezpečeného pripojenia sa CRM neotvorí.
