"use client";

import { Search, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { getStateProfile, getVariant, STATE_LIST } from "@/lib/stateProfiles";
import { usePDF417Store } from "@/store/usePDF417Store";
import type { StateCode } from "@/types";

export default function StateSelector() {
  const stateCode = usePDF417Store((state) => state.stateCode);
  const variantId = usePDF417Store((state) => state.variantId);
  const setState = usePDF417Store((state) => state.setState);
  const setVariant = usePDF417Store((state) => state.setVariant);
  const [search, setSearch] = useState("");
  const profile = getStateProfile(stateCode);
  const variant = getVariant(profile, variantId);
  const filteredStates = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? STATE_LIST.filter((state) => `${state.name} ${state.code} ${state.iin}`.toLowerCase().includes(query))
      : STATE_LIST;
  }, [search]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="jurisdiction-heading">
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1.4fr] lg:items-end">
        <div>
          <label htmlFor="state-search" className="mb-1.5 block text-xs font-semibold text-slate-600">Search jurisdiction</label>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-3 text-slate-400" aria-hidden="true" />
            <input
              id="state-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="State, code, or IIN"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>
        </div>
        <div>
          <label htmlFor="state-select" className="mb-1.5 block text-xs font-semibold text-slate-600">US state / jurisdiction</label>
          <select
            id="state-select"
            value={stateCode}
            onChange={(event) => setState(event.target.value as StateCode)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            {filteredStates.map((state) => (
              <option key={state.code} value={state.code}>{state.name} ({state.code})</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="revision-select" className="mb-1.5 block text-xs font-semibold text-slate-600">Card revision / AAMVA version</label>
          <select
            id="revision-select"
            value={variant.id}
            onChange={(event) => setVariant(event.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            {profile.variants.map((item) => (
              <option key={item.id} value={item.id}>{item.label} · AAMVA {item.aamvaVersion}</option>
            ))}
          </select>
        </div>
      </div>

      <div id="jurisdiction-heading" className="mt-5 flex flex-col gap-4 rounded-xl bg-slate-950 px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-lg font-bold tracking-tight">{profile.name}</h1>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-xs text-teal-300">{profile.code}</span>
          </div>
          <p className="mt-1 text-sm text-slate-300">{variant.label}</p>
        </div>
        <dl className="grid grid-cols-3 gap-5 text-sm">
          <div><dt className="text-[10px] uppercase tracking-wider text-slate-400">IIN</dt><dd className="mt-0.5 font-mono font-semibold">{profile.iin}</dd></div>
          <div><dt className="text-[10px] uppercase tracking-wider text-slate-400">AAMVA</dt><dd className="mt-0.5 font-mono font-semibold">Ver. {variant.aamvaVersion}</dd></div>
          <div><dt className="text-[10px] uppercase tracking-wider text-slate-400">Jurisdiction</dt><dd className="mt-0.5 font-mono font-semibold">{variant.jurisdictionVersion}</dd></div>
        </dl>
        <div className="flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300">
          <ShieldCheck size={17} aria-hidden="true" />
          21-byte header ready
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
        <span className="font-semibold">Validity source:</span>
        {profile.sources.map((item) => (
          <a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="text-teal-700 underline decoration-teal-200 underline-offset-2 hover:text-teal-900">
            {item.citation ?? item.title}{item.verifiedOn ? ` (checked ${item.verifiedOn})` : ""}
          </a>
        ))}
      </div>
    </section>
  );
}
