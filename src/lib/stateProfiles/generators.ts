import {
  addDays,
  addMonths,
  addYears,
  birthdayInYear,
  calculateAge,
  compareDates,
  fromUTCDate,
  normalizeDateInput,
  parseNormalizedDate,
  toUTCDate,
} from "@/lib/dateUtils";
import { createRandom, type RandomSource } from "@/lib/random";
import type {
  DateCalculationOptions,
  DriverData,
  ExpirationMode,
  ExpirationProfile,
  ExpirationTerm,
  StateProfile,
  StateVariant,
} from "@/types";

const lettersOnly = (value: string) => value.toUpperCase().replace(/[^A-Z]/g, "");
const surnameInitial = (data: DriverData) => lettersOnly(data.lastName)[0] ?? "X";

export function soundex(value: string): string {
  const name = lettersOnly(value);
  if (!name) return "X000";
  const codes: Record<string, string> = {
    B: "1", F: "1", P: "1", V: "1",
    C: "2", G: "2", J: "2", K: "2", Q: "2", S: "2", X: "2", Z: "2",
    D: "3", T: "3",
    L: "4",
    M: "5", N: "5",
    R: "6",
  };
  let result = name[0];
  let previous = codes[name[0]] ?? "";
  for (const character of name.slice(1)) {
    const code = codes[character] ?? "";
    if (code && code !== previous) result += code;
    if (!"HW".includes(character)) previous = code;
    if (result.length === 4) break;
  }
  return result.padEnd(4, "0").slice(0, 4);
}

function dobDerivation(data: DriverData) {
  const dob = normalizeDateInput(data.dob) || "01151990";
  const parts = parseNormalizedDate(dob)!;
  const start = Date.UTC(parts.year, 0, 1);
  const current = Date.UTC(parts.year, parts.month - 1, parts.day);
  const dayOfYear = Math.floor((current - start) / 86400000) + 1;
  return {
    year: String(parts.year).slice(-2),
    dayOfYear: String(dayOfYear).padStart(3, "0"),
  };
}

export function generateDLNumber(
  data: DriverData,
  profile: StateProfile,
  random: RandomSource = createRandom(),
): string {
  const initial = surnameInitial(data);
  const soundexDigits = soundex(data.lastName).slice(1);
  const derived = dobDerivation(data);

  switch (profile.code) {
    case "AL": return random.digits(7);
    case "AK": return random.digits(7);
    case "AZ": return `${initial}${random.digits(8)}`;
    case "AR": return `9${random.digits(8)}`;
    case "CA": return `${initial}${random.digits(7)}`;
    case "CO": return random.digits(9);
    case "CT": return random.digits(9);
    case "DE": return random.digits(7);
    case "DC": return random.digits(7);
    case "FL": return `${initial}${soundexDigits}${derived.year}${derived.dayOfYear}${random.digits(4)}`;
    case "GA": return random.digits(9);
    case "HI": return `${initial}${random.digits(8)}`;
    case "ID": return `${random.letters(2)}${random.digits(6)}${random.letters(1)}`;
    case "IL": return `${initial}${soundexDigits}${derived.year}${derived.dayOfYear}${random.digits(3)}`;
    case "IN": return `${initial}${random.digits(9)}`;
    case "IA": return random.digits(9);
    case "KS": return `${random.letters(1)}${random.digits(1)}${random.letters(1)}${random.digits(1)}${random.letters(1)}`;
    case "KY": return `${initial}${random.digits(8)}`;
    case "LA": return random.digits(9);
    case "ME": return random.digits(7);
    case "MD": return `${initial}${random.digits(12)}`;
    case "MA": return `${initial}${random.digits(8)}`;
    case "MI": return `${initial}${random.digits(10)}`;
    case "MN": return `${initial}${random.digits(12)}`;
    case "MS": return random.digits(9);
    case "MO": return `${initial}${random.digits(8)}`;
    case "MT": return `${initial}${random.digits(8)}`;
    case "NE": return `${initial}${random.digits(7)}`;
    case "NV": return random.digits(10);
    case "NH": return `${random.digits(2)}${random.letters(3)}${random.digits(5)}`;
    case "NJ": return `${initial}${random.digits(14)}`;
    case "NM": return random.digits(9);
    case "NY": return random.digits(9);
    case "NC": return random.digits(12);
    case "ND": return `${random.letters(3)}${random.digits(6)}`;
    case "OH": return `${random.letters(2)}${random.digits(6)}`;
    case "OK": return random.digits(9);
    case "OR": return random.digits(9);
    case "PA": return random.digits(8);
    case "RI": return random.digits(7);
    case "SC": return random.digits(9);
    case "SD": return random.digits(8);
    case "TN": return random.digits(9);
    case "TX": return random.digits(8);
    case "UT": return random.digits(9);
    case "VT": return random.digits(8);
    case "VA": return `${initial}${random.digits(8)}`;
    case "WA": {
      const family = lettersOnly(data.lastName).slice(0, 5).padEnd(5, "X");
      const first = lettersOnly(data.firstName)[0] ?? "X";
      const middle = lettersOnly(data.middleName)[0] ?? "X";
      return `${family}${first}${middle}${random.alphanumeric(5)}`;
    }
    case "WV": return random.digits(7);
    case "WI": return `${initial}${soundexDigits}${derived.year}${derived.dayOfYear}${random.digits(5)}`;
    case "WY": return random.digits(9);
  }
}

