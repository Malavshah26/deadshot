-- Deadshot: newer weapons (katana, scythe, Thunderbolt, Striker, Thumper, Hailstorm) as primaries, the
-- Capture the Flag mode and the Catacombs / Outpost / Random maps in match results.
-- Run once in Supabase -> SQL Editor (safe to run again).
alter table public.profiles drop constraint if exists profiles_primary_weapon_check;
alter table public.profiles add constraint profiles_primary_weapon_check check (primary_weapon in ('warden', 'vandal', 'tempest', 'mauler', 'hornet', 'viper', 'breaker', 'ripper', 'ranger', 'longbow', 'quarrel', 'buzz', 'swarm', 'scorcher', 'saber', 'cleaver', 'sledge', 'katana', 'scythe', 'thunder', 'striker', 'thumper', 'hailstorm'));
alter table public.match_results drop constraint if exists match_results_mode_check;
alter table public.match_results add constraint match_results_mode_check check (mode in ('dm', 'tdm', 'lss', 'gun', 'ctf'));
alter table public.match_results drop constraint if exists match_results_map_check;
alter table public.match_results add constraint match_results_map_check check (map in ('ember', 'glacier', 'verdant', 'catacombs', 'outpost', 'random'));
-- new arsenals start with more tokens
alter table public.arsenals alter column tickets set default 300;
