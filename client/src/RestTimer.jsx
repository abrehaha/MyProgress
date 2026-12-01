import { useEffect, useRef, useState } from "react";

const PRESETS = [60, 90, 120, 180];

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// A simple countdown for rest between sets. Nothing is saved.
function RestTimer() {
  const [duration, setDuration] = useState(90);
  const [remaining, setRemaining] = useState(90);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const endsAt = useRef(0);

  // While running, work out the time left from the clock so it stays accurate
  // even if the browser slows the tab down.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setRunning(false);
        setFinished(true);
      }
    }, 200);
    return () => clearInterval(id);
  }, [running]);

  function start() {
    const from = remaining === 0 ? duration : remaining;
    setRemaining(from);
    endsAt.current = Date.now() + from * 1000;
    setFinished(false);
    setRunning(true);
  }

  function stop() {
    setRemaining(Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000)));
    setRunning(false);
  }

  function reset() {
    setRunning(false);
    setFinished(false);
    setRemaining(duration);
  }

  function choose(seconds) {
    setDuration(seconds);
    setRemaining(seconds);
    setRunning(false);
    setFinished(false);
  }

  return (
    <div className="card">
      <div className="chip-row" role="group" aria-label="Rest length">
        {PRESETS.map((s) => (
          <button
            type="button"
            key={s}
            className="chip"
            aria-pressed={duration === s}
            onClick={() => choose(s)}
          >
            {formatTime(s)}
          </button>
        ))}
      </div>

      <p className={finished ? "timer-time done" : "timer-time"} role="timer" aria-label="Time remaining">
        {formatTime(remaining)}
      </p>

      <p className="muted" role="status" style={{ minHeight: "1.5em" }}>
        {finished ? "Time's up. Start your next set." : running ? "Resting..." : ""}
      </p>

      <div className="form-actions">
        <button type="button" className="btn" onClick={start} disabled={running}>
          {remaining > 0 && remaining < duration && !finished ? "Resume" : "Start"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={stop} disabled={!running}>
          Stop
        </button>
        <button type="button" className="btn btn-secondary" onClick={reset}>
          Reset
        </button>
      </div>
    </div>
  );
}

export default RestTimer;