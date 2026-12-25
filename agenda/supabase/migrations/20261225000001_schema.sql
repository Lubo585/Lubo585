-- Agenda – databázová schéma
-- Hierarchia: firmy → projekty → úlohy → podúlohy, prílohy patria k úlohe.
-- Každý riadok patrí jednému používateľovi (user_id) a Row Level Security
-- dovoľuje čítať aj zapisovať iba vlastníkovi.

-- ---------------------------------------------------------------------------
-- Tabuľky
-- ---------------------------------------------------------------------------

create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 200),
  color       text not null default '#0f766e' check (color ~ '^#[0-9a-fA-F]{6}$'),
  note        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company_id  uuid not null references public.companies (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 200),
  description text not null default '',
  status      text not null default 'active' check (status in ('active', 'paused', 'done')),
  due_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id   uuid not null references public.projects (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 300),
  notes        text not null default '',
  status       text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date     date,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.subtasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id     uuid not null references public.tasks (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 300),
  is_done     boolean not null default false,
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.attachments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id      uuid not null references public.tasks (id) on delete cascade,
  file_name    text not null check (char_length(file_name) between 1 and 300),
  storage_path text not null unique,
  mime_type    text not null default 'application/octet-stream',
  size_bytes   bigint not null default 0 check (size_bytes >= 0),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexy
-- ---------------------------------------------------------------------------

create index companies_user_idx      on public.companies (user_id);
create index projects_user_idx       on public.projects (user_id);
create index projects_company_idx    on public.projects (company_id);
create index tasks_user_idx          on public.tasks (user_id);
create index tasks_project_idx       on public.tasks (project_id);
create index tasks_open_due_idx      on public.tasks (due_date) where status <> 'done';
create index subtasks_user_idx       on public.subtasks (user_id);
create index subtasks_task_idx       on public.subtasks (task_id, position);
create index attachments_user_idx    on public.attachments (user_id);
create index attachments_task_idx    on public.attachments (task_id);

-- ---------------------------------------------------------------------------
-- updated_at sa nastavuje v databáze
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.companies
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.subtasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Prístupové práva: iba prihlásený vlastník riadku
-- ---------------------------------------------------------------------------

alter table public.companies   enable row level security;
alter table public.projects    enable row level security;
alter table public.tasks       enable row level security;
alter table public.subtasks    enable row level security;
alter table public.attachments enable row level security;

revoke all on public.companies, public.projects, public.tasks, public.subtasks, public.attachments
  from anon, public;
grant select, insert, update, delete
  on public.companies, public.projects, public.tasks, public.subtasks, public.attachments
  to authenticated;

create policy "owner_all" on public.companies for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.projects for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.subtasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.attachments for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Prílohy: súkromný bucket, každý používateľ má vlastný priečinok <user_id>/…
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 26214400) -- 25 MB na súbor
on conflict (id) do nothing;

create policy "attachments_owner_select" on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "attachments_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "attachments_owner_update" on storage.objects for update to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "attachments_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- Realtime: zmeny z jedného zariadenia sa hneď prejavia na druhom
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table
  public.companies, public.projects, public.tasks, public.subtasks, public.attachments;
