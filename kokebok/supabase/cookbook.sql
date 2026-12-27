create table public.cookbook_recipes (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 recipe jsonb not null,
 constraint cookbook_recipe_size check (octet_length(recipe::text) <= 20000),
 constraint cookbook_recipe_name check (jsonb_typeof(recipe->'name') = 'string' and length(recipe->>'name') between 1 and 160),
 constraint cookbook_recipe_ingredients check (jsonb_typeof(recipe->'ingredients') = 'array' and jsonb_array_length(recipe->'ingredients') between 1 and 100),
 constraint cookbook_recipe_steps check (jsonb_typeof(recipe->'steps') = 'array' and jsonb_array_length(recipe->'steps') between 1 and 50)
);
alter table public.cookbook_recipes enable row level security;
revoke all on public.cookbook_recipes from anon, authenticated;
grant select on public.cookbook_recipes to anon, authenticated;
grant insert on public.cookbook_recipes to authenticated;
create policy "Anyone can read shared recipes" on public.cookbook_recipes for select to anon, authenticated using (true);
create policy "Contributors can add their own recipes" on public.cookbook_recipes for insert to authenticated with check (author_id = (select auth.uid()));
