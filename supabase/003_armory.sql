-- Deadshot Armory: weapon rarities, draws and tokens. Run once in Supabase -> SQL Editor (safe to run again).
-- Only the game server (service key) changes arsenals, so players can't give themselves tokens or Legendaries.
create table if not exists public.arsenals (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tickets int not null default 100 check (tickets >= 0),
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
