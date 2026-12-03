-- Deadshot accounts and stats. Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to run again: it only creates what is missing.

-- ---------- profiles: one per account ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  callsign text not null unique check (char_length(callsign) between 2 and 14 and callsign ~ '^[A-Za-z0-9 _.-]+$'),
  color text not null default '#ffb238' check (color ~ '^#[0-9a-fA-F]{6}$'),
  primary_weapon text not null default 'warden' check (primary_weapon in ('warden', 'vandal', 'tempest', 'mauler', 'hornet', 'viper', 'breaker', 'ripper', 'ranger', 'longbow', 'quarrel', 'buzz', 'swarm', 'scorcher', 'saber', 'cleaver', 'sledge', 'katana', 'scythe', 'thunder', 'striker', 'thumper', 'hailstorm')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- new account → profile, with the callsign chosen at sign-up (made unique if taken)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text := left(regexp_replace(coalesce(new.raw_user_meta_data ->> 'callsign', split_part(new.email, '@', 1), 'Runner'), '[^A-Za-z0-9 _.-]', '', 'g'), 10);
  name text;
begin
  if char_length(base) < 2 then base := 'Runner'; end if;
  name := base;
  while exists (select 1 from public.profiles where lower(callsign) = lower(name)) loop
    name := base || (100 + floor(random() * 900))::int;
  end loop;
  insert into public.profiles (id, callsign) values (new.id, name);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- match results: one row per player per match ----------
-- online rows are written only by the game server (service key) after it checks the match;
-- players can add their own offline (vs bots) rows, which never count on the leaderboard.
create table if not exists public.match_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  online boolean not null default false,
  mode text not null check (mode in ('dm', 'tdm', 'lss', 'gun', 'ctf')),
  map text not null check (map in ('ember', 'glacier', 'verdant', 'catacombs', 'outpost', 'random')),
  kills int not null check (kills between 0 and 200),
  deaths int not null check (deaths between 0 and 200),
  damage int not null check (damage between 0 and 100000),
  shots int not null check (shots between 0 and 20000),
  hits int not null check (hits between 0 and 20000),
  headshots int not null check (headshots between 0 and 20000),
  best_streak int not null check (best_streak between 0 and 200),
  won boolean not null,
  place int check (place between 1 and 10),
  players int not null check (players between 1 and 10),
  humans int not null check (humans between 1 and 10),
  created_at timestamptz not null default now()
);
create index if not exists match_results_user on public.match_results (user_id, created_at desc);
alter table public.match_results enable row level security;
drop policy if exists "results are public" on public.match_results;
create policy "results are public" on public.match_results for select using (true);
drop policy if exists "add own offline result" on public.match_results;
create policy "add own offline result" on public.match_results for insert with check (auth.uid() = user_id and online = false);

-- ---------- per-player totals, and the leaderboard (online matches only) ----------
create or replace view public.player_stats with (security_invoker = on) as
select user_id,
  count(*) as matches, count(*) filter (where won) as wins,
  coalesce(sum(kills), 0) as kills, coalesce(sum(deaths), 0) as deaths, coalesce(sum(damage), 0) as damage,
  coalesce(sum(shots), 0) as shots, coalesce(sum(hits), 0) as hits, coalesce(sum(headshots), 0) as headshots,
  coalesce(max(best_streak), 0) as best_streak,
  count(*) filter (where online) as online_matches, count(*) filter (where online and won) as online_wins,
  coalesce(sum(kills) filter (where online), 0) as online_kills, coalesce(sum(deaths) filter (where online), 0) as online_deaths
from public.match_results group by user_id;

create or replace view public.leaderboard with (security_invoker = on) as
select p.id as user_id, p.callsign, p.color, s.online_matches as matches, s.online_wins as wins, s.online_kills as kills, s.online_deaths as deaths,
  round(s.online_kills::numeric / greatest(s.online_deaths, 1), 2) as kd
from public.player_stats s join public.profiles p on p.id = s.user_id
where s.online_matches > 0
order by s.online_wins desc, s.online_kills desc, kd desc;

-- ---------- the Armory: weapon rarities, draws and tokens (also in 003_armory.sql) ----------
create table if not exists public.arsenals (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tickets int not null default 300 check (tickets >= 0),
  guns jsonb not null default '{}'::jsonb,   -- { "warden": [common, uncommon, rare, epic, legendary], ... } copies owned
  draws int not null default 0 check (draws >= 0),
  rev int not null default 0,                 -- bumped on every change, so two changes can't overwrite each other
  updated_at timestamptz not null default now()
);
alter table public.arsenals enable row level security;
drop policy if exists "see own arsenal" on public.arsenals;
create policy "see own arsenal" on public.arsenals for select using (auth.uid() = user_id);
grant select on public.arsenals to authenticated;
grant select, insert, update, delete on public.arsenals to service_role;

-- ---------- who may touch what (needed when "Grant API access to new tables automatically" is off) ----------
-- row-level security above still decides which rows each player can see or change
grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles, public.match_results to anon, authenticated;
grant update (callsign, color, primary_weapon) on public.profiles to authenticated;
grant insert on public.match_results to authenticated;
grant select, insert, update, delete on public.profiles, public.match_results to service_role;
grant usage on all sequences in schema public to authenticated, service_role;
grant select on public.player_stats, public.leaderboard to anon, authenticated, service_role;
