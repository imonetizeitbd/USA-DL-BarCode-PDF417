"use client";

import { FileScan, RotateCcw, Sparkles, WandSparkles } from "lucide-react";
import { useState } from "react";
import { parseOCRInput } from "@/lib/ocr/ingestion";
import { usePDF417Store } from "@/store/usePDF417Store";

export default function TopActions() {
  const autoFillAll = usePDF417Store((state) => state.autoFillAll);
  const loadSample = usePDF417Store((state) => state.loadSample);
  const reset = usePDF417Store((state) => state.reset);
  const setState = usePDF417Store((state) => state.setState);
  const setVariant = usePDF417Store((state) => state.setVariant);
  const ingestData = usePDF417Store((state) => state.ingestData);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [ocrText, setOcrText] = useState("");
  const [status, setStatus] = useState("");

  const parse = () => {
    const result = parseOCRInput(ocrText);
    if (!result.fieldsRead) {
      setStatus("No supported AAMVA tags or labeled fields were found.");
      return;
    }
    if (result.stateCode) setState(result.stateCode);
    if (result.variantId) setVariant(result.variantId);
    ingestData(result.data);
    setStatus(`Imported ${result.fieldsRead} synthetic QA fields. Review all values before creating a barcode.`);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button type="button" onClick={autoFillAll} className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-bold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400">
          <WandSparkles size={15} aria-hidden="true" /> Auto-Fill All (Sample)
        </button>
        <button type="button" onClick={loadSample} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <Sparkles size={15} aria-hidden="true" /> Load Sample
        </button>
        <button type="button" onClick={reset} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <RotateCcw size={15} aria-hidden="true" /> Clear Form
        </button>
        <button type="button" onClick={() => setOcrOpen((open) => !open)} aria-expanded={ocrOpen} className="ml-auto inline-flex h-10 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-500">
          <FileScan size={15} aria-hidden="true" /> OCR Ingestion
          <span aria-hidden="true">{ocrOpen ? "−" : "+"}</span>
        </button>
      </div>
      {ocrOpen && (
        <div className="border-t border-slate-100 p-4">
          <label htmlFor="ocr-input" className="text-xs font-semibold text-slate-700">Paste labeled OCR text or an AAMVA payload</label>
          <textarea
            id="ocr-input"
            value={ocrText}
            onChange={(event) => setOcrText(event.target.value)}
            placeholder={"State: CA\nDL Number: D1234567\nLast Name: DOE\nFirst Name: JORDAN\nDOB: 01/15/1990"}
            className="mt-2 h-32 w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={parse} className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500">Parse OCR Text</button>
            {status && <p role="status" className="text-xs text-slate-500">{status}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
