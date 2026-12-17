export const STATE_CODES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL",
  "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME",
  "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH",
  "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI",
  "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI",
  "WY",
] as const;

export type StateCode = (typeof STATE_CODES)[number];
export type AAMVAVersion = "08" | "09" | "10" | "11";
export type JurisdictionVersion = "00" | "01";
export type SubfileType = "DL" | `Z${string}`;
export type PatternStatus = "configurable-pattern";

export interface RuleSource {
  title: string;
  url: string;
  citation?: string;
  verifiedOn?: string;
}

export interface FieldPattern {
  status: PatternStatus;
  note: string;
}

export interface ZSubfileElement {
  tag: string;
  value?: string;
  dataField?: keyof DriverData;
  optional?: boolean;
  includeEmpty?: boolean;
}

export interface ZSubfileProfile {
  type: Exclude<SubfileType, "DL">;
  when?: "always" | "organDonor" | "veteran" | "auditInfo";
  elements: ZSubfileElement[];
  provenance: FieldPattern;
}

export interface StateVariant {
  id: string;
  label: string;
  aamvaVersion: AAMVAVersion;
  jurisdictionVersion: JurisdictionVersion;
  cardRevisionDate: string;
}

export interface SyntheticAddress {
  street: string;
  city: string;
  zipCode: string;
}

export interface ConditionalFields {
  weight: "lbs" | "range" | "hidden";
  hair: "included" | "omitted";
  streetAddress: "split" | "combined";
  race: boolean;
  nameSuffix: boolean;
  auditInfo: boolean;
  eye2: boolean;
  hair2: boolean;
  zSubfiles?: ZSubfileProfile[];
}

export interface DriverData {
  dlNumber: string;
  lastName: string;
  firstName: string;
  middleName: string;
  suffix: string;
  address: string;
  address2: string;
  city: string;
  zipCode: string;
  licenseClass: string;
  restrictions: string;
  endorsements: string;
  sex: string;
  organDonor: boolean;
  veteran: boolean;
  dob: string;
  issueDate: string;
  expiryDate: string;
  dd: string;
  icn: string;
  height: string;
  weightLbs: string;
  weightRange: string;
  eyeColor: string;
  hairColor: string;
  race: string;
  auditInfo: string;
  realId: boolean;
}

export type DriverDataField = keyof DriverData;

export type ExpirationMode =
  | "issue-date"
  | "birthday-in-year"
  | "nth-birthday-after-issue"
  | "birthday-on-or-after-anniversary"
  | "first-birthday-after-anniversary"
  | "nearest-birthday"
  | "day-after-birthday"
  | "day-after-birthday-on-or-after-anniversary";

export interface ExpirationTerm {
  id: string;
  label: string;
  years: number;
  effectiveFrom?: string;
  effectiveUntil?: string;
  minAge?: number;
  maxAge?: number;
  realId?: boolean;
}

export interface Under21ExpirationRule {
  age: 18 | 21;
  offsetDays?: number;
  offsetMonths?: number;
}

export interface AgeExpirationBand {
  minAge: number;
  maxAge?: number;
  years: number;
}

export interface AgeLimitExpirationRule {
  birthdayAge: number;
  afterAge: number;
  years: number;
}

export interface ExpirationProfile {
  mode: ExpirationMode;
  defaultTermId: string;
  terms: ExpirationTerm[];
  under21?: Under21ExpirationRule;
  ageBands?: AgeExpirationBand[];
  ageLimit?: AgeLimitExpirationRule;
  minimumYears?: number;
  maximumYears?: number;
  note?: string;
}

export interface DateCalculationOptions {
  termId?: string;
  realId?: boolean;
  issueDate?: string;
}

export interface StateProfile {
  code: StateCode;
  name: string;
  iin: string;
  variants: StateVariant[];
  dlPattern: RegExp;
  dlExample: string;
  issueAge: number;
  expiration: ExpirationProfile;
  defaultClass: string;
  vehicleClasses: string[];
  conditionalFields: ConditionalFields;
  addressPool: SyntheticAddress[];
  sources: RuleSource[];
  fieldPatterns: {
    DCF: FieldPattern;
    DCK: FieldPattern;
    Z: FieldPattern;
  };
  generateDLNumber: (driverData: DriverData, profile: StateProfile) => string;
  generateDCF: (driverData: DriverData, profile: StateProfile) => string;
  generateDCK: (driverData: DriverData, profile: StateProfile) => string;
  calculateDatesFromDOB: (
    dob: string,
    profile: StateProfile,
    referenceDate?: Date,
    options?: DateCalculationOptions,
  ) => { issueDate: string; expiryDate: string };
}

export interface AAMVAElement {
  tag: string;
  value: string;
  description: string;
  mandatory: boolean;
}

export interface SubfileInfo {
  type: SubfileType;
  offset: number;
  length: number;
}

export interface PayloadBuildResult {
  payload: string;
  header: string;
  elements: AAMVAElement[];
  subfiles: SubfileInfo[];
  subfileElements: Array<{ type: SubfileType; elements: AAMVAElement[] }>;
  variant: StateVariant;
}

export interface ValidationIssue {
  code: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  checks: {
    header: boolean;
    iin: boolean;
    offsets: boolean;
    dates: boolean;
    chronology: boolean;
    dlNumber: boolean;
    mandatoryElements: boolean;
  };
}

export interface StateSchema {
  code: StateCode;
  name: string;
  iin: string;
  variants: StateVariant[];
  dlPattern: string;
  dlFlags: string;
  dlExample: string;
  issueAge: number;
  expiration: ExpirationProfile;
  defaultClass: string;
  vehicleClasses: string[];
  conditionalFields: ConditionalFields;
  addressPool: SyntheticAddress[];
  sources: RuleSource[];
  fieldPatterns: {
    DCF: FieldPattern;
    DCK: FieldPattern;
    Z: FieldPattern;
  };
  fields: Array<{
    name: keyof DriverData;
    required: boolean;
    format?: string;
  }>;
}

export interface BarcodeRequest {
  stateCode: StateCode;
  variantId?: string;
  termId?: string;
  data: DriverData;
  eclevel?: number;
  scale?: number;
}
