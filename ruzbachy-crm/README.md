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

**2. Vlastný web s prihlásením a spoločnou databázou.** Dáta sú v databáze Supabase,
k aplikácii sa dostane len prihlásený člen projektu.

```bash
npm run build:web
```

Predtým treba vytvoriť projekt Supabase, spustiť v ňom `supabase/schema.sql`, nasadiť
funkciu `supabase/functions/crm-join` a doplniť adresu a verejný kľúč do `.env.web`.
Výsledok je v `dist-web/`; jeho obsah sa nahrá do koreňa webu, aplikácia beží na `/crm/`.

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