const issueParts = (data: DriverData) => {
  const issue = normalizeDateInput(data.issueDate) || "01012020";
  return {
    compact: issue,
    month: issue.slice(0, 2),
    day: issue.slice(2, 4),
    year: issue.slice(4, 8),
    shortYear: issue.slice(6, 8),
  };
};

export function generateDCF(
  data: DriverData,
  profile: StateProfile,
  random: RandomSource = createRandom(),
): string {
  if (profile.code === "AL" && data.dd.trim().toUpperCase() === "NONE") return "NONE";
  const issue = issueParts(data);
  if (profile.code === "CA") {
    return `${issue.month}/${issue.day}/${issue.year}${random.digits(5)}/${random.letters(2)}FD/${random.digits(2)}`;
  }
  return `${issue.compact}${random.alphanumeric(8)}`;
}

export function generateDCK(
  data: DriverData,
  profile: StateProfile,
  random: RandomSource = createRandom(),
): string {
  const issue = issueParts(data);
  if (profile.code === "CA") {
    return `${issue.shortYear}${random.digits(3)}${random.pick(["D", "L"] as const)}0401`;
  }
  return `${issue.compact}${random.digits(4)}`;
}

function birthdayAfterIssue(dob: string, issueDate: string, birthdays: number): string {
  const issueYear = Number(issueDate.slice(4, 8));
  const firstYear = compareDates(birthdayInYear(dob, issueYear), issueDate) > 0
    ? issueYear
    : issueYear + 1;
  return birthdayInYear(dob, firstYear + birthdays - 1);
}

function birthdayNearAnniversary(
  dob: string,
  issueDate: string,
  years: number,
  inclusive: boolean,
): string {
  const anniversary = addYears(issueDate, years);
  const anniversaryYear = Number(anniversary.slice(4, 8));
  let candidate = birthdayInYear(dob, anniversaryYear);
  const comparison = compareDates(candidate, anniversary);
  if (inclusive ? comparison < 0 : comparison <= 0) {
    candidate = birthdayInYear(dob, anniversaryYear + 1);
  }
  return candidate;
}

function nearestBirthday(dob: string, issueDate: string, years: number): string {
  const anniversary = addYears(issueDate, years);
  const year = Number(anniversary.slice(4, 8));
  const anniversaryTime = toUTCDate(anniversary)?.getTime() ?? Number.NaN;
  return [year - 1, year, year + 1]
    .map((candidateYear) => birthdayInYear(dob, candidateYear))
    .reduce((nearest, candidate) => {
      const nearestDistance = Math.abs((toUTCDate(nearest)?.getTime() ?? Number.NaN) - anniversaryTime);
      const candidateDistance = Math.abs((toUTCDate(candidate)?.getTime() ?? Number.NaN) - anniversaryTime);
      return candidateDistance <= nearestDistance ? candidate : nearest;
    });
}

function applyExpirationMode(
  mode: ExpirationMode,
  dob: string,
  issueDate: string,
  years: number,
): string {
  switch (mode) {
    case "issue-date":
      return addYears(issueDate, years);
    case "birthday-in-year":
      return birthdayInYear(dob, Number(issueDate.slice(4, 8)) + years);
    case "nth-birthday-after-issue":
      return birthdayAfterIssue(dob, issueDate, years);
    case "birthday-on-or-after-anniversary":
      return birthdayNearAnniversary(dob, issueDate, years, true);
    case "first-birthday-after-anniversary":
      return birthdayNearAnniversary(dob, issueDate, years, false);
    case "nearest-birthday":
      return nearestBirthday(dob, issueDate, years);
    case "day-after-birthday":
      return addDays(birthdayInYear(dob, Number(issueDate.slice(4, 8)) + years), 1);
    case "day-after-birthday-on-or-after-anniversary":
      return addDays(birthdayNearAnniversary(dob, issueDate, years, true), 1);
  }
}

