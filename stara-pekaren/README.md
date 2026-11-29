# Stará pekáreň – web a CRM

Verejná prezentácia projektu Stará pekáreň (Levočská 11, Stará Ľubovňa) a CRM pre tím po prihlásení.

- `index.html` – verejná stránka: projekt, bývanie, priestory na prenájom, lokalita, kontaktný formulár, prihlásenie.
- `crm.html` – CRM po prihlásení: prehľad, byty, záujemcovia, nájomcovia, investori a úver, dodávatelia, úlohy.
- `supabase/schema.sql` – schéma databázy, pravidlá prístupu a funkcia na dopyt z webu. Neobsahuje údaje.

## Technológie

Vite, čistý JavaScript (bez frameworku), Supabase (prihlasovanie a databáza Postgres).

## Spustenie

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

Bez vyplneného `src/config.js` beží vývojový server s ukážkovými údajmi v pamäti. Produkčný build bez
konfigurácie zobrazí verejnú stránku, ale prihlásenie, CRM a formulár sú vypnuté.

## Pripojenie databázy

1. V Supabase vytvorte projekt (región eu-central-1) a v SQL editore spustite `supabase/schema.sql`.
2. Do `src/config.js` doplňte URL projektu a publishable key (Project Settings → API). Oba údaje sú verejné;
   údaje chránia pravidlá RLS.
3. V Authentication → Sign In / Providers vypnite „Allow new users to sign up“ – účty vytvára len správca.
4. V Authentication → URL Configuration nastavte Site URL na adresu webu a medzi Redirect URLs pridajte
   `https://vasa-domena/crm.html` (odkaz na obnovu hesla).
5. Účet vytvorte v Authentication → Users → Add user (e-mail, heslo, Auto Confirm User).
6. E-mail pridajte do tabuľky `tim` – prvého správcu cez SQL editor:

```sql
insert into public.tim (email, meno, rola) values ('meno@firma.sk', 'Meno Priezvisko', 'spravca');
```

Prihlásený používateľ, ktorého e-mail nie je v tabuľke `tim`, neuvidí žiadne údaje.

## Ako funguje prístup

- Neprihlásený návštevník nemá k tabuľkám prístup. Jediné, čo smie, je odoslať dopyt cez funkciu
  `novy_dopyt`; ten sa uloží ako nový záujemca so zdrojom „Web“.
- Člen tímu (`rola = 'clen'`) číta a upravuje všetky moduly CRM.
- Správca (`rola = 'spravca'`) navyše spravuje tabuľku `tim`.

## Nasadenie

Workflow `.github/workflows/deploy-stara-pekaren.yml` zostaví web a nahrá `dist/` cez FTPS pri pushi do `main`.
Potrebuje GitHub Secrets `SP_FTP_SERVER`, `SP_FTP_USERNAME`, `SP_FTP_PASSWORD` a voliteľne `SP_FTP_DIR`.

## Čo treba doplniť pred spustením

- Telefón a e-mail developera v sekcii Kontakt (`index.html`).
- Zásady ochrany osobných údajov k formuláru – text musí pripraviť prevádzkovateľ alebo právnik.
- Situácia a pôdorys sú vygenerované zo schémy návrhu; po projekte architekta ich treba vymeniť.
