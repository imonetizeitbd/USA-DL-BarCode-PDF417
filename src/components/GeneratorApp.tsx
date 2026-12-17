"use client";

import { Barcode, ShieldCheck } from "lucide-react";
import DriverForm from "@/components/DriverForm";
import GuidedSteps from "@/components/GuidedSteps";
import TopActions from "@/components/OCRIngestion";
import PDF417Preview from "@/components/PDF417Preview";
import StateSelector from "@/components/StateSelector";

export default function GeneratorApp() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1800px] flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
              <Barcode size={25} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-black tracking-tight text-slate-950">AAMVA PDF417 Studio</p>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-700">Free QA tool</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">51 jurisdictions · byte-level validation · real bwip-js rendering</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <ShieldCheck size={17} aria-hidden="true" />
            No login · no paywall · no data retention
          </div>
        </div>
      </header>

      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-medium text-amber-900">
        <strong>SYNTHETIC TEST DATA ONLY</strong> — for AAMVA parser and scanner QA. Not a government issuance service and not valid identification.
      </div>

      <main className="mx-auto max-w-[1800px] space-y-4 px-4 py-5 lg:px-8">
        <GuidedSteps />
        <StateSelector />
        <TopActions />
        <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1.08fr)_minmax(560px,0.92fr)]">
          <DriverForm />
          <PDF417Preview />
        </div>
      </main>

      <footer className="mx-auto flex max-w-[1800px] flex-col gap-2 px-4 pb-8 pt-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <p>Generated records are synthetic and intended exclusively for standards-based parser/scanner testing.</p>
        <p className="font-mono">Next.js 16 · TypeScript strict · bwip-js PDF417 · EC 3–8</p>
      </footer>
    </div>
  );
}
