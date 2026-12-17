import { daysInMonth, formatDateParts, normalizeDateInput } from "@/lib/dateUtils";
import { createRandom } from "@/lib/random";
import {
  calculateDatesFromDOB,
  generateDCF,
  generateDCK,
  generateDLNumber,
} from "@/lib/stateProfiles/generators";
import type { DateCalculationOptions, DriverData, DriverDataField, StateProfile, StateVariant } from "@/types";

export const EMPTY_DRIVER_DATA: DriverData = {
  dlNumber: "",
  lastName: "",
  firstName: "",
  middleName: "",
  suffix: "",
  address: "",
  address2: "",
  city: "",
  zipCode: "",
  licenseClass: "C",
  restrictions: "NONE",
  endorsements: "NONE",
  sex: "1",
  organDonor: false,
  veteran: false,
  dob: "",
  issueDate: "",
  expiryDate: "",
  dd: "",
  icn: "",
  height: "69",
  weightLbs: "",
  weightRange: "5",
  eyeColor: "BRO",
  hairColor: "BRO",
  race: "UN",
  auditInfo: "",
  realId: true,
};

const FIRST_NAMES = ["AVERY", "JORDAN", "MORGAN", "TAYLOR", "CASEY", "RILEY", "CAMERON", "QUINN"];
const LAST_NAMES = ["DOE", "SMITH", "JOHNSON", "GARCIA", "MILLER", "BROWN", "WILSON", "ANDERSON"];
const MIDDLE_NAMES = ["ALEX", "LEE", "MARIE", "JAMES", "SKY", "RENEE"];
const EYE_COLORS = ["BRO", "BLU", "GRN", "HAZ", "GRY"];
const HAIR_COLORS = ["BRO", "BLK", "BLN", "RED", "GRY"];
const RACES = ["AI", "AP", "BK", "HI", "WH", "OT", "UN"];

export function generateSyntheticDriverData(
  profile: StateProfile,
  variant: StateVariant = profile.variants[0],
  seed?: string,
  referenceDate: Date = new Date(),
  options: DateCalculationOptions = {},
): DriverData {
  const random = createRandom(seed ? `${seed}:${variant.id}` : undefined);
  const year = referenceDate.getUTCFullYear() - random.int(22, 65);
  const month = random.int(1, 12);
  const day = random.int(1, daysInMonth(month, year));
  const dob = formatDateParts({ month, day, year });
  const realId = options.realId ?? random.next() > 0.15;
  const dates = calculateDatesFromDOB(dob, profile, referenceDate, { ...options, realId });
  const address = random.pick(profile.addressPool);
  const base: DriverData = {
    ...EMPTY_DRIVER_DATA,
    lastName: random.pick(LAST_NAMES),
    firstName: random.pick(FIRST_NAMES),
    middleName: random.pick(MIDDLE_NAMES),
    suffix: profile.conditionalFields.nameSuffix ? random.pick(["", "JR", "SR", "III"]) : "",
    address: address.street,
    city: address.city,
    zipCode: address.zipCode,
    address2: random.next() > 0.75 ? `UNIT ${random.int(1, 40)}` : "",
    licenseClass: profile.defaultClass,
    restrictions: "NONE",
    endorsements: "NONE",
    sex: random.pick(["1", "2", "9"]),
    organDonor: random.next() > 0.5,
    veteran: random.next() > 0.75,
    dob,
    ...dates,
    height: String(random.int(60, 76)),
    weightLbs: String(random.int(120, 260)),
    weightRange: String(random.int(0, 9)),
    eyeColor: random.pick(EYE_COLORS),
    hairColor: random.pick(HAIR_COLORS),
    race: random.pick(RACES),
    auditInfo: profile.conditionalFields.auditInfo ? `QA-${profile.code}-${random.alphanumeric(8)}` : "",
    realId,
  };

  return {
    ...base,
    dlNumber: generateDLNumber(base, profile, random),
    dd: generateDCF(base, profile, random),
    icn: generateDCK(base, profile, random),
  };
}

export function generateSmartField(
  field: DriverDataField,
  data: DriverData,
  profile: StateProfile,
  variant: StateVariant,
  options: DateCalculationOptions = {},
): Partial<DriverData> {
  if (field === "issueDate") {
    return calculateDatesFromDOB(data.dob, profile, new Date(), { ...options, issueDate: undefined });
  }
  if (field === "expiryDate") {
    return calculateDatesFromDOB(data.dob, profile, new Date(), { ...options, issueDate: normalizeDateInput(data.issueDate) || undefined });
  }
  if (field === "dob") {
    const sample = generateSyntheticDriverData(profile, variant, undefined, new Date(), options);
    return { dob: sample.dob, ...calculateDatesFromDOB(sample.dob, profile, new Date(), options) };
  }
  if (field === "dlNumber") return { dlNumber: generateDLNumber(data, profile) };
  if (field === "dd") return { dd: generateDCF(data, profile) };
  if (field === "icn") return { icn: generateDCK(data, profile) };
  if (field === "address" || field === "city" || field === "zipCode") {
    const address = createRandom().pick(profile.addressPool);
    return { address: address.street, city: address.city, zipCode: address.zipCode };
  }
  if (field === "licenseClass") return { licenseClass: profile.defaultClass };
  if (field === "restrictions" || field === "endorsements") return { [field]: "NONE" };
  if (field === "organDonor" || field === "veteran" || field === "realId") {
    return { [field]: !data[field] };
  }

  const sample = generateSyntheticDriverData(profile, variant);
  return { [field]: sample[field] };
}