function applyTermBounds(
  expiryDate: string,
  issueDate: string,
  rule: ExpirationProfile,
): string {
  let result = expiryDate;
  if (rule.minimumYears !== undefined) {
    const minimum = addMonths(issueDate, Math.round(rule.minimumYears * 12));
    let guard = 0;
    while (result && compareDates(result, minimum) < 0 && guard < 20) {
      result = addYears(result, 1);
      guard += 1;
    }
  }
  if (rule.maximumYears !== undefined) {
    const maximum = addMonths(issueDate, Math.round(rule.maximumYears * 12));
    let guard = 0;
    while (result && compareDates(result, maximum) > 0 && guard < 20) {
      result = addYears(result, -1);
      guard += 1;
    }
  }
  return result;
}

export function getExpirationTerms(
  profile: StateProfile,
  dob = "",
  issueDate = "",
  realId = true,
  referenceDate?: Date,
): ExpirationTerm[] {
  const normalizedIssue = normalizeDateInput(issueDate);
  const effectiveDate = normalizedIssue || (referenceDate ? fromUTCDate(referenceDate) : "");
  const age = dob && normalizedIssue ? calculateAge(dob, normalizedIssue) : null;
  const effectiveTerms = profile.expiration.terms.filter((term) => {
    if (effectiveDate && term.effectiveFrom && compareDates(effectiveDate, term.effectiveFrom) < 0) return false;
    if (effectiveDate && term.effectiveUntil && compareDates(effectiveDate, term.effectiveUntil) > 0) return false;
    return term.realId === undefined || term.realId === realId;
  });
  const eligible = effectiveTerms.filter((term) => {
    if (age === null) return true;
    if (term.minAge !== undefined && age < term.minAge) return false;
    if (term.maxAge !== undefined && age > term.maxAge) return false;
    return true;
  });
  return eligible.length ? eligible : effectiveTerms;
}

export function resolveExpirationTerm(
  profile: StateProfile,
  termId?: string,
  dob = "",
  issueDate = "",
  realId = true,
  referenceDate: Date = new Date(),
): ExpirationTerm {
  const available = getExpirationTerms(profile, dob, issueDate, realId, referenceDate);
  return available.find((term) => term.id === termId)
    ?? available.find((term) => term.id === profile.expiration.defaultTermId)
    ?? available[0]
    ?? profile.expiration.terms[0];
}

function describeOffset(days = 0, months = 0): string {
  const offsets = [
    months ? ` + ${months} month${months === 1 ? "" : "s"}` : "",
    days ? ` + ${days} day${days === 1 ? "" : "s"}` : "",
  ];
  return offsets.join("");
}

export function describeExpiryRule(profile: StateProfile): string {
  const rule = profile.expiration;
  if (rule.ageLimit) {
    return `DBA is the ${rule.ageLimit.birthdayAge}th birthday for drivers under ${rule.ageLimit.afterAge} on DBD; at ${rule.ageLimit.afterAge}+ it is DBD + ${rule.ageLimit.years} years. DBD remains independent of DBB.`;
  }
  const mode = {
    "issue-date": "DBD + the selected term (issue-date aligned; DBB month/day is not copied)",
    "birthday-in-year": "DBB month/day in the target year DBD year + the selected term (birthday aligned)",
    "nth-birthday-after-issue": "the selected Nth birthday strictly after DBD (birthday aligned)",
    "birthday-on-or-after-anniversary": "the first birthday on or after the selected DBD anniversary (term to term + 1 year)",
    "first-birthday-after-anniversary": "the first birthday strictly after the selected DBD anniversary (term to term + 1 year)",
    "nearest-birthday": "the birthday nearest the selected DBD anniversary",
    "day-after-birthday": "the day after the birthday in target year DBD year + the selected term",
    "day-after-birthday-on-or-after-anniversary": "the day after the first birthday on or after the selected DBD anniversary",
  }[rule.mode];
  const terms = rule.terms.map((term) => {
    const restrictions = [
      term.effectiveFrom ? `from ${term.effectiveFrom}` : "",
      term.minAge !== undefined ? `age ${term.minAge}+` : "",
      term.maxAge !== undefined ? `through age ${term.maxAge}` : "",
      term.realId !== undefined ? (term.realId ? "REAL ID" : "standard") : "",
    ].filter(Boolean);
    return `${term.label}${restrictions.length ? ` (${restrictions.join(", ")})` : ""}`;
  }).join(" or ");
  const under21 = rule.under21
    ? ` Under ${rule.under21.age}: DBA is the ${rule.under21.age}th birthday${describeOffset(rule.under21.offsetDays, rule.under21.offsetMonths)}.`
    : "";
  const ageBands = rule.ageBands?.length
    ? ` Age-based terms: ${rule.ageBands.map((band) => `${band.minAge}${band.maxAge === undefined ? "+" : `–${band.maxAge}`} = ${band.years} years`).join("; ")}.`
    : "";
  const bounds = rule.minimumYears !== undefined || rule.maximumYears !== undefined
    ? ` Effective duration is constrained to ${rule.minimumYears ?? "the configured minimum"}–${rule.maximumYears ?? "the configured maximum"} years.`
    : "";
  return `DBA uses ${mode}. Available validity: ${terms}.${under21}${ageBands}${bounds}${rule.note ? ` ${rule.note}` : ""}`;
}

