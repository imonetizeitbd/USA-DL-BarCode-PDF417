"use client";

import { Check, Download, PencilLine, MapPin } from "lucide-react";
import { getStateProfile, getVariant } from "@/lib/stateProfiles";
import { usePDF417Store } from "@/store/usePDF417Store";

export default function GuidedSteps() {
  const stateCode = usePDF417Store((state) => state.stateCode);
  const variantId = usePDF417Store((state) => state.variantId);
  const data = usePDF417Store((state) => state.data);
  const result = usePDF417Store((state) => state.result);
  const profile = getStateProfile(stateCode);
  const variant = getVariant(profile, variantId);
  const hasDetails = Boolean(data.dlNumber || data.firstName || data.dob);
  const activeStep = result ? 3 : hasDetails ? 2 : 1;
  const steps = [
    {
      title: "Pick State & Revision",
      text: `${profile.name} · IIN ${profile.iin} · AAMVA Version ${variant.aamvaVersion}`,
      icon: MapPin,
    },
    {
      title: "Fill or Auto-Fill Details",
      text: "Use the format hints and sparkles buttons, or fill everything in one click.",
      icon: PencilLine,
    },
    {
      title: "Generate, Inspect & Download",
      text: "Review the live checks, plain-language summary, PNG, SVG, or raw payload.",
      icon: Download,
    },
  ];

  return (
    <nav aria-label="Three-step barcode workflow" className="grid gap-2 md:grid-cols-3">
      {steps.map((step, index) => {
        const number = index + 1;
        const active = activeStep === number;
        const complete = activeStep > number;
        const Icon = step.icon;
        return (
          <div key={step.title} className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${active ? "border-teal-300 bg-teal-50 ring-2 ring-teal-100" : complete ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}>
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${active ? "bg-teal-600 text-white" : complete ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"}`}>
              {complete ? <Check size={15} aria-hidden="true" /> : number}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900"><Icon size={13} className="shrink-0 text-slate-400" aria-hidden="true" />{step.title}</div>
              <p className="mt-1 text-[11px] leading-4 text-slate-500">{step.text}</p>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
