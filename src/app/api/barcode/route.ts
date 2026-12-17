import { toBuffer, type RenderOptions } from "bwip-js/node";
import { toSVG } from "bwip-js/browser";
import { buildAAMVAPayload, ensureGeneratedDAQ } from "@/lib/aamva/builder";
import { validateAAMVAPayload } from "@/lib/aamva/validator";
import { EMPTY_DRIVER_DATA } from "@/lib/sampleData";
import { calculateDatesFromDOB, getExpirationTerms, getStateProfile, resolveExpirationTerm } from "@/lib/stateProfiles";
import type { BarcodeRequest, DriverData, StateCode } from "@/types";

type PDF417Options = RenderOptions & { eclevel: number };

const stringFields: Array<keyof DriverData> = [
  "dlNumber", "lastName", "firstName", "middleName", "suffix", "address",
  "address2", "city", "zipCode", "licenseClass", "restrictions", "endorsements",
  "sex", "dob", "issueDate", "expiryDate", "dd", "icn", "height", "weightLbs",
  "weightRange", "eyeColor", "hairColor", "race", "auditInfo",
];
const booleanFields = ["organDonor", "veteran", "realId"] as const;

function parseDriverData(input: unknown): DriverData {
  const source = input && typeof input === "object" && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {};
  const data = { ...EMPTY_DRIVER_DATA };
  for (const field of stringFields) {
    if (typeof source[field] === "string") {
      Object.assign(data, { [field]: (source[field] as string).slice(0, 256) });
    }
  }
  for (const field of booleanFields) {
    if (typeof source[field] === "boolean") data[field] = source[field];
  }
  return data;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Partial<BarcodeRequest>;
    if (typeof body.stateCode !== "string") {
      return Response.json({ error: "stateCode is required." }, { status: 400 });
    }
    let profile;
    try {
      profile = getStateProfile(body.stateCode);
    } catch {
      return Response.json({ error: `Unsupported jurisdiction: ${body.stateCode}` }, { status: 400 });
    }
    const variant = body.variantId
      ? profile.variants.find((item) => item.id === body.variantId)
      : profile.variants[0];
    if (!variant) {
      return Response.json({ error: `Unknown revision for ${profile.code}: ${body.variantId}` }, { status: 400 });
    }

    const eclevel = body.eclevel ?? 5;
    const scale = body.scale ?? 2;
    if (!Number.isInteger(eclevel) || eclevel < 3 || eclevel > 8) {
      return Response.json({ error: "eclevel must be an integer from 3 through 8." }, { status: 400 });
    }
    if (!Number.isFinite(scale) || scale < 1 || scale > 4) {
      return Response.json({ error: "scale must be a number from 1 through 4." }, { status: 400 });
    }

    let data = ensureGeneratedDAQ(parseDriverData(body.data), profile);
    const availableTerms = getExpirationTerms(profile, data.dob, data.issueDate, data.realId);
    if (body.termId !== undefined && typeof body.termId !== "string") {
      return Response.json({ error: "termId must be a string." }, { status: 400 });
    }
    if (body.termId && !availableTerms.some((term) => term.id === body.termId)) {
      return Response.json({ error: `Validity term ${body.termId} is not available for this record.` }, { status: 400 });
    }
    const term = resolveExpirationTerm(profile, body.termId, data.dob, data.issueDate, data.realId);
    if (body.termId) {
      const dates = calculateDatesFromDOB(data.dob, profile, new Date(), {
        termId: term.id,
        realId: data.realId,
        issueDate: data.issueDate || undefined,
      });
      data = { ...data, ...dates };
    }
    const result = buildAAMVAPayload(data, profile, variant);
    const validation = validateAAMVAPayload(result, data, profile);
    if (!validation.valid) {
      return Response.json(
        { error: "The synthetic record did not pass AAMVA validation.", issues: validation.issues, checks: validation.checks },
        { status: 422 },
      );
    }

    const options: PDF417Options = {
      bcid: "pdf417",
      text: result.payload,
      scale,
      eclevel,
      paddingwidth: 8,
      paddingheight: 8,
      backgroundcolor: "FFFFFF",
    };
    const [png, svg] = await Promise.all([toBuffer(options), Promise.resolve().then(() => toSVG(options))]);
    return Response.json({
      syntheticTestDataOnly: true,
      stateCode: profile.code as StateCode,
      variant,
      term,
      data,
      payload: result.payload,
      elements: result.elements,
      subfiles: result.subfiles,
      subfileElements: result.subfileElements,
      validation,
      pngBase64: png.toString("base64"),
      pngDataUrl: `data:image/png;base64,${png.toString("base64")}`,
      svg,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid barcode request.";
    return Response.json({ error: message }, { status: 400 });
  }
}
