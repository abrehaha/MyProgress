import { Router } from "express";
import { supabaseForToken } from "../userClient.js";

const router = Router();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Returns an error message if the list of sets is not valid, otherwise null.
function checkSets(sets) {
  if (!Array.isArray(sets) || sets.length === 0 || sets.length > 200) {
    return "Log at least one set.";
  }
  for (const s of sets) {
    if (!Number.isInteger(s?.program_exercise_id)) return "Each set needs an exercise.";
    if (!Number.isInteger(s.reps) || s.reps < 1 || s.reps > 1000) {
      return "Reps must be a whole number above 0.";
    }
    if (typeof s.weight_lb !== "number" || !Number.isFinite(s.weight_lb) || s.weight_lb < 0 || s.weight_lb > 2000) {
      return "Weight must be a number, 0 or more.";
    }
  }
  return null;
}

// Loads a program day and returns it with a Map of exercise id -> name.
async function loadDay(db, dayId) {
  const { data, error } = await db
    .from("program_days")
    .select("id, name, program_exercises(id, name)")
    .eq("id", dayId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, name: data.name, names: new Map(data.program_exercises.map((e) => [e.id, e.name])) };
}

// Turns the submitted sets into database rows (without the workout id).
function buildRows(sets, names) {
  const counters = new Map();
  return sets.map((s, i) => {
    const n = (counters.get(s.program_exercise_id) ?? 0) + 1;
    counters.set(s.program_exercise_id, n);
    return {
      program_exercise_id: s.program_exercise_id,
      exercise_name: names.get(s.program_exercise_id),
      position: i,
      set_number: n,
      reps: s.reps,
      weight_lb: s.weight_lb,
    };
  });
}

// GET /api/workouts: the signed-in user's saved sessions, newest first (MVP-6)
router.get("/", async (req, res) => {
  const db = supabaseForToken(req.token);
  const { data, error } = await db
    .from("workouts")
    .select("id, day_id, day_name, performed_at, workout_sets(program_exercise_id, exercise_name, set_number, reps, weight_lb, position)")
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
  const problem = checkSets(sets);
  if (problem) return res.status(400).json({ error: problem });

  const db = supabaseForToken(req.token);

  let day;
  try {
    day = await loadDay(db, day_id);
  } catch (err) {
    console.error("day lookup failed:", err);
    return res.status(500).json({ error: "Couldn't save your workout." });
  }
  if (!day) return res.status(404).json({ error: "That workout day doesn't exist." });

  for (const s of sets) {
    if (!day.names.has(s.program_exercise_id)) {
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

  const rows = buildRows(sets, day.names).map((r) => ({ ...r, workout_id: workout.id }));
  const { error: setsError } = await db.from("workout_sets").insert(rows);
  if (setsError) {
    console.error("sets insert failed:", setsError);
    await db.from("workouts").delete().eq("id", workout.id);
    return res.status(500).json({ error: "Couldn't save your workout." });
  }

  res.status(201).json({ id: workout.id, performed_at: workout.performed_at });
});

// PUT /api/workouts/:id: replace the sets of a saved session (the day stays the same)
// Body: { sets: [{ program_exercise_id, reps, weight_lb }, ...] }
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  if (!UUID.test(id)) return res.status(400).json({ error: "Invalid workout id." });

  const { sets } = req.body ?? {};
  const problem = checkSets(sets);
  if (problem) return res.status(400).json({ error: problem });

  const db = supabaseForToken(req.token);

  const { data: workout, error: workoutError } = await db
    .from("workouts")
    .select("id, day_id")
    .eq("id", id)
    .eq("user_id", req.user.id)
    .maybeSingle();
  if (workoutError) {
    console.error("workout lookup failed:", workoutError);
    return res.status(500).json({ error: "Couldn't update your workout." });
  }
  if (!workout) return res.status(404).json({ error: "Workout not found." });
  if (workout.day_id === null) {
    return res.status(400).json({ error: "This workout's day no longer exists, so it can't be edited." });
  }

  let day;
  try {
    day = await loadDay(db, workout.day_id);
  } catch (err) {
    console.error("day lookup failed:", err);
    return res.status(500).json({ error: "Couldn't update your workout." });
  }
  if (!day) return res.status(400).json({ error: "This workout's day no longer exists, so it can't be edited." });

  for (const s of sets) {
    if (!day.names.has(s.program_exercise_id)) {
      return res.status(400).json({ error: "An exercise isn't part of that workout day." });
    }
  }

  // One database call that deletes the old sets and inserts the new ones together.
  const { error: rpcError } = await db.rpc("replace_workout_sets", {
    p_workout_id: id,
    p_sets: buildRows(sets, day.names),
  });
  if (rpcError) {
    console.error("replace sets failed:", rpcError);
    return res.status(500).json({ error: "Couldn't update your workout." });
  }

  res.json({ id });
});

// DELETE /api/workouts/:id: delete a saved session and its sets
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  if (!UUID.test(id)) return res.status(400).json({ error: "Invalid workout id." });

  const db = supabaseForToken(req.token);
  const { data, error } = await db
    .from("workouts")
    .delete()
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select("id");
  if (error) {
    console.error("workout delete failed:", error);
    return res.status(500).json({ error: "Couldn't delete your workout." });
  }
  if (!data || data.length === 0) return res.status(404).json({ error: "Workout not found." });

  res.json({ deleted: true });
});

export default router;