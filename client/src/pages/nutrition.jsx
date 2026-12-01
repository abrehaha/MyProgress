import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import { useProfile } from "../useProfile";
import { addDays, formatDay, todayString } from "../dates";

const FIELDS = [
  ["calories", "Calories"],
  ["protein", "Protein"],
  ["carbs", "Carbs"],
  ["fat", "Fat"],
];
const EMPTY_FORM = { label: "", calories: "", protein: "", carbs: "", fat: "" };

const round = (n) => Math.round(n);

function parseNonNegative(text) {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function MacroBar({ name, value, target }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div>
      <div className="macro-head">
        <span>{name}</span>
        <span>{round(value)} / {target}g</span>
      </div>
      <div
        className="bar"
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(round(value), target)}
      >
        <div className={value > target ? "bar-fill over" : "bar-fill"} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// Nutrition: log food for a date and see the day's totals against the daily targets (MVP-8).
function Nutrition() {
  const { user } = useAuth();
  const { targets, loading: profileLoading } = useProfile();
  const [date, setDate] = useState(todayString());
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    supabase
      .from("nutrition_entries")
      .select("*")
      .eq("entry_date", date)
      .order("created_at")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setLoadError("Couldn't load this day's entries. Try again.");
        else setEntries(data);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  const totals = entries.reduce(
    (t, e) => ({
      calories: t.calories + Number(e.calories),
      protein: t.protein + Number(e.protein_g),
      carbs: t.carbs + Number(e.carbs_g),
      fat: t.fat + Number(e.fat_g),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function handleAdd(e) {
    e.preventDefault();
    setFormError("");

    const values = {};
    for (const [key, label] of FIELDS) {
      const n = parseNonNegative(form[key]);
      if (n === null) {
        setFormError(`${label} must be a number, 0 or more.`);
        return;
      }
      values[key] = n;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from("nutrition_entries")
      .insert({
        user_id: user.id,
        entry_date: date,
        label: form.label.trim() || null,
        calories: values.calories,
        protein_g: values.protein,
        carbs_g: values.carbs,
        fat_g: values.fat,
      })
      .select()
      .single();
    setSaving(false);

    if (error) {
      setFormError("Couldn't save that entry. Try again.");
      return;
    }
    setEntries([...entries, data]);
    setForm(EMPTY_FORM);
  }

  async function handleDelete(id) {
    const { error } = await supabase.from("nutrition_entries").delete().eq("id", id);
    if (error) {
      setLoadError("Couldn't delete that entry. Try again.");
      return;
    }
    setEntries(entries.filter((x) => x.id !== id));
  }

  const isToday = date === todayString();
  const remaining = targets ? targets.calories - totals.calories : 0;

  return (
    <>
      <h1 className="page-title">Nutrition</h1>

      <div className="date-nav">
        <button type="button" className="icon-btn" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>‹</button>
        <span className="date-label">{isToday ? "Today" : formatDay(date)}</span>
        <button type="button" className="icon-btn" aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>›</button>
        {!isToday && (
          <button type="button" className="link-btn" onClick={() => setDate(todayString())}>Back to today</button>
        )}
      </div>

      <div className="stack">
        <section className="card" aria-label="Daily totals">
          <div className="cal-summary">
            <div>
              <p className="stat-value">{round(totals.calories).toLocaleString()}</p>
              <p className="stat-label">Calories consumed</p>
            </div>
            {targets && (
              <>
                <div>
                  <p className="stat-value">{round(targets.calories).toLocaleString()}</p>
                  <p className="stat-label">Calorie target</p>
                </div>
                <div>
                  <p className="stat-value">{Math.abs(round(remaining)).toLocaleString()}</p>
                  <p className="stat-label">{remaining >= 0 ? "Calories left" : "Calories over"}</p>
                </div>
              </>
            )}
          </div>

          {targets ? (
            <div className="macro-grid">
              <MacroBar name="Carbs" value={totals.carbs} target={targets.carbs} />
              <MacroBar name="Protein" value={totals.protein} target={targets.protein} />
              <MacroBar name="Fat" value={totals.fat} target={targets.fat} />
            </div>
          ) : (
            !profileLoading && (
              <p className="muted" style={{ marginTop: "1rem" }}>
                <Link to="/onboarding">Finish setting up your profile</Link> to compare your totals against daily targets.
              </p>
            )
          )}
        </section>

        <section className="card" aria-label="Add food">
          <form onSubmit={handleAdd}>
            <div className="form-grid">
              <div className="form-field" style={{ gridColumn: "1 / -1" }}>
                <label htmlFor="label">Note (optional)</label>
                <input id="label" className="field-input" type="text" value={form.label} onChange={setField("label")} placeholder="Lunch, snack, shake" maxLength={80} />
              </div>
              {FIELDS.map(([key, label]) => (
                <div className="form-field" key={key}>
                  <label htmlFor={key}>{key === "calories" ? "Calories" : `${label} (g)`}</label>
                  <input id={key} className="field-input" type="number" inputMode="decimal" min="0" step="any" value={form[key]} onChange={setField(key)} placeholder="0" />
                </div>
              ))}
            </div>
            {formError && <p className="error" role="alert">{formError}</p>}
            <div className="form-actions">
              <button type="submit" className="btn" disabled={saving}>{saving ? "Adding..." : "Add entry"}</button>
            </div>
          </form>
        </section>

        <section className="card" aria-label="Entries for this day">
          {loadError && <p className="error" role="alert">{loadError}</p>}
          {loading ? (
            <p className="muted">Loading...</p>
          ) : entries.length === 0 ? (
            <p className="muted">Nothing logged for this day yet.</p>
          ) : (
            <ul className="entry-list">
              {entries.map((e) => (
                <li key={e.id}>
                  <div>
                    <p className="entry-title">{e.label || "Entry"}</p>
                    <p className="muted">
                      {round(e.calories)} calories, {round(e.protein_g)} g protein, {round(e.carbs_g)} g carbs, {round(e.fat_g)} g fat
                    </p>
                  </div>
                  <button type="button" className="link-btn" onClick={() => handleDelete(e.id)} aria-label={`Delete ${e.label || "entry"}`}>Delete</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export default Nutrition;