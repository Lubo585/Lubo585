-- Agenda – úvery a splátkové kalendáre
-- direction: 'owe' = úver splácam ja, 'owed' = pôžička, ktorú splácajú mne.
-- Zostatok úveru = súčet nezaplatených splátok v kalendári.

create table public.loans (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 200),
  counterparty  text not null default '' check (char_length(counterparty) <= 200),
  direction     text not null default 'owe' check (direction in ('owe', 'owed')),
  principal     numeric(14, 2) not null default 0 check (principal >= 0),
  interest_rate numeric(7, 3) not null default 0 check (interest_rate between 0 and 1000),
  note          text not null default '' check (char_length(note) <= 4000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Jedna splátka kalendára; paid_on = deň zaplatenia, null = ešte nezaplatená.
create table public.loan_payments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  loan_id    uuid not null references public.loans (id) on delete cascade,
  due_date   date not null,
  amount     numeric(14, 2) not null default 0 check (amount >= 0),
  paid_on    date,
  created_at timestamptz not null default now()
);

create index loans_user_idx         on public.loans (user_id);
create index loan_payments_user_idx on public.loan_payments (user_id);
create index loan_payments_loan_idx on public.loan_payments (loan_id, due_date);

create trigger set_updated_at before update on public.loans
  for each row execute function public.set_updated_at();

alter table public.loans         enable row level security;
alter table public.loan_payments enable row level security;

revoke all on public.loans, public.loan_payments from anon, public;
grant select, insert, update, delete on public.loans, public.loan_payments to authenticated;

create policy "owner_all" on public.loans for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner_all" on public.loan_payments for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.loans, public.loan_payments;
