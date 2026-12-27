-- Agenda – osobné ciele a plán roka
-- Cieľ má kroky (z nich sa počíta percento) a fotky ako vizualizáciu.
-- Súbory fotiek sú v súkromnom buckete „attachments“ v priečinku používateľa.

create table public.goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 200),
  why            text not null default '',
  category       text not null default 'other'
                 check (category in ('home', 'car', 'finance', 'health', 'family', 'work', 'travel', 'other')),
  year           integer not null check (year between 2000 and 2100),
  target_date    date,
  status         text not null default 'active' check (status in ('active', 'done')),
  cover_image_id uuid,
  position       integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.goal_steps (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id     uuid not null references public.goals (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 300),
  is_done     boolean not null default false,
  due_date    date,
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.goal_images (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id      uuid not null references public.goals (id) on delete cascade,
  storage_path text not null unique,
  file_name    text not null check (char_length(file_name) between 1 and 300),
  mime_type    text not null default 'image/jpeg',
  size_bytes   bigint not null default 0 check (size_bytes >= 0),
  width        integer not null default 0 check (width >= 0),
  height       integer not null default 0 check (height >= 0),
  created_at   timestamptz not null default now()
);

-- Titulná fotka cieľa; po zmazaní fotky sa odkaz sám vyprázdni.
alter table public.goals
  add constraint goals_cover_image_fk
  foreign key (cover_image_id) references public.goal_images (id) on delete set null;

create index goals_user_idx        on public.goals (user_id);
create index goals_year_idx        on public.goals (year);
create index goals_cover_idx       on public.goals (cover_image_id);
create index goal_steps_user_idx   on public.goal_steps (user_id);
create index goal_steps_goal_idx   on public.goal_steps (goal_id, position);
create index goal_images_user_idx  on public.goal_images (user_id);
create index goal_images_goal_idx  on public.goal_images (goal_id);

create trigger set_updated_at before update on public.goals
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.goal_steps
  for each row execute function public.set_updated_at();

alter table public.goals       enable row level security;
alter table public.goal_steps  enable row level security;
alter table public.goal_images enable row level security;

revoke all on public.goals, public.goal_steps, public.goal_images from anon, public;
grant select, insert, update, delete on public.goals, public.goal_steps, public.goal_images to authenticated;

create policy "owner_all" on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.goal_steps for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.goal_images for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.goals, public.goal_steps, public.goal_images;
