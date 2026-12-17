import assert from "node:assert/strict";
import { toBuffer, type RenderOptions } from "bwip-js/node";
import { toSVG } from "bwip-js/browser";
import sharp from "sharp";
import {
  BinaryBitmap,
  HybridBinarizer,
  PDF417Reader,
  RGBLuminanceSource,
} from "@zxing/library";
import { buildAAMVAPayload, ensureGeneratedDAQ, MANDATORY_DL_TAGS } from "@/lib/aamva/builder";
import { validateAAMVAPayload, validateDriverData } from "@/lib/aamva/validator";
import { compareDates, normalizeDateInput } from "@/lib/dateUtils";
import { generateSyntheticDriverData } from "@/lib/sampleData";
import {
  calculateDatesFromDOB,
  STATE_LIST,
  STATE_REGISTRY,
  toStateSchema,
} from "@/lib/stateProfiles";
import { GET as getStates } from "@/app/api/states/route";
import { POST as postBarcode } from "@/app/api/barcode/route";
import type { DateCalculationOptions, StateCode, StateProfile } from "@/types";

const bytes = (value: string) => new TextEncoder().encode(value).length;

async function decodePDF417(png: Buffer): Promise<string> {
  const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
  const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  const source = new RGBLuminanceSource(pixels, info.width, info.height);
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));
  return new PDF417Reader().decode(bitmap).getText();
}

function verifyDateRules() {
  const referenceDate = new Date(Date.UTC(2026, 5, 15));
  let assertions = 0;
  const check = (
    code: StateCode,
    dob: string,
    expectedIssue: string,
    expectedExpiry: string,
    options: DateCalculationOptions = {},
  ) => {
    const dates = calculateDatesFromDOB(dob, STATE_REGISTRY[code], referenceDate, options);
    assert.deepEqual(dates, { issueDate: expectedIssue, expiryDate: expectedExpiry }, `${code} ${dob}`);
    assert.ok(compareDates(dob, dates.issueDate) < 0, `${code} DBB < DBD`);
    assert.ok(compareDates(dates.issueDate, "06152026") <= 0, `${code} DBD <= referenceDate`);
    assert.ok(compareDates(dates.issueDate, dates.expiryDate) < 0, `${code} DBD < DBA`);
    assertions += 1;
  };

  check("CA", "03211997", "12172025", "03212030");
  check("OR", "03211997", "12172025", "03212033");
  check("TX", "03211997", "12172025", "03212033");
  check("WA", "03211997", "12172025", "03212033");
  check("WA", "03211997", "12172025", "03212031", { termId: "6y" });
  check("WI", "03211997", "12172025", "12172033");
  check("AL", "03211997", "12172025", "12172029");
  check("TN", "03211997", "12172025", "12172033");
  check("LA", "03211997", "12172025", "03212032");
  check("PA", "03211997", "12172025", "03222030");
  check("AZ", "03211997", "12172025", "03212062");
  check("AZ", "03211966", "12172025", "03212031");
  check("AZ", "03211965", "12172025", "12172030");
  check("FL", "03211946", "12172025", "03212034");
  check("FL", "03211945", "12172025", "03212032");
  check("MN", "03212005", "12172025", "03212026");
  check("MN", "03212004", "12172025", "03212029");
  check("MO", "03212005", "12172025", "03212028");
  check("MO", "03211956", "12172025", "03212031");
  check("MO", "03211955", "12172025", "03212028");
  check("VA", "03211951", "12172025", "03212033");
  check("VA", "03211950", "12172025", "03212030");
  check("AK", "03212005", "12172025", "06192026");
  check("IL", "03212005", "12172025", "06212026");
  check("IN", "03212005", "12172025", "04202026");
  check("TX", "03212010", "03212026", "03212028");
  check("CA", "02292000", "12172025", "02282030");

  const leapProfile: StateProfile = {
    ...STATE_REGISTRY.CA,
    expiration: {
      ...STATE_REGISTRY.CA.expiration,
      defaultTermId: "7y",
      terms: [{ id: "7y", label: "7 years", years: 7 }],
    },
  };
  assert.deepEqual(
    calculateDatesFromDOB("02292000", leapProfile, referenceDate),
    { issueDate: "12172025", expiryDate: "02292032" },
  );
  const independent = calculateDatesFromDOB("03211997", STATE_REGISTRY.CA, referenceDate);
  assert.notEqual(independent.issueDate.slice(0, 4), "0321", "DBD must not be forced to DOB MMDD");
  check("CA", "03212010", "03212026", "03212031");
  assert.deepEqual(
    calculateDatesFromDOB("06202010", STATE_REGISTRY.CA, referenceDate),
    { issueDate: "", expiryDate: "" },
    "No valid issue date exists before the earliest issue age",
  );
  return assertions + 4;
}

