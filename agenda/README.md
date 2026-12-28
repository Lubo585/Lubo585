# Agenda – súkromná aplikácia na úlohy a projekty

Responzívna PWA pre počítač aj telefón: **firmy → projekty → úlohy → podúlohy**, termíny, priority,
poznámky a prílohy. Percento dokončenia sa počíta samo z podúloh a zobrazuje sa pri úlohe aj projekte.
Dá sa nainštalovať z prehliadača a po prvom načítaní sa spustí aj bez pripojenia.

Aplikácia má dva režimy:

| Režim | Kedy | Kde sú údaje |
| --- | --- | --- |
| **Ukážkový** | bez nastavených premenných prostredia | iba v prehliadači (localStorage + IndexedDB), s ukážkovými dátami |
| **Cloudový** | po prepojení so Supabase | PostgreSQL + súkromné úložisko súborov, prihlásenie e-mailom a heslom, synchronizácia medzi zariadeniami |

## Čo aplikácia vie

- **Prehľad** – osobné privítanie menom, vaše ciele na najbližší rok, úlohy po termíne, na dnes a na najbližších
  7 dní, aktívne projekty s percentami, súhrn po firmách.
- **Ciele (plán roka)** – osobné ciele na konkrétny rok: kroky s termínmi rozdelené do štvrťrokov, percento
  splnenia, odpočet dní do cieľového dátumu a **fotky ako vizualizácia cieľa** (titulná fotka, galéria,
  prezeranie na celú obrazovku). Fotky sa pred nahratím zmenšia, takže sa načítajú rýchlo aj na mobilných dátach.
- **Úlohy** – zoznam zoskupený podľa naliehavosti, odškrtnutie jedným ťuknutím, filtre podľa firmy, stavu,
  termínu a priority. Filtre sú v adrese, takže fungujú záložky aj tlačidlo späť.
- **Vyhľadávanie** – odkiaľkoľvek, bez ohľadu na diakritiku; hľadá v názve, poznámkach, podúlohách,
  názve projektu aj firmy.
- **Detail úlohy** – stav, priorita, termín, projekt, podúlohy, poznámky, prílohy (do 25 MB na súbor).
- **Projekty a firmy** – vytváranie, úpravy, mazanie; percento projektu a firmy.
- **Poďakovanie** – ľudia, ktorým chcete poďakovať: komu, za čo a kedy sa to stalo. Text poďakovania si
  napíšete alebo necháte navrhnúť, pošlete ho cez ponuku telefónu (WhatsApp, SMS, e-mail) alebo skopírujete
  a jedným ťuknutím označíte ako poslané (uloží sa dátum odoslania).
- **Banditi** – ľudia a firmy, ktorí vám dlhujú: suma, za čo, splatnosť, **úrok z omeškania** (ročná sadzba,
  dopočítava sa každý deň) a **vedľajšie náklady** (poplatky, právne služby…). Hore je súčet všetkého, čo vám dlhujú.
- **Úvery** – zostatky úverov a **splátkové kalendáre**: pri založení zadáte počet splátok, prvý termín a sumu
  (alebo sa mesačná splátka vypočíta z výšky úveru a úroku) a kalendár sa vytvorí sám. Zaplatené splátky
  odškrtávate, zostatok a najbližšia splátka sa prepočítajú. Funguje pre úvery, ktoré splácate, aj pre
  pôžičky, ktoré splácajú vám. Úvery sa dajú deliť do **skupín** (napr. firemné, súkromné) so súčtom za skupinu;
  úver bez kalendára (kontokorent, jednorazový doplatok) sa počíta celou výškou úveru.
- **Majetok** – budovy, autá, stroje a náradie po skupinách (súkromný, firemný – budovy, firemný – autá alebo
  vlastná skupina), s vlastníkom, počtom kusov, hodnotou a súčtom za skupinu aj spolu.
- **Koláž na pozadí** – vlastné fotky za celou aplikáciou v mozaike, v ktorej sa pomaly striedajú; obsah je nad
  nimi na plochách z „matného skla“. V Nastaveniach sa dá vypnúť, zvoliť výraznosť a pridávať či odoberať fotky.
- **Nastavenia** – oslovenie, koláž na pozadí, odhlásenie, zmena hesla, inštalácia, export zálohy (JSON), ukážkové dáta, vymazanie údajov.
- Svetlý aj tmavý režim podľa systému. Vzhľad v štýle Apple: veľké nadpisy, zoskupené zoznamy, prepínače
  s posuvným palcom, na telefóne okná vychádzajúce zdola ako hárky a na zariadeniach Apple systémové písmo.
  Plynulé animácie (postupné vynorenie, dopočítavanie súm, kruhové ukazovatele, prechod fotky z karty do detailu,
  prelínanie fotiek v koláži) sa vypnú, ak máte v systéme zapnuté obmedzenie pohybu.

