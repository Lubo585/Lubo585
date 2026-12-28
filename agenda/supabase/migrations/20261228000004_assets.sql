-- Agenda – majetok (súkromný, firemný – budovy, firemný – autá…)
-- category = skupina v zozname, owner = komu majetok patrí (napr. názov firmy),
-- value = hodnota celého riadku v eurách (pri viacerých kusoch spolu), 0 = hodnota nezadaná.

create table public.assets (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 200),
  category   text not null default '' check (char_length(category) <= 100),
  owner      text not null default '' check (char_length(owner) <= 200),
  quantity   integer not null default 1 check (quantity between 1 and 100000),
  value      numeric(14, 2) not null default 0 check (value >= 0),
  note       text not null default '' check (char_length(note) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index assets_user_idx on public.assets (user_id);

create trigger set_updated_at before update on public.assets
  for each row execute function public.set_updated_at();

alter table public.assets enable row level security;

revoke all on public.assets from anon, public;
grant select, insert, update, delete on public.assets to authenticated;

create policy "owner_all" on public.assets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.assets;
