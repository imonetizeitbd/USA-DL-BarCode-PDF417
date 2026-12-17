import { normalizeDateInput } from "@/lib/dateUtils";
import { STATE_LIST } from "@/lib/stateProfiles";
import type { DriverData, StateCode } from "@/types";

export interface OCRIngestResult {
  stateCode?: StateCode;
  variantId?: string;
  data: Partial<DriverData>;
  fieldsRead: number;
}

const tagFieldMap: Record<string, keyof DriverData> = {
  DAQ: "dlNumber",
  DCS: "lastName",
  DAC: "firstName",
  DAD: "middleName",
  DCU: "suffix",
  DAG: "address",
  DAH: "address2",
  DAI: "city",
  DAK: "zipCode",
  DCA: "licenseClass",
  DCB: "restrictions",
  DCD: "endorsements",
  DBB: "dob",
  DBD: "issueDate",
  DBA: "expiryDate",
  DCF: "dd",
  DCK: "icn",
  DAY: "eyeColor",
  DAZ: "hairColor",
  DCL: "race",
  DCJ: "auditInfo",
};

const labeledFields: Array<[RegExp, keyof DriverData]> = [
  [/^DL Number$/i, "dlNumber"],
  [/^Last Name$/i, "lastName"],
  [/^First Name$/i, "firstName"],
  [/^Middle Name$/i, "middleName"],
  [/^(?:Suffix|Name Suffix)$/i, "suffix"],
  [/^(?:Address|Street)$/i, "address"],
  [/^City$/i, "city"],
  [/^(?:ZIP|ZIP Code)$/i, "zipCode"],
  [/^(?:DL Class|Class)$/i, "licenseClass"],
  [/^Restrictions$/i, "restrictions"],
  [/^(?:Endorsement|Endorsements)$/i, "endorsements"],
  [/^(?:DOB|Birth Date)$/i, "dob"],
  [/^Issue Date$/i, "issueDate"],
  [/^(?:Expiry|Expiration|Expiry Date|Expiration Date)$/i, "expiryDate"],
  [/^(?:DD|Document Discriminator)$/i, "dd"],
  [/^(?:ICN|Inventory Control Number)$/i, "icn"],
  [/^Height(?: \(in\.\))?$/i, "height"],
  [/^(?:Weight|Weight \(lb\.\))$/i, "weightLbs"],
  [/^(?:Eye|Eye Color)$/i, "eyeColor"],
  [/^(?:Hair|Hair Color)$/i, "hairColor"],
  [/^Race$/i, "race"],
  [/^Audit Info$/i, "auditInfo"],
];

export function parseOCRInput(input: string): OCRIngestResult {
  const data: Partial<DriverData> = {};
  let stateCode: StateCode | undefined;
  let variantId: string | undefined;

  if (input.includes("ANSI ") && input.startsWith("@")) {
    const iin = input.slice(9, 15);
    const profile = STATE_LIST.find((state) => state.iin === iin);
    stateCode = profile?.code;
    const aamvaVersion = input.slice(15, 17);
    const jurisdictionVersion = input.slice(17, 19);
    variantId = profile?.variants.find(
      (variant) => variant.aamvaVersion === aamvaVersion && variant.jurisdictionVersion === jurisdictionVersion,
    )?.id;

    const tagPattern = new RegExp(`(${Object.keys(tagFieldMap).join("|")})([^\\n\\r]*)`, "g");
    for (const match of input.matchAll(tagPattern)) {
      const tag = match[1];
      const value = match[2].trim();
      const field = tagFieldMap[tag];
      if (!field || !value || value === "NONE") continue;
      if (["dob", "issueDate", "expiryDate"].includes(field)) {
        Object.assign(data, { [field]: normalizeDateInput(value) });
      } else if (field === "zipCode") {
        data.zipCode = value.replace(/\D/g, "").slice(0, 9);
      } else {
        Object.assign(data, { [field]: value });
      }
    }
    const height = input.match(/\bDAU(\d{3}) in/)?.[1];
    if (height) data.height = String(Number(height));
    if (/\bDBC1/.test(input)) data.sex = "1";
    if (/\bDBC2/.test(input)) data.sex = "2";
    if (/\bDBC9/.test(input)) data.sex = "9";
    if (/\bDAW(\d+)/.test(input)) data.weightLbs = input.match(/\bDAW(\d+)/)![1];
    if (/\bDCE(\d)/.test(input)) data.weightRange = input.match(/\bDCE(\d)/)![1];
    data.realId = !/\bDDAN/.test(input);
    data.organDonor = /\bDDK1/.test(input) || /\bZIAORG/.test(input);
    data.veteran = /\bDDL1/.test(input);
  } else {
    for (const line of input.split(/\r?\n/)) {
      const match = line.match(/^\s*([^:]+):\s*(.+?)\s*$/);
      if (!match) continue;
      if (/^State$/i.test(match[1].trim())) {
        const value = match[2].trim().toLowerCase();
        const profile = STATE_LIST.find(
          (state) => state.code.toLowerCase() === value || state.name.toLowerCase() === value,
        );
        stateCode = profile?.code;
        continue;
      }
      const labeled = labeledFields.find(([pattern]) => pattern.test(match[1].trim()));
      if (!labeled) continue;
      const field = labeled[1];
      const value = match[2].trim();
      Object.assign(data, {
        [field]: ["dob", "issueDate", "expiryDate"].includes(field)
          ? normalizeDateInput(value)
          : value,
      });
    }
  }

  return { stateCode, variantId, data, fieldsRead: Object.keys(data).length };
}