### Ako sa počíta percento

- **Úloha**: podiel hotových podúloh. Dokončená úloha má vždy 100 %, úloha bez podúloh 0 %, kým ju neodškrtnete.
- Odškrtnutie poslednej podúlohy úlohu samo dokončí; prvá hotová podúloha ju prepne na „Rozpracovaná“;
  nová alebo znovu otvorená podúloha dokončenú úlohu vráti medzi rozpracované.
- **Projekt**: priemer percent všetkých jeho úloh (každá úloha má rovnakú váhu).
- **Firma**: priemer percent jej projektov okrem pozastavených.
- **Cieľ**: podiel hotových krokov. Odškrtnutie posledného kroku cieľ samo označí ako splnený.
- **Úver**: podiel zaplatených splátok zo súčtu celého kalendára; zostatok je súčet nezaplatených splátok.
  Navrhovaná mesačná splátka je anuitná: `istina × r / (1 − (1 + r)^−n)`, kde `r` je ročný úrok / 12.

### Ako sa počíta dlh

`spolu = istina + úrok z omeškania + vedľajšie náklady`, kde úrok z omeškania je **jednoduchý** (bez úročenia
úrokov): `istina × ročná sadzba × dni omeškania / 365`. Omeškanie sa počíta odo dňa nasledujúceho po splatnosti
do dňa úhrady, inak do dneška. Sadzbu (zákonnú alebo zmluvnú) zadávate sami a výpočet je orientačný – nezohľadňuje
čiastočné úhrady ani zmenu sadzby v čase.

Logika je v [`src/lib/progress.ts`](src/lib/progress.ts), [`src/lib/goals.ts`](src/lib/goals.ts),
[`src/lib/debts.ts`](src/lib/debts.ts) a [`src/lib/loans.ts`](src/lib/loans.ts) a je pokrytá testami.

## Stack

| Vrstva | Voľba | Prečo |
| --- | --- | --- |
| Frontend | Vite + React + TypeScript + Tailwind CSS | rovnaký základ ako ostatné projekty v tomto repozitári |
| PWA | `vite-plugin-pwa` (Workbox) | manifest, ikony, service worker s automatickou aktualizáciou |
| Prihlásenie | Supabase Auth (e-mail + heslo) | hotové, bezpečné, bez vlastného servera |
| Databáza | Supabase PostgreSQL + Row Level Security | pravidlá prístupu sú priamo v databáze, nie v kóde aplikácie |
| Prílohy | Supabase Storage, súkromný bucket | súbory dostupné iba prihlásenému vlastníkovi |
| Synchronizácia | Supabase Realtime | zmena na počítači sa do pár sekúnd ukáže na telefóne |
| Hosting | Vercel (alebo Cloudflare Pages, Netlify) | statický build, HTTPS, zadarmo |

Aplikácia nemá vlastný server – prehliadač komunikuje priamo so Supabase.

## Databázový model

```
auth.users (Supabase)
    │ user_id (na každom riadku)
    ▼
companies ──< projects ──< tasks ──< subtasks
 firmy         projekty     úlohy  └─< attachments ──▶ storage: attachments/<user_id>/<task_id>/<id>.<prípona>

goals ──< goal_steps
 ciele  └─< goal_images ──▶ storage: attachments/<user_id>/<goal_id>/<id>.jpg

thanks                      poďakovania
debts ──< debt_costs        dlžníci a vedľajšie náklady
loans ──< loan_payments     úvery a splátky kalendára
backdrop_images ──▶ storage: attachments/<user_id>/pozadie/<id>.jpg
```

