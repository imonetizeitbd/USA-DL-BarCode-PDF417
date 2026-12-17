"use client";

import { create } from "zustand";
import { buildAAMVAPayload, ensureGeneratedDAQ } from "@/lib/aamva/builder";
import { validateAAMVAPayload } from "@/lib/aamva/validator";
import { normalizeDateInput } from "@/lib/dateUtils";
import { EMPTY_DRIVER_DATA, generateSmartField, generateSyntheticDriverData } from "@/lib/sampleData";
import {
  calculateDatesFromDOB,
  getStateProfile,
  getVariant,
  resolveExpirationTerm,
} from "@/lib/stateProfiles";
import type {
  DriverData,
  DriverDataField,
  PayloadBuildResult,
  StateCode,
  ValidationResult,
} from "@/types";

interface PDF417State {
  stateCode: StateCode;
  variantId: string;
  termId: string;
  data: DriverData;
  result: PayloadBuildResult | null;
  validation: ValidationResult | null;
  setState: (code: StateCode) => void;
  setVariant: (variantId: string) => void;
  setTerm: (termId: string) => void;
  updateField: (field: DriverDataField, value: string | boolean) => void;
  normalizeDateField: (field: "dob" | "issueDate" | "expiryDate") => void;
  generateField: (field: DriverDataField) => void;
  autoFillAll: () => void;
  loadSample: () => void;
  reset: () => void;
  createBarcode: () => void;
  ingestData: (data: Partial<DriverData>) => void;
}

const blankData = (stateCode: StateCode): DriverData => ({
  ...EMPTY_DRIVER_DATA,
  licenseClass: getStateProfile(stateCode).defaultClass,
});

export const usePDF417Store = create<PDF417State>((set, get) => ({
  stateCode: "AL",
  variantId: getStateProfile("AL").variants[0].id,
  termId: getStateProfile("AL").expiration.defaultTermId,
  data: blankData("AL"),
  result: null,
  validation: null,

  setState: (stateCode) => {
    const profile = getStateProfile(stateCode);
    set({
      stateCode,
      variantId: profile.variants[0].id,
      termId: profile.expiration.defaultTermId,
      data: blankData(stateCode),
      result: null,
      validation: null,
    });
  },
  setVariant: (variantId) => set({ variantId, result: null, validation: null }),
  setTerm: (termId) => {
    const current = get();
    const profile = getStateProfile(current.stateCode);
    const term = resolveExpirationTerm(
      profile,
      termId,
      current.data.dob,
      current.data.issueDate,
      current.data.realId,
    );
    const dates = current.data.dob
      ? calculateDatesFromDOB(current.data.dob, profile, new Date(), {
        termId: term.id,
        realId: current.data.realId,
        issueDate: normalizeDateInput(current.data.issueDate) || undefined,
      })
      : {};
    set({
      termId: term.id,
      data: { ...current.data, ...dates },
      result: null,
      validation: null,
    });
  },
  updateField: (field, value) => {
    const current = get();
    const data = { ...current.data, [field]: value };
    if (field !== "realId") {
      set({ data, result: null, validation: null });
      return;
    }
    const profile = getStateProfile(current.stateCode);
    const term = resolveExpirationTerm(profile, current.termId, data.dob, data.issueDate, data.realId);
    const dates = data.dob
      ? calculateDatesFromDOB(data.dob, profile, new Date(), {
        termId: term.id,
        realId: data.realId,
        issueDate: normalizeDateInput(data.issueDate) || undefined,
      })
      : {};
    set({ termId: term.id, data: { ...data, ...dates }, result: null, validation: null });
  },
  normalizeDateField: (field) => {
    const current = get();
    const normalized = normalizeDateInput(current.data[field]);
    if (field === "expiryDate") {
      set({
        data: { ...current.data, expiryDate: normalized },
        result: null,
        validation: null,
      });
      return;
    }
    const profile = getStateProfile(current.stateCode);
    const issueDate = field === "issueDate" ? normalized : undefined;
    const term = resolveExpirationTerm(
      profile,
      current.termId,
      field === "dob" ? normalized : current.data.dob,
      issueDate ?? current.data.issueDate,
      current.data.realId,
    );
    const calculated = normalized
      ? calculateDatesFromDOB(
        field === "dob" ? normalized : current.data.dob,
        profile,
        new Date(),
        { termId: term.id, realId: current.data.realId, issueDate },
      )
      : { [field]: "" };
    set({
      termId: term.id,
      data: { ...current.data, [field]: normalized, ...calculated },
      result: null,
      validation: null,
    });
  },
  generateField: (field) => {
    const current = get();
    const profile = getStateProfile(current.stateCode);
    const variant = getVariant(profile, current.variantId);
    const generated = generateSmartField(field, current.data, profile, variant, {
      termId: current.termId,
      realId: current.data.realId,
    });
    const data = { ...current.data, ...generated };
    const term = resolveExpirationTerm(profile, current.termId, data.dob, data.issueDate, data.realId);
    set({ termId: term.id, data, result: null, validation: null });
  },
  autoFillAll: () => {
    const current = get();
    const profile = getStateProfile(current.stateCode);
    const data = generateSyntheticDriverData(
      profile,
      getVariant(profile, current.variantId),
      undefined,
      new Date(),
      { termId: current.termId },
    );
    const term = resolveExpirationTerm(profile, current.termId, data.dob, data.issueDate, data.realId);
    set({ termId: term.id, data, result: null, validation: null });
  },
  loadSample: () => {
    const current = get();
    const profile = getStateProfile(current.stateCode);
    const data = generateSyntheticDriverData(
      profile,
      getVariant(profile, current.variantId),
      `sample-${current.stateCode}-${current.variantId}`,
      new Date(Date.UTC(2026, 5, 15)),
      { termId: current.termId },
    );
    const term = resolveExpirationTerm(profile, current.termId, data.dob, data.issueDate, data.realId);
    set({ termId: term.id, data, result: null, validation: null });
  },
  reset: () => {
    const { stateCode } = get();
    set({
      termId: getStateProfile(stateCode).expiration.defaultTermId,
      data: blankData(stateCode),
      result: null,
      validation: null,
    });
  },
  createBarcode: () => {
    const current = get();
    const profile = getStateProfile(current.stateCode);
    const data = ensureGeneratedDAQ(current.data, profile);
    const result = buildAAMVAPayload(data, profile, getVariant(profile, current.variantId));
    const validation = validateAAMVAPayload(result, data, profile);
    set({ data, result, validation });
  },
  ingestData: (data) => {
    const current = get();
    const profile = getStateProfile(current.stateCode);
    const merged = ensureGeneratedDAQ({ ...current.data, ...data }, profile);
    set({ data: merged, result: null, validation: null });
  },
}));
