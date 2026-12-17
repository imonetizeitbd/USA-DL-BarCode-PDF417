import { MANDATORY_DL_TAGS } from "@/lib/aamva/builder";
import {
  compareDates,
  normalizeDateInput,
  parseNormalizedDate,
} from "@/lib/dateUtils";
import type {
  DriverData,
  PayloadBuildResult,
  StateProfile,
  ValidationIssue,
  ValidationResult,
} from "@/types";

const issue = (code: string, message: string): ValidationIssue => ({ code, message });

export function validateDriverData(
  data: DriverData,
  profile: StateProfile,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const requiredFields: Array<[keyof DriverData, string]> = [
    ["dlNumber", "License number"],
    ["lastName", "Last name"],
    ["firstName", "First name"],
    ["address", "Street address"],
    ["city", "City"],
    ["zipCode", "ZIP code"],
    ["licenseClass", "License class"],
    ["dd", "Document discriminator"],
    ["height", "Height"],
    ["eyeColor", "Eye color"],
  ];
  for (const [field, label] of requiredFields) {
    if (!String(data[field]).trim()) {
      issues.push(issue(`required-${String(field)}`, `${label} is required.`));
    }
  }

  const dlNumber = data.dlNumber.trim().toUpperCase();
  if (dlNumber === "NONE") {
    issues.push(issue("daq", "License number (DAQ) cannot be NONE or empty."));
  } else if (dlNumber && !profile.dlPattern.test(dlNumber)) {
    issues.push(issue("daq", `${profile.code} license number does not match ${profile.dlPattern}. Example: ${profile.dlExample}.`));
  }
  if (!data.licenseClass.trim() || data.licenseClass.trim().toUpperCase() === "NONE") {
    issues.push(issue("license-class", "Vehicle class (DCA) cannot be NONE or empty."));
  } else if (!profile.vehicleClasses.includes(data.licenseClass.trim().toUpperCase())) {
    issues.push(issue("license-class", `${profile.code} vehicle class must be one of: ${profile.vehicleClasses.join(", ")}.`));
  }
  if (!/^(?:\d{5}|\d{9})$/.test(data.zipCode.replace(/\D/g, ""))) {
    issues.push(issue("zip", "ZIP code must contain exactly 5 or 9 digits."));
  }
  if (!/^\d{1,3}$/.test(data.height.trim()) || Number(data.height) < 36 || Number(data.height) > 96) {
    issues.push(issue("height", "Height must be a realistic whole number of inches (36–96)."));
  }
  if (!/^[129]$/.test(data.sex)) {
    issues.push(issue("sex", "Sex must use AAMVA code 1, 2, or 9."));
  }
  if (profile.conditionalFields.weight === "lbs" && data.weightLbs && !/^\d{1,3}$/.test(data.weightLbs)) {
    issues.push(issue("weight", "Weight must be entered in whole pounds."));
  }
  if (profile.conditionalFields.weight === "range" && data.weightRange && !/^[0-9]$/.test(data.weightRange)) {
    issues.push(issue("weight-range", "Weight range must be one digit from 0 through 9."));
  }

  const dates = [
    { field: "dob", label: "Birth date" },
    { field: "issueDate", label: "Issue date" },
    { field: "expiryDate", label: "Expiry date" },
  ] as const;
  const normalized: Record<string, string> = {};
  for (const { field, label } of dates) {
    const value = normalizeDateInput(data[field]);
    normalized[field] = value;
    if (!value || !parseNormalizedDate(value)) {
      issues.push(issue(`date-${field}`, `${label} must be a real calendar date in MMDDYYYY format.`));
    }
  }
  if (normalized.dob && normalized.issueDate && compareDates(normalized.dob, normalized.issueDate) >= 0) {
    issues.push(issue("chronology-dob", "Birth date must be earlier than issue date."));
  }
  if (normalized.issueDate && normalized.expiryDate && compareDates(normalized.issueDate, normalized.expiryDate) >= 0) {
    issues.push(issue("chronology-expiry", "Issue date must be earlier than expiry date."));
  }
  return issues;
}