function verifySpecialCases() {
  const profile = STATE_REGISTRY.CA;
  const data = generateSyntheticDriverData(
    profile,
    profile.variants[0],
    "special-cases",
    new Date(Date.UTC(2026, 5, 15)),
  );
  for (const dlNumber of ["", "NONE", " none "]) {
    const repaired = ensureGeneratedDAQ({ ...data, dlNumber }, profile);
    assert.ok(repaired.dlNumber && repaired.dlNumber !== "NONE");
    assert.match(repaired.dlNumber, profile.dlPattern);
    const result = buildAAMVAPayload({ ...data, dlNumber }, profile);
    assert.match(result.elements.find((element) => element.tag === "DAQ")?.value ?? "", profile.dlPattern);
  }
  assert.ok(validateDriverData({ ...data, dlNumber: "NONE" }, profile).some((item) => item.code === "daq"));
  assert.ok(validateDriverData({ ...data, dlNumber: "" }, profile).some((item) => item.code === "required-dlNumber"));
  assert.ok(validateDriverData({ ...data, expiryDate: data.issueDate }, profile).some((item) => item.code === "chronology-expiry"));

  const conditionalProfile: StateProfile = {
    ...profile,
    conditionalFields: {
      ...profile.conditionalFields,
      weight: "hidden",
      hair: "omitted",
      streetAddress: "combined",
    },
  };
  const conditional = buildAAMVAPayload({ ...data, address2: "UNIT 4" }, conditionalProfile);
  const conditionalTags = conditional.elements.map((element) => element.tag);
  for (const tag of ["DAW", "DCE", "DAZ", "DAH"]) assert.ok(!conditionalTags.includes(tag));
  assert.match(conditional.elements.find((element) => element.tag === "DAG")?.value ?? "", /UNIT 4/);
  assert.ok(validateAAMVAPayload(conditional, data, conditionalProfile).valid);

  const zProfile: StateProfile = {
    ...STATE_REGISTRY.IL,
    conditionalFields: {
      ...STATE_REGISTRY.IL.conditionalFields,
      zSubfiles: [{
        type: "ZM",
        when: "always",
        elements: [
          { tag: "ZMA", value: "" },
          { tag: "ZMB", dataField: "middleName", optional: true },
          { tag: "ZMC", dataField: "auditInfo", optional: true, includeEmpty: true },
        ],
        provenance: { status: "configurable-pattern", note: "Verification fixture." },
      }],
    },
  };
  const zData = generateSyntheticDriverData(
    zProfile,
    zProfile.variants[0],
    "z-subfile-verification",
    new Date(Date.UTC(2026, 5, 15)),
  );
  zData.middleName = "";
  zData.auditInfo = "";
  const zResult = buildAAMVAPayload(zData, zProfile);
  assert.equal(zResult.header.slice(19, 21), "02");
  assert.equal(zResult.subfiles[1].type, "ZM");
  const zBody = zResult.payload.slice(zResult.subfiles[1].offset);
  assert.equal(zBody, "ZMZMA\nZMC\n\r");
  assert.equal(zResult.subfileElements[1].elements.length, 2);
  assert.ok(validateAAMVAPayload(zResult, zData, zProfile).valid);

  const longNameData = { ...data, lastName: "A".repeat(80), firstName: "B".repeat(80), middleName: "C".repeat(80) };
  const truncated = buildAAMVAPayload(longNameData, profile);
  for (const tag of ["DDE", "DDF", "DDG"]) {
    assert.equal(truncated.elements.find((element) => element.tag === tag)?.value, "T");
  }
}

