"use client";

import { CheckCircle2, Info, Sparkles } from "lucide-react";
import type { ChangeEvent, ReactNode } from "react";

interface FieldShellProps {
  id: string;
  label: string;
  info?: string;
  error?: string;
  valid?: boolean;
  onGenerate?: () => void;
  children: ReactNode;
}

function FieldShell({ id, label, info, error, valid, onGenerate, children }: FieldShellProps) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex min-h-5 items-center gap-1.5">
        <label htmlFor={id} className="truncate text-xs font-semibold text-slate-600">{label}</label>
        {info && (
          <span title={info} aria-label={info} tabIndex={0} className="inline-flex cursor-help rounded text-slate-400 outline-none hover:text-teal-600 focus:ring-2 focus:ring-teal-500">
            <Info size={13} aria-hidden="true" />
          </span>
        )}
        {valid && !error && <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-600"><CheckCircle2 size={11} /> OK</span>}
        {onGenerate && (
          <button
            type="button"
            onClick={onGenerate}
            title={`Generate ${label.toLowerCase()}`}
            aria-label={`Generate ${label}`}
            className="ml-auto inline-flex rounded p-0.5 text-teal-600 transition hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <Sparkles size={13} aria-hidden="true" />
          </button>
        )}
      </div>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-[11px] font-medium leading-4 text-red-600">{error}</p>}
    </div>
  );
}

const inputClass = "h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:ring-2";
const normalInputClass = "border-slate-200 hover:border-slate-300 focus:border-teal-500 focus:ring-teal-100";
const errorInputClass = "border-red-300 hover:border-red-400 focus:border-red-500 focus:ring-red-100";

interface FieldInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  info?: string;
  error?: string;
  valid?: boolean;
  onGenerate?: () => void;
  onBlur?: () => void;
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "decimal";
  maxLength?: number;
}

export function FieldInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  info,
  error,
  valid,
  onGenerate,
  onBlur,
  autoComplete = "off",
  inputMode = "text",
  maxLength,
}: FieldInputProps) {
  return (
    <FieldShell id={id} label={label} info={info} error={error} valid={valid} onGenerate={onGenerate}>
      <input
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} ${error ? errorInputClass : normalInputClass}`}
      />
    </FieldShell>
  );
}

interface DateInputProps extends Omit<FieldInputProps, "inputMode" | "maxLength" | "placeholder"> {
  onNormalize: () => void;
}

export function DateInput({ onNormalize, onBlur, ...props }: DateInputProps) {
  return (
    <FieldInput
      {...props}
      placeholder="MMDDYYYY"
      inputMode="numeric"
      maxLength={10}
      onBlur={() => {
        onNormalize();
        onBlur?.();
      }}
      info={props.info ?? "Use MMDDYYYY or a normal date such as 11/12/1999. Invalid calendar dates are flagged."}
    />
  );
}

interface SelectInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  info?: string;
  error?: string;
  valid?: boolean;
  onGenerate?: () => void;
}

export function SelectInput({ id, label, value, onChange, options, info, error, valid, onGenerate }: SelectInputProps) {
  return (
    <FieldShell id={id} label={label} info={info} error={error} valid={valid} onGenerate={onGenerate}>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} ${error ? errorInputClass : normalInputClass}`}
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </FieldShell>
  );
}
