-- Stará pekáreň – schéma databázy CRM (Supabase / Postgres)
-- Spustiť raz na prázdnom projekte. Neobsahuje žiadne údaje.

-- ---------------------------------------------------------------- tím a prístup
-- Prístup do CRM má len ten, koho e-mail je v tabuľke tim.
-- Účet (e-mail + heslo) sa vytvára v Supabase: Authentication → Users → Add user.
create table public.tim (
  email   text primary key check (email = lower(email)),
  meno    text,
  rola    text not null default 'clen' check (rola in ('spravca', 'clen')),
  pridane timestamptz not null default now()
);

create or replace function public.je_clen() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tim t where t.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create or replace function public.je_spravca() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tim t where t.email = lower(coalesce(auth.jwt() ->> 'email', '')) and t.rola = 'spravca');
$$;

revoke all on function public.je_clen() from public, anon;
revoke all on function public.je_spravca() from public, anon;
grant execute on function public.je_clen() to authenticated;
grant execute on function public.je_spravca() to authenticated;

-- V tíme musí vždy ostať aspoň jeden správca.
create or replace function public.tim_strazi_spravcu() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.rola = 'spravca' and (tg_op = 'DELETE' or new.rola <> 'spravca')
     and not exists (select 1 from public.tim t where t.rola = 'spravca' and t.email <> old.email) then
    raise exception 'V tíme musí ostať aspoň jeden správca.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger tim_strazi_spravcu before update or delete on public.tim
  for each row execute function public.tim_strazi_spravcu();

-- ---------------------------------------------------------------- tabuľky CRM
create table public.zaujemcovia (
  id         text primary key default gen_random_uuid()::text,
  meno       text not null,
  stav       text default 'Nový',
  telefon    text,
  email      text,
  zdroj      text,
  rozpocet   numeric,
  zaujem     text,
  dalsi_krok text,
  termin     date,
  poznamka   text,
  vytvorene  timestamptz not null default now(),
  zmenene    timestamptz not null default now()
);

create table public.byty (
  id         text primary key default gen_random_uuid()::text,
  dom        text,
  podlazie   numeric,
  cislo      text not null,
  dispozicia text,
  plocha     numeric,
  balkon     numeric,
  cena       numeric,
  stav       text default 'Voľný',
  zaujemca   text references public.zaujemcovia (id) on delete set null,
  poznamka   text,
  vytvorene  timestamptz not null default now(),
  zmenene    timestamptz not null default now()
);
create index byty_zaujemca_idx on public.byty (zaujemca);

create table public.najomcovia (
  id           text primary key default gen_random_uuid()::text,
  jednotka     text not null,
  stav         text default 'Voľné',
  najomca      text,
  kontakt      text,
  plocha       numeric,
  najom        numeric,
  spn          numeric,
  zmluva_rokov numeric,
  otvorenie    date,
  poznamka     text,
  vytvorene    timestamptz not null default now(),
  zmenene      timestamptz not null default now()
);

create table public.investori (
  id        text primary key default gen_random_uuid()::text,
  nazov     text not null,
  stav      text default 'Oslovený',
  typ       text,
  kontakt   text,
  suma      numeric,
  urok      numeric,
  splatnost date,
  poznamka  text,
  vytvorene timestamptz not null default now(),
  zmenene   timestamptz not null default now()
);

create table public.dodavatelia (
  id        text primary key default gen_random_uuid()::text,
  firma     text not null,
  stav      text default 'Dopyt odoslaný',
  oblast    text,
  kontakt   text,
  ponuka    numeric,
  termin    date,
  poznamka  text,
  vytvorene timestamptz not null default now(),
  zmenene   timestamptz not null default now()
);

create table public.ulohy (
  id        text primary key default gen_random_uuid()::text,
  text      text not null,
  oblast    text,
  termin    date,
  hotovo    boolean not null default false,
  poznamka  text,
  vytvorene timestamptz not null default now(),
  zmenene   timestamptz not null default now()
);

-- ---------------------------------------------------------------- pravidlá prístupu (RLS)
alter table public.tim         enable row level security;
alter table public.zaujemcovia enable row level security;
alter table public.byty        enable row level security;
alter table public.najomcovia  enable row level security;
alter table public.investori   enable row level security;
alter table public.dodavatelia enable row level security;
alter table public.ulohy       enable row level security;

create policy tim_citanie  on public.tim for select to authenticated using ((select public.je_clen()));
create policy tim_vklad    on public.tim for insert to authenticated with check ((select public.je_spravca()));
create policy tim_uprava   on public.tim for update to authenticated using ((select public.je_spravca())) with check ((select public.je_spravca()));
create policy tim_mazanie  on public.tim for delete to authenticated using ((select public.je_spravca()));

