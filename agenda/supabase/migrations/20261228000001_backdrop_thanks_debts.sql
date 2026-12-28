-- Agenda – koláž na pozadí, poďakovania a dlžníci („Banditi“)
-- Všetky tabuľky sú prístupné iba prihlásenému vlastníkovi (RLS podľa user_id).

-- Fotky koláže na pozadí aplikácie; súbory sú v súkromnom buckete „attachments“.
create table public.backdrop_images (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null unique,
  file_name    text not null check (char_length(file_name) between 1 and 300),
  mime_type    text not null default 'image/jpeg',
  size_bytes   bigint not null default 0 check (size_bytes >= 0),
  width        integer not null default 0 check (width >= 0),
  height       integer not null default 0 check (height >= 0),
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

-- Komu, za čo a kedy chcem poďakovať; sent_on = deň odoslania poďakovania.
create table public.thanks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  person      text not null check (char_length(person) between 1 and 200),
  reason      text not null default '' check (char_length(reason) <= 2000),
  happened_on date,
  message     text not null default '' check (char_length(message) <= 4000),
  sent_on     date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Pohľadávka: kto dlhuje, koľko a za čo. Úrok z omeškania je ročná sadzba v percentách
-- a počíta sa odo dňa nasledujúceho po splatnosti do úhrady (alebo do dneška).
create table public.debts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  debtor        text not null check (char_length(debtor) between 1 and 200),
  kind          text not null default 'person' check (kind in ('person', 'company')),
  reason        text not null default '' check (char_length(reason) <= 2000),
  amount        numeric(14, 2) not null default 0 check (amount >= 0),
  due_date      date,
  interest_rate numeric(7, 3) not null default 0 check (interest_rate between 0 and 1000),
  note          text not null default '' check (char_length(note) <= 4000),
  paid_on       date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Vedľajšie náklady spojené s vymáhaním (poplatky, právne služby, cestovné…).
create table public.debt_costs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  debt_id     uuid not null references public.debts (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 300),
  amount      numeric(14, 2) not null default 0 check (amount >= 0),
  incurred_on date,
  created_at  timestamptz not null default now()
);

create index backdrop_images_user_idx on public.backdrop_images (user_id);
create index thanks_user_idx          on public.thanks (user_id);
create index debts_user_idx           on public.debts (user_id);
create index debt_costs_user_idx      on public.debt_costs (user_id);
create index debt_costs_debt_idx      on public.debt_costs (debt_id);

create trigger set_updated_at before update on public.thanks
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.debts
  for each row execute function public.set_updated_at();

alter table public.backdrop_images enable row level security;
alter table public.thanks          enable row level security;
alter table public.debts           enable row level security;
alter table public.debt_costs      enable row level security;

revoke all on public.backdrop_images, public.thanks, public.debts, public.debt_costs from anon, public;
grant select, insert, update, delete
  on public.backdrop_images, public.thanks, public.debts, public.debt_costs to authenticated;

create policy "owner_all" on public.backdrop_images for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.thanks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.debts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.debt_costs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter publication supabase_realtime
  add table public.backdrop_images, public.thanks, public.debts, public.debt_costs;
