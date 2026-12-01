import { Router } from "express";
import { supabaseForToken } from "../supabase.js";

const router = Router();

// GET /api/workouts: the signed-in user's saved sessions, newest first (MVP-6)
router.get("/", async (req, res) => {
  const db = supabaseForToken(req.token);
  const { data, error } = await db
    .from("workouts")
    .select("id, day_id, day_name, performed_at, workout_sets(exercise_name, set_number, reps, weight_lb, position)")
    .eq("user_id", req.user.id)
    .order("performed_at", { ascending: false })
    .limit(50)
    .order("position", { referencedTable: "workout_sets" });

  if (error) {
    console.error("workouts load failed:", error);
    return res.status(500).json({ error: "Couldn't load your workouts." });
  }
  res.json({ workouts: data });
});

// POST /api/workouts: save one session
// Body: { day_id, sets: [{ program_exercise_id, reps, weight_lb }, ...] }
router.post("/", async (req, res) => {
  const { day_id, sets } = req.body ?? {};

  if (!Number.isInteger(day_id)) {
    return res.status(400).json({ error: "Choose a workout day." });
  }
  if (!Array.isArray(sets) || sets.length === 0 || sets.length > 200) {
    return res.status(400).json({ error: "Log at least one set." });
  }
  for (const s of sets) {
    if (!Number.isInteger(s?.program_exercise_id)) {
      return res.status(400).json({ error: "Each set needs an exercise." });
    }
    if (!Number.isInteger(s.reps) || s.reps < 1 || s.reps > 1000) {
      return res.status(400).json({ error: "Reps must be a whole number above 0." });
    }
    if (typeof s.weight_lb !== "number" || !Number.isFinite(s.weight_lb) || s.weight_lb < 0 || s.weight_lb > 2000) {
      return res.status(400).json({ error: "Weight must be a number, 0 or more." });
    }
  }

  const db = supabaseForToken(req.token);

  const { data: day, error: dayError } = await db
    .from("program_days")
    .select("id, name, program_exercises(id, name)")
    .eq("id", day_id)
    .maybeSingle();
  if (dayError) {
    console.error("day lookup failed:", dayError);
    return res.status(500).json({ error: "Couldn't save your workout." });
  }
  if (!day) {
    return res.status(404).json({ error: "That workout day doesn't exist." });
  }

  const names = new Map(day.program_exercises.map((e) => [e.id, e.name]));
  for (const s of sets) {
    if (!names.has(s.program_exercise_id)) {
      return res.status(400).json({ error: "An exercise isn't part of that workout day." });
    }
  }

  const { data: workout, error: workoutError } = await db
    .from("workouts")
    .insert({ user_id: req.user.id, day_id: day.id, day_name: day.name })
    .select("id, performed_at")
    .single();
  if (workoutError) {
    console.error("workout insert failed:", workoutError);
    return res.status(500).json({ error: "Couldn't save your workout." });
  }

  const counters = new Map();
  const rows = sets.map((s, i) => {
    const n = (counters.get(s.program_exercise_id) ?? 0) + 1;
    counters.set(s.program_exercise_id, n);
    return {
      workout_id: workout.id,
      program_exercise_id: s.program_exercise_id,
      exercise_name: names.get(s.program_exercise_id),
      position: i,
      set_number: n,
      reps: s.reps,
      weight_lb: s.weight_lb,
    };
  });

  const { error: setsError } = await db.from("workout_sets").insert(rows);
  if (setsError) {
    console.error("sets insert failed:", setsError);
    await db.from("workouts").delete().eq("id", workout.id);
    return res.status(500).json({ error: "Couldn't save your workout." });
  }

  res.status(201).json({ id: workout.id, performed_at: workout.performed_at });
});

export default router;