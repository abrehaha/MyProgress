import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import { useProfile } from "../useProfile";
import { addDays, formatDay, parseDateString, todayString, weekRange } from "../dates";
import RestTimer from "../RestTimer";
import "../home.css";

const fmt = (n) => Math.round(n).toLocaleString();

function greeting(name) {
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return name ? `Good ${part}, ${name}` : `Good ${part}`;
}

// How many whole calendar days ago a timestamp was, in words.
function daysAgo(iso) {
  const then = new Date(iso);
  const startOfThen = new Date(then.getFullYear(), then.getMonth(), then.getDate());
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((startOfToday - startOfThen) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

function ProgressCard({ label, value, target }) {
  const hasValue = value !== null;
  const pct = hasValue && target > 0 ? Math.round((value / target) * 100) : 0;
  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className="stat-big">
        {hasValue ? fmt(value) : "No data yet"}
        {hasValue && target > 0 && <span className="stat-of"> / {fmt(target)}</span>}
      </p>
      <div
        className="bar"
        role="progressbar"
        aria-label={`${label} compared with your daily target`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(pct, 100)}
      >
        <div className="bar-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <p className="stat-note">{hasValue && target > 0 ? `${pct}% of target` : "Log food to see this"}</p>
    </div>
  );
}

function PanelHead({ title, to, linkText }) {
  return (
    <div className="panel-head">
      <h2 className="panel-title">{title}</h2>
      <Link to={to} className="panel-link">{linkText}</Link>
    </div>
  );
}

function MacroRow({ name, value, target }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className="macro-row">
      <div className="macro-head">
        <span>{name}</span>
        <span>{fmt(value)}{target > 0 ? ` / ${fmt(target)}` : ""}g</span>
      </div>
      <div
        className="bar"
        role="progressbar"
        aria-label={`${name} today`}
        aria-valuemin={0}
        aria-valuemax={target || 100}
        aria-valuenow={Math.min(Math.round(value), target || 100)}
      >
        <div className={target > 0 && value > target ? "bar-fill over" : "bar-fill"} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// Calories for each day of the current Monday to Sunday week, with the daily target as a dashed line.
function WeekBars({ days, target }) {
  const max = Math.max(target || 0, ...days.map((d) => d.calories), 1) * 1.1;
  const description = days
    .map((d) => `${d.label} ${d.calories > 0 ? fmt(d.calories) : "nothing logged"}`)
    .join(", ");
  return (
    <div className="week-chart" role="img" aria-label={`Calories per day this week${target ? `, target ${fmt(target)}` : ""}: ${description}`}>
      <div className="week-plot">
        {target > 0 && (
          <div className="week-target" style={{ bottom: `${(target / max) * 100}%` }}>
            <span>target {fmt(target)}</span>
          </div>
        )}
        <div className="week-cols">
          {days.map((d) => (
            <div className="week-col" key={d.date} title={`${d.label}: ${d.calories > 0 ? `${fmt(d.calories)} calories` : "nothing logged"}`}>
              <div className="week-bar" style={{ height: d.calories > 0 ? `${Math.max(2, (d.calories / max) * 100)}%` : "2px" }} data-empty={d.calories === 0 || undefined} />
            </div>
          ))}
        </div>
      </div>
      <div className="week-labels">
        {days.map((d) => (
          <span key={d.date} className={d.isToday ? "is-today" : undefined}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

// A small line chart of the most recent weights, oldest on the left.
function WeightLine({ entries }) {
  const values = entries.map((e) => Number(e.weight_lb));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = entries.map((e, i) => ({
    x: entries.length === 1 ? 50 : (i / (entries.length - 1)) * 100,
    y: 100 - (((Number(e.weight_lb) - min) / range) * 70 + 15),
  }));
  const last = entries[entries.length - 1];
  const first = entries[0];
  return (
    <div>
      <div
        className="wchart"
        role="img"
        aria-label={`Weight over your last ${entries.length} ${entries.length === 1 ? "entry" : "entries"}, from ${Number(first.weight_lb)} pounds on ${formatDay(first.entry_date)} to ${Number(last.weight_lb)} pounds on ${formatDay(last.entry_date)}`}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {points.length > 1 && (
            <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#16a34a" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
        {points.map((p, i) => (
          <span key={entries[i].entry_date} className="wdot" style={{ left: `${p.x}%`, top: `${p.y}%` }} />
        ))}
      </div>
      <div className="wlabels">
        <span>{entries.length > 1 ? formatDay(first.entry_date) : ""}</span>
        <span>{formatDay(last.entry_date)}: {Number(last.weight_lb)} lb</span>
      </div>
    </div>
  );
}

// Home: your week at a glance. Targets (MVP-4) and weekly averages (MVP-9), plus charts and recent activity.
function Dashboard() {
  const { user } = useAuth();
  const { profile, targets, loading: profileLoading } = useProfile();
  const { start, end } = weekRange();
  const today = todayString();

  const [week, setWeek] = useState(null);
  const [weekError, setWeekError] = useState("");
  const [weights, setWeights] = useState(undefined); // newest first; undefined = loading
  const [workouts, setWorkouts] = useState(undefined); // newest first; undefined = loading

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("nutrition_entries")
      .select("entry_date, calories, protein_g, carbs_g, fat_g")
      .gte("entry_date", start)
      .lte("entry_date", end)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setWeekError("Couldn't load this week's entries.");
          return;
        }
        // Add up each day's entries.
        const byDay = {};
        for (const row of data) {
          const day = (byDay[row.entry_date] ??= { calories: 0, protein: 0, carbs: 0, fat: 0 });
          day.calories += Number(row.calories);
          day.protein += Number(row.protein_g);
          day.carbs += Number(row.carbs_g);
          day.fat += Number(row.fat_g);
        }
        // Average over the days that have at least one entry.
        const logged = Object.values(byDay);
        const n = logged.length;
        setWeek({
          byDay,
          days: n,
          calories: n ? logged.reduce((sum, d) => sum + d.calories, 0) / n : null,
          protein: n ? logged.reduce((sum, d) => sum + d.protein, 0) / n : null,
        });
      });

    supabase
      .from("weight_entries")
      .select("entry_date, weight_lb")
      .order("entry_date", { ascending: false })
      .limit(7)
      .then(({ data, error }) => {
        if (!cancelled) setWeights(error ? [] : data);
      });

    supabase
      .from("workouts")
      .select("id, day_name, performed_at, workout_sets(exercise_name)")
      .order("performed_at", { ascending: false })
      .limit(3)
      .then(({ data, error }) => {
        if (!cancelled) setWorkouts(error ? [] : data);
      });

    return () => {
      cancelled = true;
    };
  }, [start, end]);

  const rawName = (user.user_metadata?.first_name ?? "").trim();
  const firstName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

  const todayTotals = week?.byDay[today] ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const todayPct = week && targets ? Math.round((todayTotals.calories / targets.calories) * 100) : null;
  const latestWeight = weights?.[0];
  const lastWorkout = workouts?.[0];

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return {
      date,
      label: parseDateString(date).toLocaleDateString(undefined, { weekday: "short" }),
      calories: week?.byDay[date]?.calories ?? 0,
      isToday: date === today,
    };
  });

  return (
    <div className="home">
      <div className="home-top">
        <div>
          <h1 className="page-title">{greeting(firstName)}</h1>
          <p className="muted">Here's how your week is going.</p>
        </div>
        <div className="quick-actions">
          <Link to="/nutrition" className="btn">+ Log food</Link>
          <Link to="/weight" className="btn btn-secondary">+ Log weight</Link>
          <Link to="/exercise" className="btn btn-secondary">Start workout</Link>
        </div>
      </div>

      {!profileLoading && !profile && (
        <section className="panel" style={{ marginBottom: "1rem" }}>
          <p>Finish setting up your profile to see your daily targets.</p>
          <Link to="/onboarding" className="btn">Finish setting up your profile</Link>
        </section>
      )}

      <div className="home-summary">
        <div>
          {weekError ? (
            <p className="error" role="alert">{weekError}</p>
          ) : (
            <>
              <div className="stat-grid">
                <ProgressCard label="Avg calories" value={week?.calories ?? null} target={targets?.calories ?? 0} />
                <ProgressCard label="Avg protein (g)" value={week?.protein ?? null} target={targets?.protein ?? 0} />
                <div className="stat-card">
                  <p className="stat-label">Today</p>
                  <p className="stat-big">{week ? fmt(todayTotals.calories) : "..."}<span className="stat-of"> cal</span></p>
                  <p className="stat-note">{todayPct !== null ? `${todayPct}% of target` : " "}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Latest weight</p>
                  <p className="stat-big">
                    {weights === undefined ? "..." : latestWeight ? Number(latestWeight.weight_lb) : "None yet"}
                    {latestWeight && <span className="stat-of"> lb</span>}
                  </p>
                  <p className="stat-note">{latestWeight ? formatDay(latestWeight.entry_date) : "Log your weight"}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Last workout</p>
                  <p className="stat-big">{workouts === undefined ? "..." : lastWorkout ? lastWorkout.day_name : "None yet"}</p>
                  <p className="stat-note">{lastWorkout ? daysAgo(lastWorkout.performed_at) : "Log a workout"}</p>
                </div>
              </div>
              <p className="home-fine">
                {formatDay(start)} to {formatDay(end)}.{" "}
                {week && (week.days === 0
                  ? "No food logged this week yet."
                  : `Averaged over ${week.days} ${week.days === 1 ? "day" : "days"} with food logged.`)}
                {targets && ` Daily targets: ${fmt(targets.calories)} calories, ${targets.protein}g protein, ${targets.fat}g fat, ${targets.carbs}g carbs.`}
              </p>
            </>
          )}
        </div>

        <aside aria-label="Rest timer">
          <h2 className="sr-only">Rest timer</h2>
          <RestTimer />
        </aside>
      </div>

      <div className="home-panels">
        <section className="panel-card" aria-label="Today's macros">
          <PanelHead title="Today's macros" to="/nutrition" linkText="Log food" />
          <MacroRow name="Carbs" value={todayTotals.carbs} target={targets?.carbs ?? 0} />
          <MacroRow name="Protein" value={todayTotals.protein} target={targets?.protein ?? 0} />
          <MacroRow name="Fat" value={todayTotals.fat} target={targets?.fat ?? 0} />
        </section>

        <section className="panel-card" aria-label="Calories by day">
          <PanelHead title="Calories by day" to="/nutrition" linkText="Details" />
          <WeekBars days={weekDays} target={targets?.calories ?? 0} />
        </section>

        <section className="panel-card" aria-label="Weight trend">
          <PanelHead title="Weight, last 7 entries" to="/weight" linkText="Log weight" />
          {weights === undefined ? (
            <p className="muted">Loading...</p>
          ) : weights.length === 0 ? (
            <p className="muted">No weights logged yet.</p>
          ) : (
            <WeightLine entries={[...weights].reverse()} />
          )}
        </section>

        <section className="panel-card" aria-label="Recent workouts">
          <PanelHead title="Recent workouts" to="/exercise" linkText="See all" />
          {workouts === undefined ? (
            <p className="muted">Loading...</p>
          ) : workouts.length === 0 ? (
            <p className="muted">No workouts yet.</p>
          ) : (
            <ul className="entry-list">
              {workouts.map((w) => {
                const count = new Set(w.workout_sets.map((s) => s.exercise_name)).size;
                return (
                  <li key={w.id}>
                    <span className="entry-title">{w.day_name}</span>
                    <span className="muted">{daysAgo(w.performed_at)}, {count} {count === 1 ? "exercise" : "exercises"}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default Dashboard;