export function calculateDatesFromDOB(
  dobInput: string,
  profile: StateProfile,
  referenceDate: Date = new Date(),
  options: DateCalculationOptions = {},
): { issueDate: string; expiryDate: string } {
  const dob = normalizeDateInput(dobInput);
  const reference = fromUTCDate(referenceDate);
  if (!dob || !reference) return { issueDate: "", expiryDate: "" };

  const earliestIssue = addYears(dob, profile.issueAge);
  if (!earliestIssue) return { issueDate: "", expiryDate: "" };
  let issueDate: string;
  if (options.issueDate !== undefined) {
    issueDate = normalizeDateInput(options.issueDate);
    if (!issueDate || compareDates(dob, issueDate) >= 0) {
      return { issueDate: "", expiryDate: "" };
    }
  } else {
    if (compareDates(earliestIssue, reference) > 0) {
      return { issueDate: "", expiryDate: "" };
    }
    // DBD is an independent administrative date, not a DOB anniversary.
    issueDate = addDays(reference, -180);
    if (issueDate.slice(0, 4) === dob.slice(0, 4)) {
      issueDate = addDays(issueDate, -1);
    }
    if (!issueDate || compareDates(issueDate, earliestIssue) < 0) {
      issueDate = earliestIssue;
    }
  }

  const realId = options.realId ?? true;
  const term = resolveExpirationTerm(
    profile,
    options.termId,
    dob,
    issueDate,
    realId,
    referenceDate,
  );
  const age = calculateAge(dob, issueDate);
  const rule = profile.expiration;
  let expiryDate: string;

  if (rule.under21 && age !== null && age < rule.under21.age) {
    const birthday = addYears(dob, rule.under21.age);
    expiryDate = addDays(addMonths(birthday, rule.under21.offsetMonths ?? 0), rule.under21.offsetDays ?? 0);
  } else if (rule.ageLimit && age !== null) {
    expiryDate = age >= rule.ageLimit.afterAge
      ? addYears(issueDate, rule.ageLimit.years)
      : addYears(dob, rule.ageLimit.birthdayAge);
  } else {
    const ageBand = rule.ageBands?.find((band) =>
      age !== null && age >= band.minAge && (band.maxAge === undefined || age <= band.maxAge));
    expiryDate = applyExpirationMode(rule.mode, dob, issueDate, ageBand?.years ?? term.years);
    expiryDate = applyTermBounds(expiryDate, issueDate, rule);
  }

  // A configuration must never emit an impossible chronology.
  let guard = 0;
  while (expiryDate && compareDates(expiryDate, issueDate) <= 0 && guard < 100) {
    expiryDate = addYears(expiryDate, 1);
    guard += 1;
  }
  if (!expiryDate || compareDates(expiryDate, issueDate) <= 0) {
    return { issueDate: "", expiryDate: "" };
  }
  return { issueDate, expiryDate };
}

export function resolveVariant(
  profile: StateProfile,
  variantOrId?: StateVariant | string,
): StateVariant {
  if (typeof variantOrId === "object") return variantOrId;
  return (
    profile.variants.find((variant) => variant.id === variantOrId) ??
    profile.variants[0]
  );
}