async function verifyApis() {
  const statesResponse = await getStates();
  assert.equal(statesResponse.status, 200);
  const states = await statesResponse.json() as { count: number; jurisdictions: Array<ReturnType<typeof toStateSchema>> };
  assert.equal(states.count, 51);
  assert.equal(states.jurisdictions.length, 51);
  assert.ok(states.jurisdictions.every((item) => item.expiration.terms.length > 0));
  assert.ok(states.jurisdictions.every((item) => item.sources.length > 0));
  assert.ok(states.jurisdictions.every((item) => item.fieldPatterns.DCF.status === "configurable-pattern"));
  assert.ok(states.jurisdictions.find((item) => item.code === "WA")?.expiration.terms.some((term) => term.id === "6y"));
  assert.ok(states.jurisdictions.find((item) => item.code === "MS")?.vehicleClasses.includes("R"));

  const profile = STATE_REGISTRY.WA;
  const data = generateSyntheticDriverData(
    profile,
    profile.variants[0],
    "api-verification",
    new Date(Date.UTC(2026, 5, 15)),
  );
  data.dlNumber = "NONE";
  const response = await postBarcode(new Request("http://localhost/api/barcode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stateCode: "WA", variantId: profile.variants[0].id, termId: "6y", data, eclevel: 5, scale: 2 }),
  }));
  assert.equal(response.status, 200);
  const barcode = await response.json() as {
    payload: string;
    pngBase64: string;
    term: { id: string };
    data: { dlNumber: string };
  };
  assert.equal(barcode.term.id, "6y");
  assert.match(barcode.data.dlNumber, profile.dlPattern);
  assert.notEqual(barcode.data.dlNumber, "NONE");
  assert.equal(await decodePDF417(Buffer.from(barcode.pngBase64, "base64")), barcode.payload);

  const invalidTerm = await postBarcode(new Request("http://localhost/api/barcode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stateCode: "WA", termId: "not-a-term", data }),
  }));
  assert.equal(invalidTerm.status, 400);
}

