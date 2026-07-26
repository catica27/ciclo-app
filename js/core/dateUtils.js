// Utilidades de fecha. Trabajamos siempre con strings "YYYY-MM-DD" en horario local
// para evitar desfases de zona horaria al hacer aritmética de días.

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(iso, days) {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function diffDays(isoStart, isoEnd) {
  const a = parseISODate(isoStart);
  const b = parseISODate(isoEnd);
  return Math.round((b - a) / 86400000);
}

export function isBefore(isoA, isoB) {
  return isoA < isoB;
}

export function formatHuman(iso, options = { day: "numeric", month: "long", year: "numeric" }) {
  return parseISODate(iso).toLocaleDateString("es-ES", options);
}

export function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}
