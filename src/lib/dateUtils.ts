export interface DateParts {
  month: number;
  day: number;
  year: number;
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function daysInMonth(month: number, year: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function isRealCalendarDate(parts: DateParts): boolean {
  return (
    Number.isInteger(parts.year) &&
    parts.year >= 1800 &&
    parts.year <= 9999 &&
    Number.isInteger(parts.month) &&
    parts.month >= 1 &&
    parts.month <= 12 &&
    Number.isInteger(parts.day) &&
    parts.day >= 1 &&
    parts.day <= daysInMonth(parts.month, parts.year)
  );
}

export function formatDateParts(parts: DateParts): string {
  return isRealCalendarDate(parts)
    ? `${pad(parts.month)}${pad(parts.day)}${pad(parts.year, 4)}`
    : "";
}

export function parseNormalizedDate(value: string): DateParts | null {
  if (!/^\d{8}$/.test(value)) return null;
  const parts = {
    month: Number(value.slice(0, 2)),
    day: Number(value.slice(2, 4)),
    year: Number(value.slice(4, 8)),
  };
  return isRealCalendarDate(parts) ? parts : null;
}

/**
 * Normalizes common US, day-first (when unambiguous), ISO, and compact dates.
 * Invalid input returns an empty string rather than producing NaN dates.
 */
export function normalizeDateInput(input: unknown): string {
  if (typeof input !== "string" && typeof input !== "number") return "";
  const raw = String(input).trim();
  if (!raw) return "";

  if (/^\d{8}$/.test(raw)) {
    return parseNormalizedDate(raw) ? raw : "";
  }

  const iso = raw.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})$/);
  if (iso) {
    return formatDateParts({
      year: Number(iso[1]),
      month: Number(iso[2]),
      day: Number(iso[3]),
    });
  }

  const separated = raw.match(/^(\d{1,2})\D+(\d{1,2})\D+(\d{4})$/);
  if (!separated) return "";

  const first = Number(separated[1]);
  const second = Number(separated[2]);
  const year = Number(separated[3]);
  const monthFirst = { month: first, day: second, year };
  if (isRealCalendarDate(monthFirst)) return formatDateParts(monthFirst);

  // Inputs such as 13-11-1999 are unambiguously day-first.
  return formatDateParts({ month: second, day: first, year });
}

export function toUTCDate(value: string): Date | null {
  const parts = parseNormalizedDate(value);
  if (!parts) return null;
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

export function fromUTCDate(date: Date): string {
  if (!Number.isFinite(date.getTime())) return "";
  return formatDateParts({
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    year: date.getUTCFullYear(),
  });
}

export function addYears(value: string, years: number): string {
  const parts = parseNormalizedDate(value);
  if (!parts || !Number.isInteger(years)) return "";
  const year = parts.year + years;
  const day = Math.min(parts.day, daysInMonth(parts.month, year));
  return formatDateParts({ ...parts, year, day });
}

export function addMonths(value: string, months: number): string {
  const parts = parseNormalizedDate(value);
  if (!parts || !Number.isInteger(months)) return "";
  const monthIndex = parts.month - 1 + months;
  const year = parts.year + Math.floor(monthIndex / 12);
  const month = ((monthIndex % 12) + 12) % 12 + 1;
  const day = Math.min(parts.day, daysInMonth(month, year));
  return formatDateParts({ month, day, year });
}

export function addDays(value: string, days: number): string {
  const date = toUTCDate(value);
  if (!date || !Number.isInteger(days)) return "";
  date.setUTCDate(date.getUTCDate() + days);
  return fromUTCDate(date);
}

export function compareDates(left: string, right: string): number {
  const a = toUTCDate(left);
  const b = toUTCDate(right);
  if (!a || !b) return Number.NaN;
  return a.getTime() - b.getTime();
}

export function calculateAge(dob: string, onDate: string): number | null {
  const birth = parseNormalizedDate(dob);
  const current = parseNormalizedDate(onDate);
  if (!birth || !current || compareDates(dob, onDate) >= 0) return null;
  let age = current.year - birth.year;
  if (
    current.month < birth.month ||
    (current.month === birth.month && current.day < birth.day)
  ) {
    age -= 1;
  }
  return age;
}

export function birthdayInYear(dob: string, year: number): string {
  const birth = parseNormalizedDate(dob);
  if (!birth) return "";
  return formatDateParts({
    month: birth.month,
    day: Math.min(birth.day, daysInMonth(birth.month, year)),
    year,
  });
}
