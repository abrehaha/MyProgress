-- Lets the server replace all sets of a saved workout in one step (used when you edit a workout).
-- It runs as the signed-in user ("security invoker"), so RLS still applies, and because it is a single
-- function call the delete and the inserts succeed or fail together.
-- Run this once in the Supabase SQL Editor, after 001_mvp_tables.sql. Safe to run again.

create or replace function public.replace_workout_sets(p_workout_id uuid, p_sets jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from public.workout_sets where workout_id = p_workout_id;

  insert into public.workout_sets
    (workout_id, program_exercise_id, exercise_name, position, set_number, reps, weight_lb)
  select
    p_workout_id,
    (s->>'program_exercise_id')::integer,
    s->>'exercise_name',
    (s->>'position')::integer,
    (s->>'set_number')::integer,
    (s->>'reps')::integer,
    (s->>'weight_lb')::numeric
  from jsonb_array_elements(p_sets) as s;
end;
$$;