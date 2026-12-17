import { normalizeDateInput } from "@/lib/dateUtils";
import type {
  AAMVAElement,
  DriverData,
  PayloadBuildResult,
  StateProfile,
  StateVariant,
  SubfileInfo,
  SubfileType,
  ZSubfileProfile,
} from "@/types";

export const MANDATORY_DL_TAGS = [
  "DCA", "DCB", "DCD", "DBA", "DCS", "DDE", "DAC", "DDF", "DAD", "DDG",
  "DBD", "DBB", "DBC", "DAY", "DAU", "DAG", "DAI", "DAJ", "DAK", "DAQ",
  "DCF", "DCG",
] as const;

export const ELEMENT_DESCRIPTIONS: Record<string, string> = {
  DCA: "Vehicle class",
  DCB: "Restrictions",
  DCD: "Endorsements",
  DBA: "Expiry date",
  DCS: "Family name",
  DDE: "Family name truncation",
  DAC: "First name",
  DDF: "First name truncation",
  DAD: "Middle name",
  DDG: "Middle name truncation",
  DBD: "Issue date",
  DBB: "Date of birth",
  DBC: "Sex",
  DAY: "Eye color",
  DAU: "Height",
  DAW: "Weight in pounds",
  DCE: "Weight range",
  DAZ: "Hair color",
  DAG: "Street address 1",
  DAH: "Street address 2",
  DAI: "City",
  DAJ: "Jurisdiction",
  DAK: "Postal code",
  DAQ: "Customer ID / license number",
  DCF: "Document discriminator",
  DCG: "Country",
  DCU: "Name suffix",
  DCL: "Race / ethnicity",
  DCJ: "Audit information",
  DCK: "Inventory control number",
  DDA: "REAL ID status",
  DDB: "Card revision date",
  DDK: "Organ donor",
  DDL: "Veteran",
  ZIA: "Jurisdiction-specific donor indicator",
  ZVA: "Virginia jurisdiction audit data",
};

const clean = (value: unknown, uppercase = true): string => {
  const normalized = String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^ -~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return uppercase ? normalized.toUpperCase() : normalized;
};

const required = (value: unknown) => clean(value) || "NONE";

export function ensureGeneratedDAQ(data: DriverData, profile: StateProfile): DriverData {
  const dlNumber = clean(data.dlNumber);
  if (dlNumber && dlNumber !== "NONE") return { ...data, dlNumber };
  return { ...data, dlNumber: profile.generateDLNumber(data, profile) };
}

export function normalizeZIP(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 5) return `${digits}0000`;
  return digits.slice(0, 9);
}

