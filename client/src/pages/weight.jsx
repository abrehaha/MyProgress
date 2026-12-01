import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import { formatDay, todayString } from "../dates";

function parseWeight(text) {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Weight: one body weight per date (MVP-7). Saving the same date again replaces it.
// Saved weights can be edited or deleted.
function Weight() {
  const { user } = useAuth();
  const [date, setDate] = useState(todayString());
  const [weight, setWeight] = useState("");
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [editingDate, setEditingDate] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [confirmDate, setConfirmDate] = useState(null);
  const [rowError, setRowError] = useState("");
  const [busyDate, setBusyDate] = useState(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("weight_entries")
      .select("entry_date, weight_lb")
      .order("entry_date", { ascending: false })
      .limit(60)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setLoadError("Couldn't load your weights. Try again.");
        else setEntries(data);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    const n = parseWeight(weight);
    if (!date) {
      setError("Choose a date.");
      return;
    }
    if (n === null) {
      setError("Enter your weight in pounds, above 0.");
      return;
    }

    setSaving(true);
    const { data, error: saveError } = await supabase
      .from("weight_entries")
      .upsert({ user_id: user.id, entry_date: date, weight_lb: n }, { onConflict: "user_id,entry_date" })
      .select("entry_date, weight_lb")
      .single();
    setSaving(false);

    if (saveError) {
      setError("Couldn't save your weight. Try again.");
      return;
    }

    const replaced = entries.some((x) => x.entry_date === data.entry_date);
    const next = [data, ...entries.filter((x) => x.entry_date !== data.entry_date)].sort((a, b) =>
      a.entry_date < b.entry_date ? 1 : -1
    );
    setEntries(next);
    setWeight("");
    setMessage(replaced ? `Updated your weight for ${formatDay(data.entry_date)}.` : `Saved your weight for ${formatDay(data.entry_date)}.`);
  }

  function startEdit(entry) {
    setRowError("");
    setConfirmDate(null);
    setEditingDate(entry.entry_date);
    setEditValue(String(Number(entry.weight_lb)));
  }

  async function saveEdit(entryDate) {
    setRowError("");
    const n = parseWeight(editValue);
    if (n === null) {
      setRowError("Enter your weight in pounds, above 0.");
      return;
    }
    setBusyDate(entryDate);
    const { data, error: updateError } = await supabase
      .from("weight_entries")
      .update({ weight_lb: n })
      .eq("user_id", user.id)
      .eq("entry_date", entryDate)
      .select("entry_date, weight_lb")
      .single();
    setBusyDate(null);

    if (updateError) {
      setRowError("Couldn't update that weight. Try again.");
      return;
    }
    setEntries(entries.map((x) => (x.entry_date === entryDate ? data : x)));
    setEditingDate(null);
    setMessage(`Updated your weight for ${formatDay(entryDate)}.`);
  }

  async function deleteEntry(entryDate) {
    setRowError("");
    setBusyDate(entryDate);
    const { error: deleteError } = await supabase
      .from("weight_entries")
      .delete()
      .eq("user_id", user.id)
      .eq("entry_date", entryDate);
    setBusyDate(null);

    if (deleteError) {
      setRowError("Couldn't delete that weight. Try again.");
      return;
    }
    setEntries(entries.filter((x) => x.entry_date !== entryDate));
    setConfirmDate(null);
    setMessage(`Deleted your weight for ${formatDay(entryDate)}.`);
  }

  return (
    <>
      <h1 className="page-title">Weight</h1>

      <div className="stack">
        <section className="card" aria-label="Log your weight">
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="weight-date">Date</label>
                <input id="weight-date" className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="form-field">
                <label htmlFor="weight-lb">Weight (lb)</label>
                <input id="weight-lb" className="field-input" type="number" inputMode="decimal" min="0" step="any" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="176" />
              </div>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            {message && <p className="notice" role="status">{message}</p>}
            <div className="form-actions">
              <button type="submit" className="btn" disabled={saving}>{saving ? "Saving..." : "Save weight"}</button>
            </div>
          </form>
        </section>

        <section className="card" aria-label="Recent weights">
          {loadError && <p className="error" role="alert">{loadError}</p>}
          {rowError && <p className="error" role="alert">{rowError}</p>}
          {loading ? (
            <p className="muted">Loading...</p>
          ) : entries.length === 0 ? (
            <p className="muted">No weights logged yet.</p>
          ) : (
            <ul className="entry-list">
              {entries.map((e) => (
                <li key={e.entry_date}>
                  <span>{formatDay(e.entry_date)}</span>

                  {editingDate === e.entry_date ? (
                    <span className="row-actions">
                      <label className="sr-only" htmlFor={`edit-${e.entry_date}`}>Weight in pounds for {formatDay(e.entry_date)}</label>
                      <input
                        id={`edit-${e.entry_date}`}
                        className="field-input inline-input"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={editValue}
                        onChange={(ev) => setEditValue(ev.target.value)}
                        autoFocus
                      />
                      <button type="button" className="link-btn" onClick={() => saveEdit(e.entry_date)} disabled={busyDate === e.entry_date}>Save</button>
                      <button type="button" className="link-btn" onClick={() => { setEditingDate(null); setRowError(""); }}>Cancel</button>
                    </span>
                  ) : confirmDate === e.entry_date ? (
                    <span className="row-actions">
                      <span className="muted">Delete this entry?</span>
                      <button type="button" className="link-btn danger" onClick={() => deleteEntry(e.entry_date)} disabled={busyDate === e.entry_date}>Yes, delete</button>
                      <button type="button" className="link-btn" onClick={() => setConfirmDate(null)}>Cancel</button>
                    </span>
                  ) : (
                    <span className="row-actions">
                      <span className="entry-title">{Number(e.weight_lb)} lb</span>
                      <button type="button" className="link-btn" onClick={() => startEdit(e)} aria-label={`Edit weight for ${formatDay(e.entry_date)}`}>Edit</button>
                      <button type="button" className="link-btn danger" onClick={() => { setRowError(""); setEditingDate(null); setConfirmDate(e.entry_date); }} aria-label={`Delete weight for ${formatDay(e.entry_date)}`}>Delete</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export default Weight;