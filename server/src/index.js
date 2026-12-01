import "dotenv/config";
import express from "express";
import cors from "cors";
import { requireAuth } from "./middleware/auth.js";
import programRouter from "./routes/program.js";
import workoutsRouter from "./routes/workouts.js";
import accountRouter from "./routes/account.js";

const app = express();
app.use(cors());
app.use(express.json());

// Public
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Protected: every route below requires a valid Supabase token
app.get("/api/me", requireAuth, (req, res) => {
  res.json({ id: req.user.id, email: req.user.email });
});
app.use("/api/program", requireAuth, programRouter);
app.use("/api/workouts", requireAuth, workoutsRouter);
app.use("/api/account", requireAuth, accountRouter);

// Always answer with JSON, including for bad request bodies
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status && err.status < 500 ? err.status : 500;
  res.status(status).json({ error: status === 400 ? "Invalid request body." : "Something went wrong." });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));