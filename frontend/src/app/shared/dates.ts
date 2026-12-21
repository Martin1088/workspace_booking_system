/**
 * Calendar-day helpers. A day travels in URLs as `YYYY-MM-DD` (local calendar
 * day) and is turned into a `Date` at local noon before it reaches the API:
 * midnight would become the previous day once `toISOString()` converts it to
 * UTC east of Greenwich.
 */

export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon of a `YYYY-MM-DD` key; today for anything unparsable. */
export function fromKey(key: string | null | undefined): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key ?? '');
  if (match) {
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
    if (!isNaN(date.getTime())) return date;
  }
  return atNoon(new Date());
}

export function atNoon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

export function isSameDay(a: Date, b: Date): boolean {
  return dateKey(a) === dateKey(b);
}

/** Monday of the week that contains `date`. */
export function mondayOf(date: Date): Date {
  return addDays(date, -((date.getDay() + 6) % 7));
}

const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

/** "Monday 21 December" */
export function longDay(date: Date): string {
  return LONG.format(date).replace(',', '');
}

/** "21 December" */
export function shortDay(date: Date): string {
  return SHORT.format(date);
}

export const WORKING_DAYS = [
  { num: 1, name: 'Monday' },
  { num: 2, name: 'Tuesday' },
  { num: 3, name: 'Wednesday' },
  { num: 4, name: 'Thursday' },
  { num: 5, name: 'Friday' },
] as const;

/**
 * The dates a weekly booking covers: the chosen weekdays (1 = Monday) of the
 * `weeks` weeks after the week of `from`. The current week is left out, as the
 * booking form always did.
 */
export function weeklyDates(weekdays: number[], weeks: number, from: Date = new Date()): Date[] {
  const monday = mondayOf(atNoon(from));
  const days = [...new Set(weekdays)].filter(d => d >= 1 && d <= 5).sort();
  const dates: Date[] = [];
  for (let week = 1; week <= weeks; week++) {
    for (const day of days) dates.push(addDays(monday, week * 7 + day - 1));
  }
  return dates;
}
