"use client";

import { Play } from "lucide-react";
import { DateInput, FieldInput, SelectInput } from "@/components/FormControls";
import { validateDriverData } from "@/lib/aamva/validator";
import { describeExpiryRule, getExpirationTerms, getStateProfile, getVariant } from "@/lib/stateProfiles";
import { usePDF417Store } from "@/store/usePDF417Store";
import type { DriverDataField } from "@/types";

const yesNo = [{ value: "false", label: "No" }, { value: "true", label: "Yes" }];
const sexOptions = [{ value: "1", label: "1 — Male" }, { value: "2", label: "2 — Female" }, { value: "9", label: "9 — Not specified / X" }];
const eyeOptions = Object.entries({ BRO: "Brown", BLU: "Blue", GRN: "Green", HAZ: "Hazel", GRY: "Gray", BLK: "Black", MAR: "Maroon", PNK: "Pink", DIC: "Dichromatic", UNK: "Unknown" }).map(([value, label]) => ({ value, label: `${value} — ${label}` }));
const hairOptions = Object.entries({ BRO: "Brown", BLK: "Black", BLN: "Blond", RED: "Red", GRY: "Gray", WHI: "White", SDY: "Sandy", BAL: "Bald", UNK: "Unknown" }).map(([value, label]) => ({ value, label: `${value} — ${label}` }));
const raceOptions = Object.entries({ AI: "American Indian / Alaska Native", AP: "Asian / Pacific Islander", BK: "Black", HI: "Hispanic", WH: "White", OT: "Other", UN: "Unknown" }).map(([value, label]) => ({ value, label: `${value} — ${label}` }));
const classLabels: Record<string, string> = { A: "Commercial A", B: "Commercial B", C: "Class C", D: "Class D", E: "Class E", M: "Motorcycle", R: "Regular" };
const issueFields: Partial<Record<DriverDataField, string[]>> = {
  dlNumber: ["required-dlNumber", "daq"],
  lastName: ["required-lastName"],
  firstName: ["required-firstName"],
  address: ["required-address"],
  city: ["required-city"],
  zipCode: ["required-zipCode", "zip"],
  licenseClass: ["required-licenseClass", "license-class"],
  sex: ["sex"],
  dob: ["date-dob"],
  issueDate: ["date-issueDate", "chronology-dob"],
  expiryDate: ["date-expiryDate", "chronology-expiry"],
  dd: ["required-dd"],
  height: ["required-height", "height"],
  weightLbs: ["weight"],
  weightRange: ["weight-range"],
  eyeColor: ["required-eyeColor"],
};

