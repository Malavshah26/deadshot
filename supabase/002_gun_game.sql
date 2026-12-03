-- Update for Gun Game and the new primary weapons.
-- Only needed if you ran schema.sql before this update. Paste into Supabase -> SQL Editor -> Run. Safe to run again.
alter table public.match_results drop constraint if exists match_results_mode_check;
alter table public.match_results add constraint match_results_mode_check check (mode in ('dm', 'tdm', 'lss', 'gun'));
alter table public.profiles drop constraint if exists profiles_primary_weapon_check;
alter table public.profiles add constraint profiles_primary_weapon_check check (primary_weapon in ('warden', 'vandal', 'tempest', 'mauler', 'hornet', 'viper', 'breaker', 'ripper', 'ranger', 'longbow'));
