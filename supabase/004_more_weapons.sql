-- Deadshot: lets players save the newer loadout weapons (crossbow, disc launcher, seeker SMG, flamethrower,
-- energy blade, greatsword, war hammer) as their primary. Run once in Supabase -> SQL Editor (safe to run again).
alter table public.profiles drop constraint if exists profiles_primary_weapon_check;
alter table public.profiles add constraint profiles_primary_weapon_check check (primary_weapon in ('warden', 'vandal', 'tempest', 'mauler', 'hornet', 'viper', 'breaker', 'ripper', 'ranger', 'longbow', 'quarrel', 'buzz', 'swarm', 'scorcher', 'saber', 'cleaver', 'sledge'));
