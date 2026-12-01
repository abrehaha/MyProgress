// Dates are handled as local "YYYY-MM-DD" strings so time zones never shift a day.
const pad = (n) => String(n).padStart(2, "0");

export function toDateString(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayString() {
  return toDateString(new Date());
}

export function parseDateString(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s, n) {
  const d = parseDateString(s);
  d.setDate(d.getDate() + n);
  return toDateString(d);
}

export function formatDay(s) {
  return parseDateString(s).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// Monday to Sunday week containing the given date.
export function weekRange(s = todayString()) {
  const d = parseDateString(s);
  const sinceMonday = (d.getDay() + 6) % 7;
  const start = addDays(s, -sinceMonday);
  return { start, end: addDays(start, 6) };
}