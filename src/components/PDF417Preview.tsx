"use client";

import { AlertCircle, Barcode, Check, CheckCircle2, Copy, Download, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import PlainLanguageSummary from "@/components/PlainLanguageSummary";
import { describeExpiryRule, getStateProfile } from "@/lib/stateProfiles";
import { usePDF417Store } from "@/store/usePDF417Store";
import type { ValidationResult } from "@/types";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapedPayload(payload: string): string {
  return payload
    .replace(/\x1E/g, "\\x1E")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n");
}

const checkLabels: Record<keyof ValidationResult["checks"], string> = {
  header: "Exact 21-byte header",
  iin: "Official jurisdiction IIN",
  offsets: "Subfile offsets & lengths",
  dates: "8-digit calendar dates",
  chronology: "DOB < issue < expiry",
  dlNumber: "State DAQ regex",
  mandatoryElements: "All 22 mandatory DL tags",
};

export default function PDF417Preview() {
  const result = usePDF417Store((state) => state.result);
  const validation = usePDF417Store((state) => state.validation);
  const stateCode = usePDF417Store((state) => state.stateCode);
  const [scale, setScale] = useState(2);
  const [eclevel, setEclevel] = useState(5);
  const [escaped, setEscaped] = useState(true);
  const [copied, setCopied] = useState(false);
  const [renderMode, setRenderMode] = useState<"canvas" | "svg-fallback" | null>(null);
  const [renderError, setRenderError] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const payload = result?.payload ?? "";

  useEffect(() => {
    let active = true;
    if (!payload || !canvasRef.current) return () => { active = false; };

    void import("@/lib/pdf417/renderer")
      .then(({ renderPDF417Canvas }) => renderPDF417Canvas(canvasRef.current!, payload, scale, eclevel))
      .then((mode) => {
        if (active) {
          setRenderError("");
          setRenderMode(mode);
        }
      })
      .catch((error: unknown) => {
        if (active) setRenderError(error instanceof Error ? error.message : String(error));
      });
    return () => { active = false; };
  }, [payload, scale, eclevel]);

  const copyPayload = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setRenderError("Clipboard access was unavailable. Select the payload text and copy it manually.");
    }
  };

  const downloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas || !payload || !canvas.width || !canvas.height) return;
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `synthetic-${stateCode}-pdf417.png`);
    }, "image/png");
  };

  const downloadSVG = async () => {
    if (!payload) return;
    try {
      const { generatePDF417SVG } = await import("@/lib/pdf417/renderer");
      const svg = generatePDF417SVG(payload, scale, eclevel);
      downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `synthetic-${stateCode}-pdf417.svg`);
    } catch (error) {
      setRenderError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <section className="space-y-4 2xl:sticky 2xl:top-4" aria-label="Barcode preview and compliance inspector">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-950">PDF417 preview</h2>
            <p className="mt-0.5 text-xs text-slate-500">Real PDF417 · standard (not Compact/Micro/Macro)</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-200">
              <button type="button" title="Zoom out" aria-label="Zoom out" onClick={() => setScale((value) => Math.max(1, value - 1))} disabled={!payload || scale <= 1} className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-30"><ZoomOut size={15} /></button>
              <span className="w-10 text-center font-mono text-xs font-semibold">{scale}×</span>
              <button type="button" title="Zoom in" aria-label="Zoom in" onClick={() => setScale((value) => Math.min(4, value + 1))} disabled={!payload || scale >= 4} className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-30"><ZoomIn size={15} /></button>
            </div>
            <label htmlFor="eclevel" className="sr-only">Error correction level</label>
            <select id="eclevel" value={eclevel} onChange={(event) => setEclevel(Number(event.target.value))} className="h-9 rounded-lg border border-slate-200 bg-white px-2 font-mono text-xs outline-none focus:border-teal-500">
              {[3, 4, 5, 6, 7, 8].map((level) => <option key={level} value={level}>EC {level}</option>)}
            </select>
          </div>
        </div>

        <div className="flex min-h-64 items-center justify-center overflow-auto bg-slate-50 p-5">
          {payload ? (
            <div className="max-w-full">
              <div className="overflow-auto rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <canvas ref={canvasRef} className="block max-w-none" aria-label={`Synthetic ${stateCode} AAMVA PDF417 barcode`} />
              </div>
              <p className="mt-2 text-center text-[11px] text-slate-500">
                {renderError ? <span className="text-red-600">{renderError}</span> : renderMode ? `bwip-js · ${renderMode === "svg-fallback" ? "SVG canvas fallback" : "canvas"} · EC ${eclevel}` : "Rendering PDF417…"}
              </p>
            </div>
          ) : (
            <div className="py-10 text-center">
              <Barcode size={44} strokeWidth={1.25} className="mx-auto text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-600">No barcode created yet</p>
              <p className="mt-1 text-xs text-slate-400">Auto-fill the form, then select Create PDF417.</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 border-t border-slate-100 p-4">
          <button type="button" onClick={downloadPNG} disabled={!payload || !renderMode} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><Download size={14} /> PNG</button>
          <button type="button" onClick={() => void downloadSVG()} disabled={!payload} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><Download size={14} /> SVG</button>
          <button type="button" onClick={() => void copyPayload()} disabled={!payload} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">{copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />} {copied ? "Copied" : "Payload"}</button>
        </div>
      </div>

      <ValidationSummary validation={validation} />
      <PlainLanguageSummary />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-950">Payload inspector</h2>
            <p className="mt-0.5 text-xs text-slate-500">{payload ? `${new TextEncoder().encode(payload).length} bytes · ${result?.subfiles.length ?? 0} subfile${result?.subfiles.length === 1 ? "" : "s"}` : "Create a barcode to inspect its bytes."}</p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input type="checkbox" checked={escaped} onChange={(event) => setEscaped(event.target.checked)} className="h-4 w-4 accent-teal-600" />
            Escape \n, \x1E, \r
          </label>
        </div>
        <textarea
          aria-label="AAMVA payload"
          readOnly
          value={payload ? (escaped ? escapedPayload(payload) : payload) : ""}
          placeholder="The exact AAMVA payload will appear here."
          spellCheck={false}
          className="h-44 w-full resize-y border-0 bg-slate-950 p-4 font-mono text-[11px] leading-5 text-teal-200 outline-none placeholder:text-slate-600"
        />
        {result && (
          <div className="max-h-80 overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-2">Tag</th><th className="px-4 py-2">Element</th><th className="px-4 py-2">Decoded value</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.elements.map((element) => (
                  <tr key={element.tag}>
                    <td className="px-4 py-2 font-mono font-bold text-teal-700">{element.tag}</td>
                    <td className="px-4 py-2 text-slate-500">{element.description}{element.mandatory && <span className="ml-1 text-slate-300">*</span>}</td>
                    <td className="break-all px-4 py-2 font-mono text-slate-800">{element.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-slate-100 p-4 font-mono text-[11px] text-slate-500">
              {result.subfiles.map((subfile) => <div key={subfile.type}>{subfile.type}: offset {subfile.offset} · length {subfile.length} · end {subfile.offset + subfile.length}</div>)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ValidationSummary({ validation }: { validation: ValidationResult | null }) {
  const stateCode = usePDF417Store((state) => state.stateCode);
  const profile = getStateProfile(stateCode);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-950">Compliance validation</h2>
        {validation && <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${validation.valid ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{validation.valid ? "Pass" : `${validation.issues.length} issue${validation.issues.length === 1 ? "" : "s"}`}</span>}
      </div>
      <div className="mt-3 rounded-lg bg-slate-50 p-3 text-[11px] leading-4 text-slate-600">
        <p><strong>DBA expiry rule:</strong> {describeExpiryRule(profile)}</p>
        <p className="mt-1"><strong>DBD issue rule:</strong> Issue Date is independent of DOB month/day. Validation requires DOB (DBB) &lt; Issue (DBD) &lt; Expiry (DBA).</p>
      </div>
      {!validation ? (
        <p className="mt-3 text-xs leading-5 text-slate-500">Header bytes, IIN, date chronology, DAQ format, offsets, and all 22 mandatory elements are checked on creation.</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(Object.keys(checkLabels) as Array<keyof ValidationResult["checks"]>).map((key) => (
              <div key={key} className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-medium ${validation.checks[key] ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
                {validation.checks[key] ? <CheckCircle2 size={14} className="shrink-0" /> : <AlertCircle size={14} className="shrink-0" />}
                {checkLabels[key]}
              </div>
            ))}
          </div>
          {validation.issues.length > 0 && (
            <ul className="mt-3 space-y-1.5 rounded-lg border border-red-100 bg-red-50/60 p-3 text-xs text-red-700">
              {validation.issues.map((item, index) => <li key={`${item.code}-${index}`} className="flex gap-2"><span aria-hidden="true">•</span><span>{item.message}</span></li>)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
