import { useEffect, useState } from "react";
import { api } from "../api";

function formatWhen(iso) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// Group a session's sets by exercise, keeping the order they were saved in.
function groupSets(sets) {
  const groups = [];
  for (const s of sets) {
    const last = groups[groups.length - 1];
    if (last && last.name === s.exercise_name) last.sets.push(s);
    else groups.push({ name: s.exercise_name, sets: [s] });
  }
  return groups;
}

// One blank row per target set, for a new workout.
function blankRows(day) {
  return Object.fromEntries(
    day.exercises.map((ex) => [ex.id, Array.from({ length: ex.target_sets }, () => ({ reps: "", weight: "" }))])
  );
}

// Rows filled in from a saved workout, for editing. Exercises with no saved sets get blank rows.
function rowsFromWorkout(day, workout) {
  const rows = blankRows(day);
  for (const ex of day.exercises) {
    const saved = workout.workout_sets
      .filter((s) => s.program_exercise_id === ex.id)
      .sort((a, b) => a.position - b.position);
    if (saved.length > 0) {
      rows[ex.id] = saved.map((s) => ({ reps: String(s.reps), weight: String(Number(s.weight_lb)) }));
    }
  }
  return rows;
}

function WorkoutForm({ title, day, initialRows, saveLabel, onSubmit, onCancel }) {
  const [rows, setRows] = useState(() => initialRows ?? blankRows(day));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateRow(exId, i, field, value) {
    setRows({ ...rows, [exId]: rows[exId].map((r, idx) => (idx === i ? { ...r, [field]: value } : r)) });
  }
  function addSet(exId) {
    setRows({ ...rows, [exId]: [...rows[exId], { reps: "", weight: "" }] });
  }
  function removeSet(exId, i) {
    setRows({ ...rows, [exId]: rows[exId].filter((_, idx) => idx !== i) });
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");

    // Rows left completely blank are skipped. Any row with something in it must be valid.
    const sets = [];
    for (const ex of day.exercises) {
      for (let i = 0; i < rows[ex.id].length; i++) {
        const { reps, weight } = rows[ex.id][i];
        if (reps.trim() === "" && weight.trim() === "") continue;

        const repsNum = Number(reps);
        if (!/^\d+$/.test(reps.trim()) || repsNum < 1) {
          setError(`${ex.name}, set ${i + 1}: reps must be a whole number above 0.`);
          return;
        }
        const weightNum = Number(weight);
        if (weight.trim() === "" || !Number.isFinite(weightNum) || weightNum < 0) {
          setError(`${ex.name}, set ${i + 1}: weight must be a number, 0 or more.`);
          return;
        }
        sets.push({ program_exercise_id: ex.id, reps: repsNum, weight_lb: weightNum });
      }
    }
    if (sets.length === 0) {
      setError("Log at least one set before saving.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit(sets);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="stack">
      <h2 className="section-title" style={{ marginTop: 0 }}>{title}</h2>

      {day.exercises.map((ex) => (
        <section className="card" key={ex.id} aria-label={ex.name}>
          <h3 className="exercise-title">
            <span>{ex.name}</span>
            <span className="muted">Target {ex.target_sets} x {ex.rep_min}-{ex.rep_max} reps</span>
          </h3>

          <div className="set-row set-head" aria-hidden="true">
            <span>Set</span>
            <span>Reps</span>
            <span>Weight (lb)</span>
            <span />
          </div>
          {rows[ex.id].map((row, i) => (
            <div className="set-row" key={i}>
              <span>{i + 1}</span>
              <input
                className="field-input"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                aria-label={`${ex.name} set ${i + 1} reps`}
                value={row.reps}
                onChange={(e) => updateRow(ex.id, i, "reps", e.target.value)}
              />
              <input
                className="field-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                aria-label={`${ex.name} set ${i + 1} weight in pounds`}
                value={row.weight}
                onChange={(e) => updateRow(ex.id, i, "weight", e.target.value)}
              />
              <button type="button" className="link-btn" onClick={() => removeSet(ex.id, i)} aria-label={`Remove ${ex.name} set ${i + 1}`}>
                Remove
              </button>
            </div>
          ))}
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => addSet(ex.id)}>Add set</button>
          </div>
        </section>
      ))}

      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn" disabled={saving}>{saving ? "Saving..." : saveLabel}</button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}

// Exercise: pick a Push, Pull or Legs day, log sets, and review, edit or delete past sessions (MVP-5, MVP-6).
function Exercise() {
  const [days, setDays] = useState(null);
  const [history, setHistory] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [mode, setMode] = useState(null); // null, { type: "new", day }, or { type: "edit", day, workout }
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api("/api/program"), api("/api/workouts")])
      .then(([program, workouts]) => {
        if (cancelled) return;
        setDays(program.days);
        setHistory(workouts.workouts);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function finishSave(message) {
    setMode(null);
    setNotice(message);
    try {
      const workouts = await api("/api/workouts");
      setHistory(workouts.workouts);
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function createWorkout(day, sets) {
    await api("/api/workouts", { method: "POST", body: JSON.stringify({ day_id: day.id, sets }) });
    await finishSave("Workout saved.");
  }

  async function updateWorkout(workout, sets) {
    await api(`/api/workouts/${workout.id}`, { method: "PUT", body: JSON.stringify({ sets }) });
    await finishSave("Workout updated.");
  }

  async function deleteWorkout(id) {
    setActionError("");
    setDeleting(true);
    try {
      await api(`/api/workouts/${id}`, { method: "DELETE" });
      setHistory(history.filter((w) => w.id !== id));
      setConfirmId(null);
      setNotice("Workout deleted.");
    } catch (err) {
      setActionError(err.message);
    }
    setDeleting(false);
  }

  if (loadError && !days) {
    return (
      <>
        <h1 className="page-title">Exercise</h1>
        <p className="error" role="alert">{loadError}</p>
      </>
    );
  }
  if (!days || !history) {
    return (
      <>
        <h1 className="page-title">Exercise</h1>
        <p className="muted">Loading...</p>
      </>
    );
  }

  if (mode?.type === "new") {
    return (
      <>
        <h1 className="page-title">Exercise</h1>
        <WorkoutForm
          title={`${mode.day.name} day`}
          day={mode.day}
          saveLabel="Save workout"
          onSubmit={(sets) => createWorkout(mode.day, sets)}
          onCancel={() => setMode(null)}
        />
      </>
    );
  }

  if (mode?.type === "edit") {
    return (
      <>
        <h1 className="page-title">Exercise</h1>
        <WorkoutForm
          title={`Edit ${mode.workout.day_name} workout (${formatWhen(mode.workout.performed_at)})`}
          day={mode.day}
          initialRows={rowsFromWorkout(mode.day, mode.workout)}
          saveLabel="Save changes"
          onSubmit={(sets) => updateWorkout(mode.workout, sets)}
          onCancel={() => setMode(null)}
        />
      </>
    );
  }

  return (
    <>
      <h1 className="page-title">Exercise</h1>
      {notice && <p className="notice" role="status" style={{ marginTop: 0, marginBottom: "1rem" }}>{notice}</p>}
      {(loadError || actionError) && <p className="error" role="alert">{actionError || loadError}</p>}

      <section>
        <h2 className="section-title" style={{ marginTop: 0 }}>Start a workout</h2>
        <div className="day-grid">
          {days.map((day) => (
            <button
              type="button"
              className="day-card"
              key={day.id}
              onClick={() => {
                setNotice("");
                setActionError("");
                setConfirmId(null);
                setMode({ type: "new", day });
              }}
            >
              <span className="day-name">{day.name}</span>
              {day.exercises.map((ex) => (
                <span className="day-exercise" key={ex.id}>
                  <span>{ex.name}</span>
                  <span>{ex.target_sets} x {ex.rep_min}-{ex.rep_max}</span>
                </span>
              ))}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">History</h2>
        {history.length === 0 ? (
          <div className="placeholder">No workouts yet. Choose a day above to log your first one.</div>
        ) : (
          <div className="stack">
            {history.map((w) => {
              const day = days.find((d) => d.id === w.day_id);
              return (
                <article className="card" key={w.id}>
                  <h3 className="session-title">
                    <span>{w.day_name}</span>
                    <span className="muted">{formatWhen(w.performed_at)}</span>
                  </h3>
                  {groupSets(w.workout_sets).map((g) => (
                    <p className="session-line" key={g.name}>
                      <strong>{g.name}:</strong>{" "}
                      {g.sets.map((s) => `${Number(s.weight_lb)} lb x ${s.reps}`).join(", ")}
                    </p>
                  ))}

                  {confirmId === w.id ? (
                    <div className="confirm-row">
                      <span className="muted">Delete this workout? This can't be undone.</span>
                      <button type="button" className="link-btn danger" onClick={() => deleteWorkout(w.id)} disabled={deleting}>
                        {deleting ? "Deleting..." : "Yes, delete"}
                      </button>
                      <button type="button" className="link-btn" onClick={() => setConfirmId(null)} disabled={deleting}>Cancel</button>
                    </div>
                  ) : (
                    <div className="confirm-row">
                      {day && (
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => {
                            setNotice("");
                            setActionError("");
                            setMode({ type: "edit", day, workout: w });
                          }}
                          aria-label={`Edit ${w.day_name} workout from ${formatWhen(w.performed_at)}`}
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        className="link-btn danger"
                        onClick={() => {
                          setNotice("");
                          setActionError("");
                          setConfirmId(w.id);
                        }}
                        aria-label={`Delete ${w.day_name} workout from ${formatWhen(w.performed_at)}`}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

export default Exercise;