| Tabuľka | Dôležité stĺpce |
| --- | --- |
| `companies` | `name`, `color`, `note` |
| `projects` | `company_id`, `name`, `description`, `status` (`active` / `paused` / `done`), `due_date` |
| `tasks` | `project_id`, `title`, `notes`, `status` (`todo` / `in_progress` / `done`), `priority` (`low` / `medium` / `high`), `due_date`, `completed_at` |
| `subtasks` | `task_id`, `title`, `is_done`, `position` |
| `attachments` | `task_id`, `file_name`, `storage_path`, `mime_type`, `size_bytes` |
| `goals` | `title`, `why`, `category`, `year`, `target_date`, `status` (`active` / `done`), `cover_image_id`, `position` |
| `goal_steps` | `goal_id`, `title`, `is_done`, `due_date`, `position` |
| `goal_images` | `goal_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `width`, `height` |
| `thanks` | `person`, `reason`, `happened_on`, `message`, `sent_on` (deň odoslania; prázdne = čaká) |
| `debts` | `debtor`, `kind` (`person` / `company`), `reason`, `amount`, `due_date`, `interest_rate` (% ročne), `note`, `paid_on` |
| `debt_costs` | `debt_id`, `title`, `amount`, `incurred_on` |
| `loans` | `name`, `counterparty`, `direction` (`owe` = splácam ja / `owed` = splácajú mne), `category` (skupina), `principal`, `interest_rate`, `note` |
| `assets` | `name`, `category` (skupina), `owner` (komu patrí), `quantity`, `value` (hodnota riadku spolu, 0 = nezadaná), `note` |
| `loan_payments` | `loan_id`, `due_date`, `amount`, `paid_on` (deň zaplatenia; prázdne = čaká) |
| `backdrop_images` | `storage_path`, `file_name`, `mime_type`, `size_bytes`, `width`, `height`, `position` |

Všetky tabuľky majú `id` (UUID), `user_id` (dopĺňa databáza z prihláseného účtu), `created_at` a okrem príloh a fotiek aj `updated_at`.
Mazanie je kaskádové: zmazaním firmy zmiznú jej projekty, úlohy, podúlohy aj záznamy príloh; zmazaním cieľa jeho kroky a fotky.
Oslovenie (meno v pozdrave) a nastavenie koláže (zapnutá, výraznosť) sú uložené pri účte v Supabase Auth, nie v tabuľke.
Percentá sa neukladajú – počítajú sa z podúloh pri zobrazení, takže sa nemôžu rozísť so skutočnosťou.

Schéma je v [`supabase/migrations/`](supabase/migrations):

- `…01_schema.sql` – tabuľky, indexy, pravidlá prístupu, bucket na prílohy, realtime,
- `…02_single_user_lock.sql` – zámok na jediný účet,
- `20261226000001_goals.sql` – ciele, kroky a fotky cieľov,
- `20261228000001_backdrop_thanks_debts.sql` – koláž na pozadí, poďakovania, dlžníci a ich náklady,
- `20261228000002_loans.sql` – úvery a splátkové kalendáre,
- `20261228000003_loan_category.sql` – skupina úveru,
- `20261228000004_assets.sql` – majetok.

## Bezpečnosť: prístup iba pre váš účet

1. **Prihlásenie** – bez platnej relácie aplikácia zobrazí iba prihlasovaciu obrazovku.
2. **Row Level Security** – každá tabuľka povoľuje čítanie aj zápis iba riadkov, kde `user_id` je prihlásený
   používateľ. Neprihlásený klient nemá na tabuľky žiadne práva.
3. **Súkromné prílohy** – bucket nie je verejný a pravidlá púšťajú každého iba do priečinka s jeho `user_id`.
4. **Vypnuté registrácie** – v Supabase vypnete vytváranie nových účtov (krok 4 nižšie).
5. **Zámok na jediný účet** – trigger v databáze odmietne každý ďalší účet, aj keby niekto registrácie omylom zapol.

Čo je dobré vedieť:

- Kľúč v `VITE_SUPABASE_ANON_KEY` je **verejný** (je súčasťou stránky). To je v poriadku – nič nesprístupňuje,
  ochranu robia body 1 – 5. **Nikdy** do aplikácie ani do repozitára nedávajte `service_role` / `secret` kľúč.
- Tento repozitár je verejný, takže zdrojový kód aplikácie vidí každý. Vaše údaje v ňom nie sú – tie sú iba v Supabase.
- V cloudovom režime si aplikácia drží kópiu údajov v prehliadači (rýchly štart, čítanie offline). Pri odhlásení ju zmaže.
  Na cudzom alebo spoločnom zariadení sa preto vždy odhláste.
- Použite dlhé, jedinečné heslo. Aplikácia ho umožní zmeniť v Nastaveniach.

## Spustenie na počítači

Treba Node.js 22 alebo novší.

```bash
cd agenda
```

```bash
npm install
```

```bash
npm run dev
```

Otvorte http://localhost:5173 – aplikácia beží v ukážkovom režime s vymyslenými firmami a úlohami.

Ďalšie príkazy: `npm run build` (produkčný build do `dist/`), `npm run preview` (náhľad buildu vrátane
service workera), `npm test` (testy), `npm run lint`.

## Prepojenie so Supabase

Názvy položiek v Supabase sa občas mierne menia; hľadajte ich v uvedených sekciách.

1. **Vytvorte projekt** na https://supabase.com (bezplatný plán stačí). Región zvoľte v EÚ, napr. Frankfurt.
2. **Spustite migrácie.** V Supabase otvorte *SQL Editor*, vložte celý obsah súboru
   `supabase/migrations/20261225000001_schema.sql` a spustite ho. Potom rovnako
   `20261225000002_single_user_lock.sql`, `20261226000001_goals.sql`, `20261228000001_backdrop_thanks_debts.sql`,
   `20261228000002_loans.sql`, `20261228000003_loan_category.sql` a `20261228000004_assets.sql`. (Alternatíva cez príkazový riadok: `npx supabase link` a `npx supabase db push`.)
3. **Vytvorte si účet.** *Authentication → Users → Add user*: zadajte svoj e-mail a heslo a zaškrtnite automatické
   potvrdenie e-mailu. Urobte to hneď – zámok pustí iba prvý účet.
4. **Vypnite registrácie.** *Authentication → Sign In / Providers*: vypnite „Allow new users to sign up“.
5. **Skopírujte údaje pre aplikáciu.** V nastaveniach projektu nájdete *Project URL* a verejný kľúč
   („publishable“, prípadne starší „anon“). Vytvorte súbor `agenda/.env.local`:

   ```
   VITE_SUPABASE_URL=https://vas-projekt.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_…
   ```

6. Spustite `npm run dev`, prihláste sa a v *Nastaveniach* si prípadne načítajte ukážkové dáta.

Súbor `.env.local` sa do repozitára neukladá (je v `.gitignore`).

V tomto repozitári je navyše súbor [`.env.production`](.env.production) s adresou a verejným kľúčom projektu
„agenda“. Použije sa iba pri produkčnom builde (`npm run build`, Vercel); `npm run dev` bez `.env.local` ostáva
v ukážkovom režime. Ak aplikáciu pripájate na iný Supabase projekt, prepíšte hodnoty v ňom.

## Nasadenie (Vercel)

**Aktuálny stav:** aplikácia beží na https://snappy-saffron-ptqccxu-lubo11.vercel.app. Projekt vo Verceli je
prepojený s týmto repozitárom (Root Directory `agenda`) a do produkcie nasadzuje vetvu
`claude/nifty-hypatia-ojxj3b` – každý push do nej sa nasadí sám. Ak sa Agenda neskôr zlúči do `main`, zmeňte
produkčnú vetvu vo Verceli v *Settings → Environments → Production*.

Postup pre nové nasadenie od nuly:

1. Na https://vercel.com zvoľte *Add New → Project* a importujte tento repozitár.
2. **Root Directory** nastavte na `agenda`. Framework (Vite), príkaz `npm run build` a výstup `dist` sa rozpoznajú sami.
3. Premenné prostredia netreba nastavovať – build si ich vezme z `.env.production`. (Hodnoty zadané vo Verceli
   v *Environment Variables* majú prednosť, ak by ste chceli iný projekt.)
4. *Deploy*. Dostanete adresu `https://….vercel.app`; vlastnú doménu alebo subdoménu pridáte v *Settings → Domains*.
5. V Supabase v *Authentication → URL Configuration* nastavte *Site URL* na adresu aplikácie.

