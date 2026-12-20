/**
 * Timezone-safe date utilities for Tamil Panchangam.
 * Uses civil calendar tuples (year, month0, day) and converts accurately
 * via Intl.DateTimeFormat for any IANA timezone (default: Asia/Kolkata).
 */

export const DEFAULT_TZ = 'Asia/Kolkata';
const formatterCache = new Map();

function getPartsFormatter(timeZone) {
  let fmt = formatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    });
    formatterCache.set(timeZone, fmt);
  }
  return fmt;
}

const WEEKDAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function dateKey(year, month0, day) {
  const d = new Date(Date.UTC(year, month0, day));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function keyFromDate(date, timeZone = DEFAULT_TZ) {
  const p = zonedDateParts(date, timeZone);
  return `${p.year}-${pad(p.month0 + 1)}-${pad(p.day)}`;
}

/** Parse 'YYYY-MM-DD' into { year, month0, day }. */
export function parseDateKey(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
  if (!m) return null;
  return { year: Number(m[1]), month0: Number(m[2]) - 1, day: Number(m[3]) };
}

/** Return civil date/time parts of an instant in a target IANA timezone. */
export function zonedDateParts(date, timeZone = DEFAULT_TZ) {
  const parts = getPartsFormatter(timeZone).formatToParts(date);
  const out = {};
  for (const part of parts) {
    if (part.type !== 'literal') out[part.type] = part.value;
  }
  const hour = Number(out.hour) % 24;
  return {
    year: Number(out.year),
    month0: Number(out.month) - 1,
    day: Number(out.day),
    hour,
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: WEEKDAY_MAP[out.weekday] ?? date.getUTCDay(),
  };
}

/** Compute timezone UTC offset in ms at the given instant. */
export function tzOffsetMs(date, timeZone = DEFAULT_TZ) {
  const p = zonedDateParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month0, p.day, p.hour, p.minute, p.second);
  const roundedUtc = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - roundedUtc;
}

/** Return the UTC Date corresponding to a local wall-clock time in timeZone. */
export function zonedInstant(year, month0, day, hour = 0, minute = 0, second = 0, timeZone = DEFAULT_TZ) {
  const approx = new Date(Date.UTC(year, month0, day, hour, minute, second));
  const off1 = tzOffsetMs(approx, timeZone);
  const adjusted = new Date(approx.getTime() - off1);
  // Refine once across DST transitions
  const off2 = tzOffsetMs(adjusted, timeZone);
  return off2 === off1 ? adjusted : new Date(approx.getTime() - off2);
}

/** Civil noon Date (local JS Date at 12:00:00) representing a calendar day tuple safely. */
export function localDate(year, month0, day) {
  return new Date(year, month0, day, 12, 0, 0, 0);
}

export function civilTuple(date) {
  return { year: date.getFullYear(), month0: date.getMonth(), day: date.getDate() };
}

export function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12, 0, 0, 0);
}

export function addDaysToKey(str, n) {
  const p = parseDateKey(str);
  if (!p) return str;
  return dateKey(p.year, p.month0, p.day + n);
}

export function daysBetweenKeys(a, b) {
  const pa = parseDateKey(a);
  const pb = parseDateKey(b);
  if (!pa || !pb) return 0;
  return Math.round((Date.UTC(pb.year, pb.month0, pb.day) - Date.UTC(pa.year, pa.month0, pa.day)) / 86400000);
}

export function monthDays(year, month0) {
  return new Date(year, month0 + 1, 0).getDate();
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function key(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDate(date, options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }, locale = 'en-IN') {
  return new Intl.DateTimeFormat(locale, options).format(date);
}

export function formatTime(date, timeZone = DEFAULT_TZ, hour12 = true) {
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12,
  }).format(date);
}

export function formatTimeWithDay(date, refKey, timeZone = DEFAULT_TZ) {
  if (!date || Number.isNaN(date.getTime())) return '—';
  const t = formatTime(date, timeZone);
  const k = keyFromDate(date, timeZone);
  if (!refKey || k === refKey) return t;
  const diff = daysBetweenKeys(refKey, k);
  const p = zonedDateParts(date, timeZone);
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (diff === 1) return `${t} (+1d)`;
  if (diff === -1) return `${t} (-1d)`;
  return `${t} (${p.day} ${shortMonths[p.month0]})`;
}

export function todayInTimezone(timeZone = DEFAULT_TZ) {
  const p = zonedDateParts(new Date(), timeZone);
  return localDate(p.year, p.month0, p.day);
}

export function validateTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function dateInput(date) {
  return key(date);
}
