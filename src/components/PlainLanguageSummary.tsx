"use client";

import { Languages } from "lucide-react";
import { normalizeDateInput } from "@/lib/dateUtils";
import { describeExpiryRule, getStateProfile } from "@/lib/stateProfiles";
import { usePDF417Store } from "@/store/usePDF417Store";

const displayDate = (value: string) => {
  const normalized = normalizeDateInput(value);
  return normalized ? `${normalized.slice(0, 2)}/${normalized.slice(2, 4)}/${normalized.slice(4, 8)}` : "—";
};

export default function PlainLanguageSummary() {
  const result = usePDF417Store((state) => state.result);
  const data = usePDF417Store((state) => state.data);
  const stateCode = usePDF417Store((state) => state.stateCode);
  const profile = getStateProfile(stateCode);
  const byteLength = result ? new TextEncoder().encode(result.payload).length : 0;
  const rows = result ? [
    ["Name / নাম", `${data.firstName} ${data.middleName} ${data.lastName}`.replace(/\s+/g, " ").trim()],
    ["License number / লাইসেন্স নম্বর", data.dlNumber],
    ["Birth date / জন্ম তারিখ", displayDate(data.dob)],
    ["Issue date / ইস্যুর তারিখ", displayDate(data.issueDate)],
    ["Expiry date / মেয়াদ শেষ", displayDate(data.expiryDate)],
    ["Expiry rule / মেয়াদের নিয়ম", describeExpiryRule(profile)],
    ["Date order / তারিখের ক্রম", "DOB (DBB) < Issue (DBD) < Expiry (DBA); DBD is not forced to DOB month/day."],
    ["State / রাজ্য", `${profile.name} (${profile.code})`],
    ["Issuer IIN / আইআইএন", profile.iin],
    ["Subfiles / সাবফাইল", result.subfiles.map((subfile) => subfile.type).join(" + ")],
    ["Byte length / বাইট দৈর্ঘ্য", `${byteLength} bytes`],
  ] : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-600"><Languages size={13} /> Easy Mode</p>
          <h2 className="mt-1 font-bold text-slate-950">Plain-English Summary <span className="font-normal text-slate-400">/ সহজ সারাংশ</span></h2>
        </div>
        {result && <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold uppercase text-amber-700">Synthetic / কৃত্রিম</span>}
      </div>
      {result ? (
        <>
          <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100 text-xs">
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[minmax(130px,0.8fr)_minmax(0,1.2fr)] gap-3 px-3 py-2.5">
                <dt className="font-medium text-slate-500">{label}</dt>
                <dd className="break-words text-right font-semibold text-slate-800">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[11px] leading-4 text-slate-400">Translations explain the output only; encoded AAMVA tags and values remain unchanged. <span lang="bn">বারকোডের মান অপরিবর্তিত থাকে।</span></p>
        </>
      ) : (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">Create a barcode to see its name, dates, state, IIN, subfiles, and exact byte size here. <span lang="bn">বারকোড তৈরি করলে এখানে সহজ বিবরণ দেখা যাবে।</span></p>
      )}
    </div>
  );
}
