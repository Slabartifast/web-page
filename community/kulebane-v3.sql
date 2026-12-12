-- Preserve old results; new geometry and costs use independent v3 lists.
alter table public.game_scores drop constraint game_scores_check;
alter table public.game_scores add constraint game_scores_check check ((game_id='tower-defense' and mode in ('easy','normal','hard')) or (game_id='fiskespill' and mode='standard') or (game_id='kulebane' and mode ~ '^level-(0[1-9]|10)-v[23]$'));