export default function DriverForm() {
  const stateCode = usePDF417Store((state) => state.stateCode);
  const variantId = usePDF417Store((state) => state.variantId);
  const termId = usePDF417Store((state) => state.termId);
  const data = usePDF417Store((state) => state.data);
  const submittedValidation = usePDF417Store((state) => state.validation);
  const updateField = usePDF417Store((state) => state.updateField);
  const normalizeDateField = usePDF417Store((state) => state.normalizeDateField);
  const generateField = usePDF417Store((state) => state.generateField);
  const setTerm = usePDF417Store((state) => state.setTerm);
  const createBarcode = usePDF417Store((state) => state.createBarcode);
  const profile = getStateProfile(stateCode);
  const variant = getVariant(profile, variantId);
  const expirationTerms = getExpirationTerms(profile, data.dob, data.issueDate, data.realId);
  const expiryRuleDescription = describeExpiryRule(profile);
  const liveIssues = validateDriverData(data, profile);
  const update = (field: DriverDataField) => (value: string) => updateField(field, value);
  const generate = (field: DriverDataField) => () => generateField(field);
  const errorFor = (field: DriverDataField) => {
    const codes = issueFields[field] ?? [];
    const found = (submittedValidation?.issues ?? liveIssues).find((item) => codes.includes(item.code));
    if (!found) return undefined;
    const hasValue = String(data[field]).trim().length > 0;
    if (!submittedValidation && !hasValue && !found.code.startsWith("chronology")) return undefined;
    return found.message;
  };
  const validFor = (field: DriverDataField) => String(data[field]).trim().length > 0 && !errorFor(field);
  const heightNumber = Number(data.height);
  const centimeters = Number.isFinite(heightNumber) && heightNumber > 0 ? Math.round(heightNumber * 2.54) : null;
  const showSuffix = profile.conditionalFields.nameSuffix;
  const dateHelp = "Use MMDDYYYY or a normal date such as 11/12/1999. Real months, days, and leap years are checked.";

  return (
    <form
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        createBarcode();
      }}
      aria-label="Step 2: synthetic driver license details"
    >
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-teal-600">Step 2</p>
          <h2 className="mt-0.5 font-bold text-slate-950">Fill or auto-fill details</h2>
          <p className="mt-1 text-xs text-slate-500">Fastest route: choose <strong>Auto-Fill All</strong> above, review, then create. Hover any ⓘ for a plain-English explanation.</p>
        </div>
        <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-inset ring-amber-200">QA test record</span>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 xl:grid-cols-12">
          <div className="xl:col-span-3"><FieldInput id="dlNumber" label="DL number (DAQ)" value={data.dlNumber} onChange={update("dlNumber")} onGenerate={generate("dlNumber")} placeholder={profile.dlExample} error={errorFor("dlNumber")} valid={validFor("dlNumber")} info={`State-formatted synthetic license number. ${profile.code} example: ${profile.dlExample}. The sparkles button generates a matching value using the current name and birth date.`} /></div>
          <div className="xl:col-span-3"><FieldInput id="lastName" label="Last name (DCS)" value={data.lastName} onChange={update("lastName")} onGenerate={generate("lastName")} placeholder="DOE" error={errorFor("lastName")} valid={validFor("lastName")} info="Synthetic family/surname. Long names are truncated to AAMVA limits and DDE records the truncation." /></div>
          <div className="xl:col-span-2"><FieldInput id="firstName" label="First name (DAC)" value={data.firstName} onChange={update("firstName")} onGenerate={generate("firstName")} placeholder="JORDAN" error={errorFor("firstName")} valid={validFor("firstName")} info="Synthetic given name. DDF records whether AAMVA truncation was applied." /></div>
          <div className="xl:col-span-2"><FieldInput id="middleName" label="Middle name (DAD)" value={data.middleName} onChange={update("middleName")} onGenerate={generate("middleName")} placeholder="NONE" info="Optional synthetic middle name. Leave blank to encode NONE; DDG records truncation." /></div>
          {showSuffix && <div className="xl:col-span-2"><FieldInput id="suffix" label="Suffix (DCU)" value={data.suffix} onChange={update("suffix")} onGenerate={generate("suffix")} placeholder="JR" info="Optional name suffix such as JR, SR, or III, encoded as DCU for this jurisdiction." /></div>}
        </div>

        <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 xl:grid-cols-12">
          <div className="sm:col-span-2 xl:col-span-4"><FieldInput id="address" label="Address (DAG)" value={data.address} onChange={update("address")} onGenerate={generate("address")} placeholder="120 DEXTER AVE" error={errorFor("address")} valid={validFor("address")} info="Synthetic in-state street address. Generating it also selects a matching city and ZIP+4." /></div>
          <div className="xl:col-span-2"><FieldInput id="city" label="City (DAI)" value={data.city} onChange={update("city")} onGenerate={generate("city")} placeholder="MONTGOMERY" error={errorFor("city")} valid={validFor("city")} info="City for the synthetic mailing address." /></div>
          <div className="xl:col-span-2"><FieldInput id="zipCode" label="ZIP code (DAK)" value={data.zipCode} onChange={update("zipCode")} onGenerate={generate("zipCode")} placeholder="361041234" inputMode="numeric" maxLength={10} error={errorFor("zipCode")} valid={validFor("zipCode")} info="Enter 5 or 9 digits. A 5-digit ZIP is padded with 0000 to make the AAMVA 9-digit DAK value." /></div>
          <div className="xl:col-span-1"><SelectInput id="licenseClass" label="Class (DCA)" value={data.licenseClass} onChange={update("licenseClass")} onGenerate={generate("licenseClass")} options={profile.vehicleClasses.map((value) => ({ value, label: classLabels[value] ? `${value} — ${classLabels[value]}` : value }))} error={errorFor("licenseClass")} info={`Vehicle class encoded in DCA. ${profile.code} configured classes: ${profile.vehicleClasses.join(", ")}.`} /></div>
          <div className="xl:col-span-1"><SelectInput id="sex" label="Sex (DBC)" value={data.sex} onChange={update("sex")} options={sexOptions} error={errorFor("sex")} info="AAMVA sex code: 1 male, 2 female, or 9 not specified/X." /></div>
          <div className="xl:col-span-1"><SelectInput id="organDonor" label="Donor (DDK)" value={String(data.organDonor)} onChange={(value) => updateField("organDonor", value === "true")} options={yesNo} info="Organ donor indicator. Yes encodes DDK=1; Illinois also adds a ZI subfile with ZIA=ORG." /></div>
          <div className="xl:col-span-1"><SelectInput id="veteran" label="Veteran (DDL)" value={String(data.veteran)} onChange={(value) => updateField("veteran", value === "true")} options={yesNo} info="Veteran indicator. Yes encodes DDL=1; No omits the optional element." /></div>
        </div>

        <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 xl:grid-cols-12">
          {profile.conditionalFields.streetAddress === "split" && <div className="xl:col-span-2"><FieldInput id="address2" label="Address 2 (DAH)" value={data.address2} onChange={update("address2")} placeholder="UNIT 4" info="Optional apartment/unit line, included only when populated." /></div>}
          <div className="xl:col-span-2"><DateInput id="dob" label="Birth date (DBB)" value={data.dob} onChange={update("dob")} onGenerate={generate("dob")} onNormalize={() => normalizeDateField("dob")} error={errorFor("dob")} valid={validFor("dob")} info={`${dateHelp} Issue and expiry can be calculated from this birth date.`} /></div>
          <div className="xl:col-span-2"><DateInput id="issueDate" label="Issue date (DBD)" value={data.issueDate} onChange={update("issueDate")} onGenerate={generate("issueDate")} onNormalize={() => normalizeDateField("issueDate")} error={errorFor("issueDate")} valid={validFor("issueDate")} info={`${dateHelp} DBD is an independent issue date and is not forced to match DBB month/day. The generator keeps DBD on or after the earliest legal issue age, on or before the reference date, and earlier than DBA.`} /></div>
          <div className="xl:col-span-2"><DateInput id="expiryDate" label="Expiry date (DBA)" value={data.expiryDate} onChange={update("expiryDate")} onGenerate={generate("expiryDate")} onNormalize={() => normalizeDateField("expiryDate")} error={errorFor("expiryDate")} valid={validFor("expiryDate")} info={`${dateHelp} ${expiryRuleDescription} Chronology is always DBB < DBD < DBA.`} /></div>
          <div className="xl:col-span-2"><SelectInput id="validityTerm" label="Validity term" value={termId} onChange={setTerm} options={expirationTerms.map((term) => ({ value: term.id, label: term.label }))} info="Select an eligible validity term. DBA is recalculated from DBB, DBD, the jurisdiction expiration mode, and any under-21 or senior adjustment." /></div>
          <div className="xl:col-span-2"><FieldInput id="dd" label="DD (DCF)" value={data.dd} onChange={update("dd")} onGenerate={generate("dd")} placeholder={stateCode === "AL" ? "NONE or generated DD" : "Document tracker"} error={errorFor("dd")} valid={validFor("dd")} info={`${stateCode === "CA" ? "Document Discriminator: a unique synthetic document tracker. California uses MM/DD/YYYY#####/AAFD/##." : "Document Discriminator: a unique synthetic document tracker. Alabama also supports NONE."} ${profile.fieldPatterns.DCF.note}`} /></div>
          <div className="xl:col-span-2"><FieldInput id="icn" label="ICN (DCK)" value={data.icn} onChange={update("icn")} onGenerate={generate("icn")} placeholder={stateCode === "CA" ? "YY###D0401" : "Inventory / batch code"} info={`${stateCode === "CA" ? "Inventory Control Number for synthetic card inventory/batch tracking. California pattern: YY###[DL]0401." : "Inventory Control Number: a synthetic card inventory or batch tracking code."} ${profile.fieldPatterns.DCK.note}`} /></div>
          <div className="rounded-lg border border-teal-100 bg-teal-50/70 px-3 py-2 text-[11px] leading-4 text-teal-900 sm:col-span-2 xl:col-span-12">
            <strong>Date rule:</strong> DBD stays independent of DOB month/day and must satisfy DOB &lt; DBD &lt; DBA. {expiryRuleDescription}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 xl:grid-cols-12">
          <div className="xl:col-span-3"><FieldInput id="restrictions" label="Restrictions (DCB)" value={data.restrictions} onChange={update("restrictions")} onGenerate={generate("restrictions")} placeholder="NONE" info="Driving limits such as corrective-lens restrictions. Use NONE when there are no restrictions." /></div>
          <div className="xl:col-span-3"><FieldInput id="endorsements" label="Endorsements (DCD)" value={data.endorsements} onChange={update("endorsements")} onGenerate={generate("endorsements")} placeholder="NONE" info="Additional driving permissions. Use NONE when there are no endorsements." /></div>
          <div className="xl:col-span-2">
            <FieldInput id="height" label="Height (DAU)" value={data.height} onChange={update("height")} onGenerate={generate("height")} placeholder="69" inputMode="numeric" maxLength={3} error={errorFor("height")} valid={validFor("height")} info="Height in whole inches. For example, 69 becomes 069 in in the barcode." />
            <p className="mt-1 text-[11px] font-medium text-slate-400">≈ {centimeters ?? "—"} cm</p>
          </div>
          <div className="xl:col-span-2"><SelectInput id="realId" label="REAL ID (DDA)" value={String(data.realId)} onChange={(value) => updateField("realId", value === "true")} options={[{ value: "true", label: "Yes — F" }, { value: "false", label: "No — N" }]} info="Whether this synthetic card is marked REAL ID compliant: Yes encodes F and No encodes N." /></div>
          <div className="xl:col-span-2"><SelectInput id="eyeColor" label="Eye (DAY)" value={data.eyeColor} onChange={update("eyeColor")} onGenerate={generate("eyeColor")} options={eyeOptions} error={errorFor("eyeColor")} info="Eye color using readable ANSI D-20 three-letter codes, such as BRO for Brown." /></div>
        </div>

        <div className="grid grid-cols-1 gap-x-3 gap-y-4 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-12">
          {profile.conditionalFields.weight === "lbs" && <div className="xl:col-span-2"><FieldInput id="weightLbs" label="Weight lb. (DAW)" value={data.weightLbs} onChange={update("weightLbs")} onGenerate={generate("weightLbs")} placeholder="175" inputMode="numeric" maxLength={3} error={errorFor("weightLbs")} valid={validFor("weightLbs")} info="Weight in whole pounds, encoded as DAW for this jurisdiction." /></div>}
          {profile.conditionalFields.weight === "range" && <div className="xl:col-span-2"><SelectInput id="weightRange" label="Weight range (DCE)" value={data.weightRange} onChange={update("weightRange")} onGenerate={generate("weightRange")} options={Array.from({ length: 10 }, (_, value) => ({ value: String(value), label: `${value} — AAMVA range ${value}` }))} error={errorFor("weightRange")} info="AAMVA weight range code from 0 through 9, used instead of an exact pound value." /></div>}
          {profile.conditionalFields.hair === "included" && <div className="xl:col-span-2"><SelectInput id="hairColor" label="Hair (DAZ)" value={data.hairColor} onChange={update("hairColor")} onGenerate={generate("hairColor")} options={hairOptions} info="Hair color using readable ANSI D-20 codes, such as BLK for Black and BLN for Blond." /></div>}
          {profile.conditionalFields.race && <div className="xl:col-span-2"><SelectInput id="race" label="Race (DCL)" value={data.race} onChange={update("race")} onGenerate={generate("race")} options={raceOptions} info="Race/ethnicity using readable ANSI D-20 two-letter codes, encoded as DCL for this jurisdiction." /></div>}
          {profile.conditionalFields.auditInfo && <div className="xl:col-span-4"><FieldInput id="auditInfo" label="Audit info (DCJ)" value={data.auditInfo} onChange={update("auditInfo")} onGenerate={generate("auditInfo")} placeholder="Synthetic jurisdiction audit data" info={profile.conditionalFields.zSubfiles?.some((subfile) => subfile.type === "ZV") ? "Jurisdiction audit text. Virginia also places it in ZVA in a second ZV subfile." : "Jurisdiction-specific synthetic audit information encoded as DCJ."} /></div>}
          <div className="flex items-end xl:col-span-2">
            <div className="w-full rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-4 text-slate-500" title="Card Revision Date: identifies the card design revision used by this synthetic record.">Card revision (DDB)<br /><span className="font-mono font-semibold text-slate-700">{variant.cardRevisionDate}</span></div>
          </div>
        </div>
      </div>

      <div className="mt-7 flex flex-col items-center gap-2">
        <button type="submit" className="inline-flex h-12 min-w-56 items-center justify-center gap-2 rounded-xl bg-teal-600 px-8 text-sm font-bold text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-200 active:translate-y-px">
          <Play size={17} fill="currentColor" aria-hidden="true" />
          Create Barcode
        </button>
        <p className="text-[11px] text-slate-400">Step 3: preview, validate, inspect, and download</p>
      </div>
    </form>
  );
}