export function validateAAMVAPayload(
  result: PayloadBuildResult,
  data: DriverData,
  profile: StateProfile,
): ValidationResult {
  const issues = validateDriverData(data, profile);
  const { payload, header, subfiles } = result;
  const expectedHeaderPrefix = "@\n\x1E\rANSI ";
  const headerValid = header.length === 21 && payload.startsWith(expectedHeaderPrefix);
  const iinValid = payload.slice(9, 15) === profile.iin;
  if (!headerValid) issues.push(issue("header", "Header is not the exact 21-byte AAMVA structure."));
  if (!iinValid) issues.push(issue("iin", `Header IIN does not match ${profile.iin}.`));

  let offsetsValid = subfiles.length === Number(payload.slice(19, 21));
  let expectedOffset = 21 + subfiles.length * 10;
  for (const [index, subfile] of subfiles.entries()) {
    if (subfile.offset !== expectedOffset) offsetsValid = false;
    const expectedDesignator = `${subfile.type}${String(subfile.offset).padStart(4, "0")}${String(subfile.length).padStart(4, "0")}`;
    if (payload.slice(21 + index * 10, 31 + index * 10) !== expectedDesignator) {
      offsetsValid = false;
    }
    if (payload.slice(subfile.offset, subfile.offset + 2) !== subfile.type) offsetsValid = false;
    if (payload.slice(subfile.offset + subfile.length - 1, subfile.offset + subfile.length) !== "\r") offsetsValid = false;
    expectedOffset += subfile.length;
  }
  if (expectedOffset !== payload.length) offsetsValid = false;
  if (!offsetsValid) issues.push(issue("offsets", "Subfile offsets or lengths do not match exact payload byte positions."));

  const tags = result.elements.map((element) => element.tag);
  const missing = MANDATORY_DL_TAGS.filter((tag) => !tags.includes(tag));
  const mandatoryValid = missing.length === 0 && new Set(tags).size === tags.length;
  if (!mandatoryValid) {
    issues.push(issue("mandatory", `Mandatory DL elements are missing or duplicated${missing.length ? `: ${missing.join(", ")}` : "."}`));
  }
  const daq = result.elements.find((element) => element.tag === "DAQ")?.value.trim();
  if (!daq || daq === "NONE") issues.push(issue("daq", "Encoded DAQ cannot be NONE or empty."));
  if (
    (profile.conditionalFields.weight === "lbs" && tags.includes("DCE")) ||
    (profile.conditionalFields.weight === "range" && tags.includes("DAW")) ||
    (profile.conditionalFields.weight === "hidden" && (tags.includes("DAW") || tags.includes("DCE"))) ||
    (profile.conditionalFields.hair === "omitted" && tags.includes("DAZ")) ||
    (profile.conditionalFields.streetAddress === "combined" && tags.includes("DAH"))
  ) {
    issues.push(issue("conditional-fields", "Encoded optional tags do not match this jurisdiction's field rules."));
  }

  const dateValues = result.elements
    .filter((element) => ["DBA", "DBD", "DBB", "DDB"].includes(element.tag))
    .map((element) => element.value);
  const datesValid = dateValues.every((value) => Boolean(parseNormalizedDate(value)));
  if (!datesValid) issues.push(issue("dates", "All AAMVA date elements must contain valid 8-digit MMDDYYYY dates."));

  return {
    valid: issues.length === 0,
    issues,
    checks: {
      header: headerValid,
      iin: iinValid,
      offsets: offsetsValid,
      dates: datesValid,
      chronology: !issues.some((item) => item.code.startsWith("chronology") || item.code.startsWith("date-")),
      dlNumber: !issues.some((item) => item.code === "daq" || item.code === "required-dlNumber"),
      mandatoryElements: mandatoryValid,
    },
  };
}
