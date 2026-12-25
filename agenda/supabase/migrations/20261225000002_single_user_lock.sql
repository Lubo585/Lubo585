-- Agenda – zámok na jediného používateľa
-- Prvý vytvorený účet je zároveň posledný: akákoľvek ďalšia registrácia zlyhá,
-- aj keby niekto v nastaveniach Supabase omylom znova povolil registrácie.
-- Účet si preto vytvorte hneď po nasadení (pozri README).

create schema if not exists private;

create function private.enforce_single_user()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'Registrácia je uzavretá: aplikácia má jediného používateľa.';
  end if;
  return new;
end;
$$;

create trigger enforce_single_user
  before insert on auth.users
  for each row execute function private.enforce_single_user();