async function verify() {
  const dateRuleAssertions = verifyDateRules();
  verifySpecialCases();
  await verifyApis();
  assert.equal(STATE_LIST.length, 51);
  assert.equal(Object.keys(STATE_REGISTRY).length, 51);
  assert.equal(normalizeDateInput("11;12;1999"), "11121999");
  assert.equal(normalizeDateInput("13-11-1999"), "11131999");
  assert.equal(normalizeDateInput("1999-11-12"), "11121999");
  assert.equal(normalizeDateInput("11/12/1999"), "11121999");
  assert.equal(normalizeDateInput("11121999"), "11121999");
  assert.equal(normalizeDateInput("02/29/2024"), "02292024");
  assert.equal(normalizeDateInput("02/29/2023"), "");
  assert.equal(normalizeDateInput("not-a-date"), "");

  let revisionCount = 0;
  let renderedCount = 0;
  for (const profile of STATE_LIST) {
    assert.match(profile.iin, /^\d{6}$/);
    assert.ok(profile.addressPool.length > 0);
    assert.ok(profile.addressPool.every((address) => /^\d{9}$/.test(address.zipCode)));
    assert.ok(profile.vehicleClasses.includes(profile.defaultClass));
    assert.ok(profile.sources.every((item) => item.url.startsWith("https://")));
    assert.equal(toStateSchema(profile).expiration, profile.expiration);

    for (const variant of profile.variants) {
      revisionCount += 1;
      const data = generateSyntheticDriverData(
        profile,
        variant,
        `verification-${profile.code}-${variant.id}`,
        new Date(Date.UTC(2026, 5, 15)),
      );
      data.organDonor = true;
      assert.ok(profile.dlPattern.test(data.dlNumber), `${profile.code} generated invalid DAQ: ${data.dlNumber}`);
      assert.ok(compareDates(data.dob, data.issueDate) < 0, `${profile.code} DBB < DBD`);
      assert.ok(compareDates(data.issueDate, data.expiryDate) < 0, `${profile.code} DBD < DBA`);

      const result = buildAAMVAPayload(data, profile, variant);
      const { payload, subfiles } = result;
      assert.equal(bytes(result.header), 21, `${profile.code} header length`);
      assert.equal(payload.slice(0, 9), "@\n\x1E\rANSI ");
      assert.equal(payload.slice(9, 15), profile.iin, `${profile.code} IIN`);
      assert.equal(payload.slice(15, 17), variant.aamvaVersion);
      assert.equal(payload.slice(17, 19), variant.jurisdictionVersion);
      assert.equal(Number(payload.slice(19, 21)), subfiles.length);
      assert.equal(bytes(payload), payload.length, `${profile.code} payload must be ASCII`);
      assert.equal(result.subfileElements.length, subfiles.length);

      let expectedOffset = 21 + subfiles.length * 10;
      for (const [index, subfile] of subfiles.entries()) {
        const designator = `${subfile.type}${String(expectedOffset).padStart(4, "0")}${String(subfile.length).padStart(4, "0")}`;
        assert.equal(subfile.offset, expectedOffset, `${profile.code} ${subfile.type} offset`);
        assert.equal(payload.slice(21 + index * 10, 31 + index * 10), designator);
        assert.equal(payload.slice(subfile.offset, subfile.offset + 2), subfile.type);
        assert.equal(payload[subfile.offset + subfile.length - 1], "\r");
        expectedOffset += subfile.length;
      }
      assert.equal(expectedOffset, payload.length, `${profile.code} final subfile end`);

      const tags = result.elements.map((element) => element.tag);
      for (const tag of MANDATORY_DL_TAGS) {
        assert.equal(tags.filter((candidate) => candidate === tag).length, 1, `${profile.code} must contain one ${tag}`);
      }
      assert.equal(new Set(tags).size, tags.length, `${profile.code} duplicate tags`);
      const validation = validateAAMVAPayload(result, data, profile);
      assert.ok(validation.valid, `${profile.code}/${variant.id}: ${validation.issues.map((item) => item.message).join(" | ")}`);

      if (profile.code === "CA") {
        assert.match(data.dd, /^\d{2}\/\d{2}\/\d{4}\d{5}\/[A-Z]{2}FD\/\d{2}$/);
        assert.match(data.icn, /^\d{2}\d{3}[DL]0401$/);
      }
      if (profile.code === "IL") {
        assert.equal(subfiles.length, 2);
        assert.equal(subfiles[1].type, "ZI");
        assert.match(payload, /ZIAORG\n/);
      }
      if (profile.code === "VA") {
        assert.equal(subfiles.length, 2);
        assert.equal(subfiles[1].type, "ZV");
      }

      const options: RenderOptions & { eclevel: number } = {
        bcid: "pdf417",
        text: payload,
        scale: 2,
        eclevel: 5,
        paddingwidth: 8,
        paddingheight: 8,
        backgroundcolor: "FFFFFF",
      };
      const png = await toBuffer(options);
      assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${profile.code} PNG signature`);
      const svg = toSVG(options);
      assert.match(svg, /^<svg\s/);
      assert.ok(svg.length > 1000, `${profile.code} SVG renderability`);
      assert.equal(await decodePDF417(png), payload, `${profile.code}/${variant.id} PDF417 round trip`);
      renderedCount += 1;
    }
  }

  console.log(`Verified ${STATE_LIST.length} jurisdictions and ${revisionCount} revisions.`);
  console.log("Validated exact headers, offsets, lengths, IINs, dates, DAQ patterns, conditional tags, and 22 mandatory tags.");
  console.log(`Validated ${dateRuleAssertions} focused DOB/DBD/DBA rule cases, including terms, age boundaries, offsets, and leap years.`);
  console.log("Validated /api/states and /api/barcode, including term selection and DAQ repair.");
  console.log(`Decoded ${renderedCount + 1} real bwip-js PDF417 PNGs byte-for-byte with ZXing; SVG rendering also passed.`);
}

void verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
