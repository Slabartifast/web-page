alter table public.game_scores
 drop constraint game_scores_game_id_check, drop constraint game_scores_check, drop constraint game_scores_check1;
alter table public.game_scores add constraint game_scores_game_id_check check(game_id in ('tower-defense','fiskespill','kulebane','racingspill'));
alter table public.game_scores add constraint game_scores_check check(
 (game_id='tower-defense' and mode in ('easy','normal','hard')) or
 (game_id='fiskespill' and mode in ('standard','reputation')) or
 (game_id='kulebane' and mode ~ '^level-(0[1-9]|10)-v[23]$') or
 (game_id='racingspill' and mode ~ '^tt-(circle|eight|twist)-v1$'));
alter table public.game_scores add constraint game_scores_check1 check(
 (game_id='tower-defense' and score between 1 and 1000) or
 (game_id='fiskespill' and mode='standard' and score between 1 and 1000000) or
 (game_id='fiskespill' and mode='reputation' and score between 1 and 100) or
 (game_id='kulebane' and score between 1 and 10000) or
 (game_id='racingspill' and score between 3000000 and 3595000));
