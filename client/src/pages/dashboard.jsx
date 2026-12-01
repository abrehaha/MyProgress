import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useProfile } from "../useProfile";
import { formatDay, weekRange } from "../dates";
import RestTimer from "../RestTimer";

const fmt = (n) => Math.round(n).toLocaleString();

// Home: daily targets (MVP-4) and this week's average calories and protein (MVP-9).
function Dashboard() {
  const { profile, targets, loading: profileLoading } = useProfile();
  const { start, end } = weekRange();
  const [week, setWeek] = useState(null);
  const [weekError, setWeekError] = useState("");

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("nutrition_entries")
      .select("entry_date, calories, protein_g")
      .gte("entry_date", start)
      .lte("entry_date", end)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setWeekError("Couldn't load this week's entries.");
          return;
        }
        // Add up each day, then average over the days that have at least one entry.
        const byDay = {};
        for (const row of data) {
          const day = (byDay[row.entry_date] ??= { calories: 0, protein: 0 });
          day.calories += Number(row.calories);
          day.protein += Number(row.protein_g);
        }
        const days = Object.values(byDay);
        const n = days.length;
        setWeek({
          days: n,
          calories: n ? days.reduce((sum, d) => sum + d.calories, 0) / n : 0,
          protein: n ? days.reduce((sum, d) => sum + d.protein, 0) / n : 0,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [start, end]);

  return (
    <>
      <h1 className="page-title">Home</h1>

      {!profileLoading && !profile && (
        <section className="panel">
          <p>Finish setting up your profile to see your daily targets.</p>
          <Link to="/onboarding" className="btn">Finish setting up your profile</Link>
        </section>
      )}

      {targets && (
        <section>
          <h2 className="section-title">Your daily targets</h2>
          <div className="target-grid">
            <div className="target-card">
              <p className="target-value">{fmt(targets.calories)}</p>
              <p className="target-label">Calories</p>
            </div>
            <div className="target-card">
              <p className="target-value">{targets.protein}g</p>
              <p className="target-label">Protein</p>
            </div>
            <div className="target-card">
              <p className="target-value">{targets.fat}g</p>
              <p className="target-label">Fat</p>
            </div>
            <div className="target-card">
              <p className="target-value">{targets.carbs}g</p>
              <p className="target-label">Carbs</p>
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title">
          This week ({formatDay(start)} to {formatDay(end)})
        </h2>
        {weekError && <p className="error" role="alert">{weekError}</p>}
        {!weekError && week && week.days === 0 && (
          <div className="placeholder">
            No food logged this week yet. <Link to="/nutrition">Log your first entry</Link>.
          </div>
        )}
        {!weekError && week && week.days > 0 && (
          <>
            <div className="target-grid">
              <div className="target-card">
                <p className="target-value">{fmt(week.calories)}</p>
                <p className="target-label">Average daily calories</p>
                {targets && <p className="target-sub">Target: {fmt(targets.calories)}</p>}
              </div>
              <div className="target-card">
                <p className="target-value">{fmt(week.protein)}g</p>
                <p className="target-label">Average daily protein</p>
                {targets && <p className="target-sub">Target: {targets.protein}g</p>}
              </div>
            </div>
            <p className="muted" style={{ marginTop: "0.75rem" }}>
              Averaged over {week.days} {week.days === 1 ? "day" : "days"} with food logged.
            </p>
          </>
        )}
      </section>

      <section>
        <h2 className="section-title">Rest timer</h2>
        <RestTimer />
      </section>
    </>
  );
}

export default Dashboard;