-- ---------------------------------------------------------------
-- MVP-7: body weight, one row per user per date
-- ---------------------------------------------------------------
create table if not exists public.weight_entries (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null,
  weight_lb  numeric(6,1) not null check (weight_lb > 0),
  primary key (user_id, entry_date)
);
alter table public.weight_entries enable row level security;

drop policy if exists "weight_select_own" on public.weight_entries;
drop policy if exists "weight_insert_own" on public.weight_entries;
drop policy if exists "weight_update_own" on public.weight_entries;
drop policy if exists "weight_delete_own" on public.weight_entries;
create policy "weight_select_own" on public.weight_entries for select using ((select auth.uid()) = user_id);
create policy "weight_insert_own" on public.weight_entries for insert with check ((select auth.uid()) = user_id);
create policy "weight_update_own" on public.weight_entries for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "weight_delete_own" on public.weight_entries for delete using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------
-- MVP-8: nutrition entries, several per day that add up to the day's totals
-- ---------------------------------------------------------------
create table if not exists public.nutrition_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null,
  label      text,
  calories   numeric(8,1) not null check (calories >= 0),
  protein_g  numeric(7,1) not null check (protein_g >= 0),
  carbs_g    numeric(7,1) not null check (carbs_g >= 0),
  fat_g      numeric(7,1) not null check (fat_g >= 0),
  created_at timestamptz not null default now()
);
create index if not exists nutrition_entries_user_date_idx on public.nutrition_entries (user_id, entry_date);
alter table public.nutrition_entries enable row level security;

drop policy if exists "nutrition_select_own" on public.nutrition_entries;
drop policy if exists "nutrition_insert_own" on public.nutrition_entries;
drop policy if exists "nutrition_update_own" on public.nutrition_entries;
drop policy if exists "nutrition_delete_own" on public.nutrition_entries;
create policy "nutrition_select_own" on public.nutrition_entries for select using ((select auth.uid()) = user_id);
create policy "nutrition_insert_own" on public.nutrition_entries for insert with check ((select auth.uid()) = user_id);
create policy "nutrition_update_own" on public.nutrition_entries for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "nutrition_delete_own" on public.nutrition_entries for delete using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------
-- MVP-5: preset Push / Pull / Legs program (read-only for users)
-- ---------------------------------------------------------------
create table if not exists public.program_days (
  id         integer generated always as identity primary key,
  name       text not null unique,
  sort_order integer not null
);
create table if not exists public.program_exercises (
  id          integer generated always as identity primary key,
  day_id      integer not null references public.program_days (id) on delete cascade,
  name        text not null,
  sort_order  integer not null,
  target_sets integer not null check (target_sets > 0),
  rep_min     integer not null check (rep_min > 0),
  rep_max     integer not null check (rep_max >= rep_min)
);
alter table public.program_days enable row level security;
alter table public.program_exercises enable row level security;

drop policy if exists "program_days_read" on public.program_days;
drop policy if exists "program_exercises_read" on public.program_exercises;
create policy "program_days_read" on public.program_days for select to authenticated using (true);
create policy "program_exercises_read" on public.program_exercises for select to authenticated using (true);

insert into public.program_days (name, sort_order)
values ('Push', 1), ('Pull', 2), ('Legs', 3)
on conflict (name) do nothing;

do $$
begin
  if not exists (select 1 from public.program_exercises) then
    insert into public.program_exercises (day_id, name, sort_order, target_sets, rep_min, rep_max)
    select d.id, v.ex, v.ord, v.sets, v.rmin, v.rmax
    from (values
      ('Push', 'Bench Press',             1, 3,  6, 10),
      ('Push', 'Overhead Press',          2, 3,  8, 12),
      ('Push', 'Incline Dumbbell Press',  3, 3,  8, 12),
      ('Push', 'Triceps Pushdown',        4, 3, 10, 15),
      ('Push', 'Lateral Raise',           5, 3, 12, 15),
      ('Pull', 'Barbell Row',             1, 3,  6, 10),
      ('Pull', 'Lat Pulldown',            2, 3,  8, 12),
      ('Pull', 'Seated Cable Row',        3, 3,  8, 12),
      ('Pull', 'Face Pull',               4, 3, 12, 15),
      ('Pull', 'Biceps Curl',             5, 3, 10, 15),
      ('Legs', 'Squat',                   1, 3,  6, 10),
      ('Legs', 'Romanian Deadlift',       2, 3,  8, 12),
      ('Legs', 'Leg Press',               3, 3, 10, 15),
      ('Legs', 'Leg Curl',                4, 3, 10, 15),
      ('Legs', 'Standing Calf Raise',     5, 3, 12, 20)
    ) as v(day, ex, ord, sets, rmin, rmax)
    join public.program_days d on d.name = v.day;
  end if;
end $$;

-- ---------------------------------------------------------------
-- MVP-6: logged workouts and their sets
-- ---------------------------------------------------------------
create table if not exists public.workouts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day_id       integer references public.program_days (id) on delete set null,
  day_name     text not null,
  performed_at timestamptz not null default now()
);
create index if not exists workouts_user_performed_idx on public.workouts (user_id, performed_at desc);
alter table public.workouts enable row level security;

create table if not exists public.workout_sets (
  id                  uuid primary key default gen_random_uuid(),
  workout_id          uuid not null references public.workouts (id) on delete cascade,
  program_exercise_id integer references public.program_exercises (id) on delete set null,
  exercise_name       text not null,
  position            integer not null,
  set_number          integer not null check (set_number > 0),
  reps                integer not null check (reps > 0),
  weight_lb           numeric(6,1) not null check (weight_lb >= 0)
);
create index if not exists workout_sets_workout_idx on public.workout_sets (workout_id);
alter table public.workout_sets enable row level security;

drop policy if exists "workouts_select_own" on public.workouts;
drop policy if exists "workouts_insert_own" on public.workouts;
drop policy if exists "workouts_delete_own" on public.workouts;
create policy "workouts_select_own" on public.workouts for select using ((select auth.uid()) = user_id);
create policy "workouts_insert_own" on public.workouts for insert with check ((select auth.uid()) = user_id);
create policy "workouts_delete_own" on public.workouts for delete using ((select auth.uid()) = user_id);

drop policy if exists "sets_select_own" on public.workout_sets;
drop policy if exists "sets_insert_own" on public.workout_sets;
drop policy if exists "sets_delete_own" on public.workout_sets;
create policy "sets_select_own" on public.workout_sets for select
  using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())));
create policy "sets_insert_own" on public.workout_sets for insert
  with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())));
create policy "sets_delete_own" on public.workout_sets for delete
  using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())));