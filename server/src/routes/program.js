import { Router } from "express";
import { supabaseForToken } from "../userClient.js";

const router = Router();

// GET /api/program: the preset Push / Pull / Legs program (MVP-5)
router.get("/", async (req, res) => {
  const db = supabaseForToken(req.token);
  const { data, error } = await db
    .from("program_days")
    .select("id, name, sort_order, program_exercises(id, name, sort_order, target_sets, rep_min, rep_max)")
    .order("sort_order")
    .order("sort_order", { referencedTable: "program_exercises" });

  if (error) {
    console.error("program load failed:", error);
    return res.status(500).json({ error: "Couldn't load the program." });
  }

  const days = data.map((d) => ({ id: d.id, name: d.name, exercises: d.program_exercises }));
  res.json({ days });
});

export default router;