export function normalizeHeight(value: string): string {
  const raw = value.trim();
  const feetInches = raw.match(/^(\d)\s*(?:'|FT|-)\s*(\d{1,2})/i);
  const inches = feetInches
    ? Number(feetInches[1]) * 12 + Number(feetInches[2])
    : Number(raw.replace(/\D/g, ""));
  return Number.isInteger(inches) && inches >= 0 && inches <= 999
    ? `${String(inches).padStart(3, "0")} in`
    : "NONE";
}

export function normalizeSex(value: string): string {
  const sex = value.trim().toUpperCase();
  if (["1", "M", "MALE"].includes(sex)) return "1";
  if (["2", "F", "FEMALE"].includes(sex)) return "2";
  return "9";
}

export function truncateName(value: string, maximum = 40) {
  const name = required(value);
  if (new TextEncoder().encode(name).length <= maximum) {
    return { value: name, truncation: "N" };
  }
  let shortened = name.slice(0, maximum);
  while (new TextEncoder().encode(shortened).length > maximum) {
    shortened = shortened.slice(0, -1);
  }
  return { value: shortened, truncation: "T" };
}

function element(
  tag: string,
  value: string,
  mandatory = false,
): AAMVAElement {
  return {
    tag,
    value,
    description: ELEMENT_DESCRIPTIONS[tag] ?? tag,
    mandatory,
  };
}

export function mapToAAMVAElements(
  data: DriverData,
  profile: StateProfile,
  variant: StateVariant,
): AAMVAElement[] {
  data = ensureGeneratedDAQ(data, profile);
  const lastName = truncateName(data.lastName);
  const firstName = truncateName(data.firstName);
  const middleName = truncateName(data.middleName);
  const elements: AAMVAElement[] = [
    element("DCA", required(data.licenseClass), true),
    element("DCB", required(data.restrictions), true),
    element("DCD", required(data.endorsements), true),
    element("DBA", normalizeDateInput(data.expiryDate) || "NONE", true),
    element("DCS", lastName.value, true),
    element("DDE", lastName.truncation, true),
    element("DAC", firstName.value, true),
    element("DDF", firstName.truncation, true),
    element("DAD", middleName.value, true),
    element("DDG", middleName.truncation, true),
    element("DBD", normalizeDateInput(data.issueDate) || "NONE", true),
    element("DBB", normalizeDateInput(data.dob) || "NONE", true),
    element("DBC", normalizeSex(data.sex), true),
    element("DAY", required(data.eyeColor), true),
    element("DAU", normalizeHeight(data.height), true),
  ];

  if (profile.conditionalFields.weight === "lbs" && data.weightLbs.trim()) {
    elements.push(element("DAW", clean(data.weightLbs)));
  }
  if (profile.conditionalFields.weight === "range" && data.weightRange.trim()) {
    elements.push(element("DCE", clean(data.weightRange)));
  }
  if (profile.conditionalFields.hair === "included" && data.hairColor.trim()) {
    elements.push(element("DAZ", clean(data.hairColor)));
  }

  const streetAddress = profile.conditionalFields.streetAddress === "combined"
    ? `${required(data.address)}${data.address2.trim() ? `, ${clean(data.address2)}` : ""}`
    : required(data.address);
  elements.push(element("DAG", streetAddress, true));
  if (profile.conditionalFields.streetAddress === "split" && data.address2.trim()) {
    elements.push(element("DAH", clean(data.address2)));
  }
  elements.push(
    element("DAI", required(data.city), true),
    element("DAJ", profile.code, true),
    element("DAK", normalizeZIP(data.zipCode) || "NONE", true),
    element("DAQ", required(data.dlNumber), true),
    element("DCF", required(data.dd), true),
    element("DCG", "USA", true),
  );

  if (profile.conditionalFields.nameSuffix && data.suffix.trim()) {
    elements.push(element("DCU", clean(data.suffix)));
  }
  if (profile.conditionalFields.race && data.race.trim()) {
    elements.push(element("DCL", clean(data.race)));
  }
  if (profile.conditionalFields.auditInfo && data.auditInfo.trim()) {
    elements.push(element("DCJ", clean(data.auditInfo)));
  }
  if (data.icn.trim()) elements.push(element("DCK", clean(data.icn)));
  elements.push(element("DDA", data.realId ? "F" : "N"));
  if (variant.cardRevisionDate) {
    elements.push(element("DDB", variant.cardRevisionDate));
  }
  if (data.organDonor) elements.push(element("DDK", "1"));
  if (data.veteran) elements.push(element("DDL", "1"));
  return elements;
}

export function formatDataElement(item: AAMVAElement): string {
  return `${item.tag}${clean(item.value)}\n`;
}

function serializeSubfile(type: SubfileType, elements: AAMVAElement[]): string {
  return `${type}${elements.map(formatDataElement).join("")}\r`;
}

const byteLength = (value: string) => new TextEncoder().encode(value).length;
const fourDigits = (value: number) => String(value).padStart(4, "0");

function includeZSubfile(config: ZSubfileProfile, data: DriverData): boolean {
  switch (config.when ?? "always") {
    case "always": return true;
    case "organDonor": return data.organDonor;
    case "veteran": return data.veteran;
    case "auditInfo": return Boolean(data.auditInfo.trim());
  }
}

function mapZSubfileElements(config: ZSubfileProfile, data: DriverData): AAMVAElement[] {
  return config.elements.flatMap((item) => {
    const value = item.value !== undefined
      ? clean(item.value)
      : item.dataField
        ? clean(String(data[item.dataField] ?? ""))
        : "";
    if (item.optional && !value && !item.includeEmpty) return [];
    return [element(item.tag, value)];
  });
}

export function buildAAMVAPayload(
  data: DriverData,
  profile: StateProfile,
  variant: StateVariant = profile.variants[0],
): PayloadBuildResult {
  const dlElements = mapToAAMVAElements(data, profile, variant);
  const bodies: Array<{ type: SubfileType; elements: AAMVAElement[]; body: string }> = [
    { type: "DL", elements: dlElements, body: serializeSubfile("DL", dlElements) },
  ];

  for (const config of profile.conditionalFields.zSubfiles ?? []) {
    if (!includeZSubfile(config, data)) continue;
    const elements = mapZSubfileElements(config, data);
    bodies.push({ type: config.type, elements, body: serializeSubfile(config.type, elements) });
  }

  const header = `@\n\x1E\rANSI ${profile.iin}${variant.aamvaVersion}${variant.jurisdictionVersion}${String(bodies.length).padStart(2, "0")}`;
  if (byteLength(header) !== 21) throw new Error("AAMVA header must be exactly 21 bytes.");

  let offset = byteLength(header) + bodies.length * 10;
  const subfiles: SubfileInfo[] = [];
  const designators = bodies.map((subfile) => {
    const length = byteLength(subfile.body);
    subfiles.push({ type: subfile.type, offset, length });
    const designator = `${subfile.type}${fourDigits(offset)}${fourDigits(length)}`;
    offset += length;
    return designator;
  }).join("");
  const payload = header + designators + bodies.map((item) => item.body).join("");

  if (offset !== byteLength(payload)) {
    throw new Error("AAMVA subfile offsets do not match the payload length.");
  }
  return {
    payload,
    header,
    elements: dlElements,
    subfiles,
    subfileElements: bodies.map(({ type, elements }) => ({ type, elements })),
    variant,
  };
}