Po každom pushnutí do nasadenej vetvy Vercel aplikáciu sám znova zostaví. Otvorené aplikácie si novú verziu
stiahnu pri ďalšom spustení.

Aplikácia je čisto statická a používa adresy s `#`, takže funguje na ľubovoľnom statickom hostingu bez ďalších
pravidiel – na Cloudflare Pages alebo Netlify stačí nastaviť priečinok `agenda`, príkaz `npm run build`, výstup
`dist`. Súbor [`vercel.json`](vercel.json) pridáva iba bezpečnostné hlavičky.

### Inštalácia do zariadení

- **Počítač (Chrome, Edge):** ikona inštalácie na konci riadka s adresou, alebo tlačidlo v *Nastaveniach*.
- **Android (Chrome):** ponuka prehliadača → *Pridať na plochu* / *Inštalovať aplikáciu*.
- **iPhone, iPad (Safari):** *Zdieľať* → *Pridať na plochu*.

Inštalácia vyžaduje HTTPS, teda nasadenú verziu (alebo `localhost` pri vývoji).

## Čo je overené

- `npm test` – 63 testov: výpočet percent (úlohy, projekty, ciele), úroky z omeškania a súčty dlhov, anuitná splátka,
  splátkový kalendár a zostatok úveru, čítanie súm, filtre, vyhľadávanie, dátumy a skloňovanie.