create policy clenovia on public.zaujemcovia for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
create policy clenovia on public.byty        for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
create policy clenovia on public.najomcovia  for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
create policy clenovia on public.investori   for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
create policy clenovia on public.dodavatelia for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
create policy clenovia on public.ulohy       for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));

-- Neprihlásený návštevník nemá k tabuľkám žiadny prístup.
revoke all on public.tim, public.zaujemcovia, public.byty, public.najomcovia, public.investori, public.dodavatelia, public.ulohy from anon;

-- ---------------------------------------------------------------- dopyt z verejnej stránky
-- Jediná vec, ktorú smie neprihlásený návštevník: poslať dopyt. Uloží sa ako nový záujemca so zdrojom „Web“.
create or replace function public.novy_dopyt(p_meno text, p_telefon text, p_email text, p_zaujem text, p_sprava text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_meno is null or length(btrim(p_meno)) < 2 or length(p_meno) > 120 then
    raise exception 'Neplatné meno';
  end if;
  if coalesce(btrim(p_telefon), '') = '' and coalesce(btrim(p_email), '') = '' then
    raise exception 'Chýba kontakt';
  end if;
  if length(coalesce(p_telefon, '')) > 40 or length(coalesce(p_email, '')) > 160
     or length(coalesce(p_zaujem, '')) > 120 or length(coalesce(p_sprava, '')) > 2000 then
    raise exception 'Príliš dlhý text';
  end if;
  insert into public.zaujemcovia (meno, stav, telefon, email, zdroj, zaujem, poznamka)
  values (btrim(p_meno), 'Nový', nullif(btrim(p_telefon), ''), nullif(btrim(p_email), ''), 'Web',
          nullif(btrim(p_zaujem), ''), nullif(btrim(p_sprava), ''));
end;
$$;
revoke all on function public.novy_dopyt(text, text, text, text, text) from public;
grant execute on function public.novy_dopyt(text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------- zmeny naživo medzi kolegami
alter publication supabase_realtime add table public.zaujemcovia, public.byty, public.najomcovia, public.investori, public.dodavatelia, public.ulohy;

-- ---------------------------------------------------------------- dokumenty, ekonomika, náklad bytu
-- Náklad bez DPH pri každom byte: z neho CRM počíta zisk a maržu bytu.
alter table public.byty add column if not exists naklad numeric;

-- Popis súborov (pôdorysy, fotodokumentácia, vizualizácie, dokumenty). Samotné súbory sú v súkromnom úložisku „dokumenty“.
create table if not exists public.dokumenty (
  id text primary key default gen_random_uuid()::text,
  nazov text not null,
  kategoria text not null default 'Dokument' check (kategoria in ('Pôdorys', 'Fotodokumentácia', 'Vizualizácia', 'Dokument')),
  dom text check (dom in ('A', 'B')),
  byt text references public.byty(id) on delete set null,
  subor text not null unique,
  typ text,
  velkost bigint,
  poznamka text,
  nahral text,
  vytvorene timestamptz not null default now(),
  zmenene timestamptz not null default now()
);

-- Riadky ekonomiky projektu (náklady podľa častí, zisk na bytoch). Plní sa z finančného modelu.
create table if not exists public.ekonomika (
  id text primary key default gen_random_uuid()::text,
  sekcia text not null,
  poradie integer not null default 0,
  polozka text not null,
  mnozstvo numeric,
  jednotka text,
  cena numeric,
  suma numeric,
  druh text not null default 'riadok' check (druh in ('riadok', 'spolu', 'vysledok')),
  poznamka text,
  vytvorene timestamptz not null default now(),
  zmenene timestamptz not null default now()
);

alter table public.dokumenty enable row level security;
alter table public.ekonomika enable row level security;
create policy clenovia on public.dokumenty for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
create policy clenovia on public.ekonomika for all to authenticated using ((select public.je_clen())) with check ((select public.je_clen()));
revoke all on public.dokumenty, public.ekonomika from anon;
grant select, insert, update, delete on public.dokumenty, public.ekonomika to authenticated;
alter publication supabase_realtime add table public.dokumenty, public.ekonomika;

-- Súkromné úložisko súborov: čítať, nahrávať, meniť a mazať smie len člen tímu.
insert into storage.buckets (id, name, public, file_size_limit) values ('dokumenty', 'dokumenty', false, 52428800) on conflict (id) do nothing;
create policy dokumenty_citanie on storage.objects for select to authenticated using (bucket_id = 'dokumenty' and (select public.je_clen()));
create policy dokumenty_vklad   on storage.objects for insert to authenticated with check (bucket_id = 'dokumenty' and (select public.je_clen()));
create policy dokumenty_uprava  on storage.objects for update to authenticated using (bucket_id = 'dokumenty' and (select public.je_clen())) with check (bucket_id = 'dokumenty' and (select public.je_clen()));
create policy dokumenty_mazanie on storage.objects for delete to authenticated using (bucket_id = 'dokumenty' and (select public.je_clen()));
