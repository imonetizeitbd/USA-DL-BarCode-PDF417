import { STATE_CODES, type ConditionalFields, type DriverDataField, type StateCode, type StateProfile, type StateSchema } from "@/types";
import {
  calculateDatesFromDOB,
  generateDCF,
  generateDCK,
  generateDLNumber,
} from "@/lib/stateProfiles/generators";
import { STATE_SPECS } from "@/lib/stateProfiles/profiles";
import { STATE_SOURCES } from "@/lib/stateProfiles/sources";

const defaultConditionalFields: ConditionalFields = {
  weight: "range",
  hair: "included",
  streetAddress: "split",
  race: false,
  nameSuffix: false,
  auditInfo: false,
  eye2: false,
  hair2: false,
};

const configurablePattern = (field: string) => ({
  status: "configurable-pattern" as const,
  note: `${field} is synthetic configurable-pattern data; no undocumented official formula is asserted.`,
});

export const STATE_REGISTRY = Object.fromEntries(
  STATE_SPECS.map((spec) => {
    const profile: StateProfile = {
      ...spec,
      variants: spec.variants ?? [
        {
          id: "standard",
          label: "Standard AAMVA profile",
          aamvaVersion: "09",
          jurisdictionVersion: "00",
          cardRevisionDate: "01012020",
        },
      ],
      vehicleClasses: spec.vehicleClasses ?? Array.from(new Set([spec.defaultClass, "A", "B", "C", "D", "M", "R"])),
      conditionalFields: {
        ...defaultConditionalFields,
        ...spec.conditionalFields,
      },
      sources: STATE_SOURCES[spec.code],
      fieldPatterns: {
        DCF: configurablePattern("DCF"),
        DCK: configurablePattern("DCK"),
        Z: configurablePattern("Jurisdiction Z-subfiles"),
      },
      generateDLNumber: (data, currentProfile) => generateDLNumber(data, currentProfile),
      generateDCF: (data, currentProfile) => generateDCF(data, currentProfile),
      generateDCK: (data, currentProfile) => generateDCK(data, currentProfile),
      calculateDatesFromDOB: (dob, currentProfile, referenceDate, options) =>
        calculateDatesFromDOB(dob, currentProfile, referenceDate, options),
    };
    return [spec.code, profile];
  }),
) as Record<StateCode, StateProfile>;

if (STATE_SPECS.length !== 51 || Object.keys(STATE_REGISTRY).length !== 51) {
  throw new Error("The jurisdiction registry must contain exactly 50 states plus DC.");
}

for (const code of STATE_CODES) {
  if (!STATE_REGISTRY[code]) throw new Error(`Missing jurisdiction profile: ${code}`);
}

export function getStateProfile(code: string): StateProfile {
  const profile = STATE_REGISTRY[code.toUpperCase() as StateCode];
  if (!profile) throw new Error(`Unsupported jurisdiction: ${code}`);
  return profile;
}

export function getVariant(profile: StateProfile, variantId?: string) {
  return profile.variants.find((variant) => variant.id === variantId) ?? profile.variants[0];
}

export const REQUIRED_DRIVER_FIELDS: DriverDataField[] = [
  "dlNumber", "lastName", "firstName", "address", "city", "zipCode",
  "licenseClass", "sex", "dob", "issueDate", "expiryDate", "dd",
  "height", "eyeColor",
];

export function toStateSchema(profile: StateProfile): StateSchema {
  return {
    code: profile.code,
    name: profile.name,
    iin: profile.iin,
    variants: profile.variants,
    dlPattern: profile.dlPattern.source,
    dlFlags: profile.dlPattern.flags,
    dlExample: profile.dlExample,
    issueAge: profile.issueAge,
    expiration: profile.expiration,
    defaultClass: profile.defaultClass,
    vehicleClasses: profile.vehicleClasses,
    conditionalFields: profile.conditionalFields,
    addressPool: profile.addressPool,
    sources: profile.sources,
    fieldPatterns: profile.fieldPatterns,
    fields: REQUIRED_DRIVER_FIELDS.map((name) => ({
      name,
      required: true,
      format: ["dob", "issueDate", "expiryDate"].includes(name)
        ? "MMDDYYYY"
        : name === "zipCode"
          ? "5 or 9 digits"
          : name === "dlNumber"
            ? profile.dlPattern.source
            : undefined,
    })),
  };
}

export const STATE_LIST = STATE_CODES.map((code) => STATE_REGISTRY[code]);

export {
  calculateDatesFromDOB,
  describeExpiryRule,
  generateDCF,
  generateDCK,
  generateDLNumber,
  getExpirationTerms,
  resolveExpirationTerm,
  soundex,
} from "@/lib/stateProfiles/generators";