- Poďakovanie, Banditi, Úvery a koláž na pozadí prešli v prehliadači v ukážkovom režime (počítač aj telefón, svetlý
  aj tmavý režim): pridanie záznamu, odškrtnutie, výpočty, nahratie 46 fotiek do koláže. Proti ostrému projektu sú
  overené iba tabuľky a pravidlá prístupu (neprihlásený klient ich neprečíta), nie samotné obrazovky.
- Ciele proti ostrému projektu na supabase.com: prihlásenie, načítanie cieľov, nahratie fotky, jej zobrazenie na
  druhom zariadení, zmazanie (zmizla aj z druhého zariadenia a z úložiska); neprihlásený klient nové tabuľky neprečíta.
- Proti lokálnemu Supabase (`npx supabase start`, vyžaduje Docker) prešlo v prehliadači: prihlásenie a zlé heslo,
  uloženie údajov, synchronizácia medzi dvoma zariadeniami v reálnom čase, podúlohy a percentá, nahratie a stiahnutie
  prílohy s diakritikou v názve, mazanie vrátane súborov, odhlásenie.
- Pravidlá prístupu: neprihlásený klient nič neprečíta ani nezapíše; druhý účet nevidí, nezmení ani nezmaže cudzie
  riadky a nestiahne cudziu prílohu; druhá registrácia je odmietnutá.
- PWA: manifest, ikony, service worker a spustenie bez pripojenia.

Ostatné body vyššie boli overené proti lokálnemu Supabase; na ostrom projekte prešlo prihlásenie, zápis a čítanie
vlastných údajov, odmietnutie neprihláseného klienta a odmietnutie druhej registrácie.

## Obmedzenia prototypu

- **Zápis bez pripojenia** – offline sa aplikácia otvorí a údaje sa dajú čítať, ale zmeny sa v cloudovom režime
  uložia iba online (pri výpadku zobrazí hlásenie a vráti sa k stavu zo servera). Front zmien na neskoršie odoslanie zatiaľ chýba.
- **Obnova zabudnutého hesla e-mailom** nie je v aplikácii; heslo sa dá zmeniť po prihlásení alebo v Supabase.
- **Pripomienky a notifikácie**, opakované úlohy a zdieľanie s ďalšími ľuďmi nie sú súčasťou prototypu.
- **Prílohy** sa pripájajú k úlohám, nie k projektom či firmám. Export zálohy neobsahuje súbory príloh ani fotky cieľov.
- **Dlžníci** – úrok z omeškania je jednoduchý s jednou sadzbou; čiastočné úhrady sa neevidujú.
- **Úvery** – kalendár je zoznam splátok so sumou a termínom; splátka sa nerozdeľuje na istinu a úrok a zostatok
  je súčet nezaplatených splátok (nie zostatok istiny podľa banky); úver bez kalendára má zostatok rovný výške úveru.
- **Fotky koláže** sa ukladajú zmenšené (dlhšia strana najviac 1100 px), aby sa pozadie načítalo rýchlo.
- **Fotky cieľov** sa ukladajú zmenšené (dlhšia strana najviac 2000 px, JPEG); originál v plnom rozlíšení sa neuchováva.
  Formát HEIC z iPhonu sa načíta iba v prehliadačoch, ktoré ho vedia zobraziť (Safari áno).
- **Bezplatný plán Supabase** projekt po dlhšej nečinnosti (rádovo týždeň) pozastaví; obnoví sa jedným kliknutím v Supabase.
  Limity plánu (veľkosť databázy a úložiska) si overte v aktuálnom cenníku.

## Štruktúra

```
agenda/
├─ src/
│  ├─ lib/         výpočet percent, ciele, dátumy, filtre, zmenšenie fotiek, ukážkové dáta (+ testy)
│  ├─ data/        úložisko údajov: Supabase a ukážkový režim za spoločným rozhraním
│  ├─ state/       stav aplikácie, optimistické zmeny, synchronizácia
│  ├─ components/  rozloženie, riadok úlohy, detail úlohy, formuláre, karta cieľa, animácie
│  └─ pages/       Prehľad, Úlohy, Ciele, Projekty, Firmy, Poďakovanie, Banditi, Úvery, Nastavenia, Prihlásenie
├─ supabase/       migrácie a konfigurácia lokálneho Supabase
├─ public/         ikony
└─ scripts/        generovanie ikon z favicon.svg
```
