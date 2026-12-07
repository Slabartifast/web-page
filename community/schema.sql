-- Felles stemmer og topplister for Slabartifast/web-page.
-- Kjør én gang i Supabase SQL Editor. Kun prosjektets publishable key brukes på nettsiden.
-- Aktiver også Authentication > Providers > Anonymous Sign-Ins i Supabase Dashboard.

create table if not exists public.discovery_votes (
  post_id text not null check (post_id ~ '^post-[a-z0-9-]{3,80}$'),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.game_scores (
  game_id text not null check (game_id in ('tower-defense', 'fiskespill')),
  mode text not null check (
    (game_id = 'tower-defense' and mode in ('easy', 'normal', 'hard'))
    or (game_id = 'fiskespill' and mode = 'standard')
  ),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  player_name text not null check (char_length(btrim(player_name)) between 1 and 20),
  score integer not null check (
    (game_id = 'tower-defense' and score between 1 and 1000)
    or (game_id = 'fiskespill' and score between 1 and 1000000)
  ),
  created_at timestamptz not null default now(),
  primary key (game_id, mode, user_id)
);

create index if not exists game_scores_rank
  on public.game_scores (game_id, mode, score desc, created_at asc);

alter table public.discovery_votes enable row level security;
alter table public.game_scores enable row level security;

create policy "Everyone can read discovery votes"
  on public.discovery_votes for select to anon, authenticated using (true);
create policy "Users can insert own discovery votes"
  on public.discovery_votes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can change own discovery votes"
  on public.discovery_votes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can remove own discovery votes"
  on public.discovery_votes for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Everyone can read game scores"
  on public.game_scores for select to anon, authenticated using (true);
create policy "Users can insert own game scores"
  on public.game_scores for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update own game scores"
  on public.game_scores for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace view public.discovery_vote_totals
with (security_invoker = true) as
select post_id,
       count(*) filter (where value = 1) as up_count,
       count(*) filter (where value = -1) as down_count
from public.discovery_votes
group by post_id;

grant select on public.discovery_votes, public.game_scores,
  public.discovery_vote_totals to anon, authenticated;
grant insert, update, delete on public.discovery_votes to authenticated;
grant insert, update on public.game_scores to authenticated;
