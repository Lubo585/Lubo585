-- Skupina úveru (napr. „Firemné – nehnuteľnosti“, „Súkromné“), podľa ktorej sa zoznam úverov delí na sekcie.
alter table public.loans
  add column if not exists category text not null default ''
  check (char_length(category) <= 100);
