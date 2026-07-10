"use client";

import { useMemo } from "react";
import type { SerializedValue, TraceStep } from "@/lib/python-tracer";
import { ArrowRight, Minus, Plus } from "lucide-react";

interface VariablesPanelProps {
  step: TraceStep | null;
  previousStep: TraceStep | null;
}

function valueColor(type: string): string {
  switch (type) {
    case "int":
    case "float":
      return "text-amber-300";
    case "str":
      return "text-emerald-300";
    case "bool":
      return "text-fuchsia-300";
    case "NoneType":
      return "text-zinc-500";
    case "list":
    case "tuple":
      return "text-sky-300";
    case "dict":
      return "text-violet-300";
    case "set":
      return "text-orange-300";
    default:
      return "text-zinc-300";
  }
}

function typeBadge(type: string): string {
  switch (type) {
    case "int":
      return "bg-amber-500/10 text-amber-300 border-amber-500/30";
    case "float":
      return "bg-amber-500/10 text-amber-300 border-amber-500/30";
    case "str":
      return "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";
    case "bool":
      return "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/30";
    case "NoneType":
      return "bg-zinc-500/10 text-zinc-400 border-zinc-500/30";
    case "list":
      return "bg-sky-500/10 text-sky-300 border-sky-500/30";
    case "tuple":
      return "bg-sky-500/10 text-sky-300 border-sky-500/30";
    case "dict":
      return "bg-violet-500/10 text-violet-300 border-violet-500/30";
    case "set":
      return "bg-orange-500/10 text-orange-300 border-orange-500/30";
    default:
      return "bg-zinc-500/10 text-zinc-300 border-zinc-500/30";
  }
}

function renderValue(v: SerializedValue, depth = 0): React.ReactNode {
  if (!v) return <span className="text-zinc-500">—</span>;
  const { type, value } = v;
  if (type === "NoneType") {
    return <span className="text-zinc-500">None</span>;
  }
  if (type === "int" || type === "float" || type === "bool") {
    return <span className={valueColor(type)}>{String(value)}</span>;
  }
  if (type === "str") {
    return (
      <span className={valueColor(type)}>
        &quot;{value}&quot;
      </span>
    );
  }
  if (type === "list" || type === "set") {
    const items = Array.isArray(value) ? value : [];
    const open = type === "list" ? "[" : "{";
    const close = type === "list" ? "]" : "}";
    return (
      <span>
        <span className="text-sky-300">{open}</span>
        {items.map((item, i) => (
          <span key={i}>
            {i > 0 && <span className="text-zinc-500">, </span>}
            {renderValue(item as SerializedValue, depth + 1)}
          </span>
        ))}
        <span className="text-sky-300">{close}</span>
        <span className="ml-1 text-[10px] text-zinc-500">len={items.length}</span>
      </span>
    );
  }
  if (type === "tuple") {
    const items = Array.isArray(value) ? value : [];
    return (
      <span>
        <span className="text-sky-300">(</span>
        {items.map((item, i) => (
          <span key={i}>
            {i > 0 && <span className="text-zinc-500">, </span>}
            {renderValue(item as SerializedValue, depth + 1)}
          </span>
        ))}
        <span className="text-sky-300">)</span>
      </span>
    );
  }
  if (type === "dict") {
    const entries = Object.entries(value || {});
    return (
      <span>
        <span className="text-violet-300">{"{"}</span>
        {entries.map(([k, val], i) => (
          <span key={i}>
            {i > 0 && <span className="text-zinc-500">, </span>}
            <span className="text-emerald-300">&quot;{k}&quot;</span>
            <span className="text-zinc-500">: </span>
            {renderValue(val as SerializedValue, depth + 1)}
          </span>
        ))}
        <span className="text-violet-300">{"}"}</span>
        <span className="ml-1 text-[10px] text-zinc-500">len={entries.length}</span>
      </span>
    );
  }
  // Object / class / function / etc.
  return (
    <span className="text-zinc-300">
      {v.repr || String(value)}
      <span className="ml-1 text-[10px] text-zinc-500">[{type}]</span>
    </span>
  );
}

export function VariablesPanel({ step, previousStep }: VariablesPanelProps) {
  const rows = useMemo(() => {
    if (!step) return [];
    const prev = previousStep?.locals || {};
    const cur = step.locals || {};
    const allKeys = Array.from(new Set([...Object.keys(cur), ...Object.keys(prev)])).sort();
    return allKeys.map((key) => {
      const inCur = key in cur;
      const inPrev = key in prev;
      let status: "added" | "removed" | "changed" | "unchanged" = "unchanged";
      if (inCur && !inPrev) status = "added";
      else if (!inCur && inPrev) status = "removed";
      else if (inCur && inPrev) {
        const a = JSON.stringify(cur[key]);
        const b = JSON.stringify(prev[key]);
        if (a !== b) status = "changed";
      }
      return {
        key,
        cur: inCur ? cur[key] : null,
        prev: inPrev ? prev[key] : null,
        status,
      };
    });
  }, [step, previousStep]);

  if (!step) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-zinc-500">
        Run the code to inspect variables.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-3 py-3 font-mono text-[12px]">
      {rows.length === 0 && (
        <div className="py-4 text-center text-zinc-500">No variables in scope.</div>
      )}
      <div className="space-y-1">
        {rows.map((row) => (
          <div
            key={row.key}
            className={
              "rounded-md border px-2 py-1.5 transition-colors " +
              (row.status === "added"
                ? "border-emerald-500/40 bg-emerald-500/[0.07]"
                : row.status === "changed"
                  ? "border-amber-500/40 bg-amber-500/[0.07]"
                  : row.status === "removed"
                    ? "border-rose-500/40 bg-rose-500/[0.05] opacity-60"
                    : "border-transparent bg-white/[0.02]")
            }
          >
            <div className="flex items-center gap-2">
              <span className="shrink-0 font-sans font-semibold text-zinc-100">
                {row.key}
              </span>
              {row.cur && (
                <span
                  className={
                    "rounded border px-1 text-[9px] font-sans uppercase tracking-wide " +
                    typeBadge(row.cur.type)
                  }
                >
                  {row.cur.type}
                </span>
              )}
              <span className="ml-auto flex items-center gap-1 text-[10px] font-sans">
                {row.status === "added" && (
                  <span className="flex items-center gap-0.5 text-emerald-400">
                    <Plus className="h-3 w-3" /> new
                  </span>
                )}
                {row.status === "changed" && (
                  <span className="flex items-center gap-0.5 text-amber-400">
                    <ArrowRight className="h-3 w-3" /> changed
                  </span>
                )}
                {row.status === "removed" && (
                  <span className="flex items-center gap-0.5 text-rose-400">
                    <Minus className="h-3 w-3" /> gone
                  </span>
                )}
              </span>
            </div>
            <div className="mt-1 break-words leading-relaxed">
              {row.status === "removed" ? (
                <span className="text-zinc-500 line-through">{renderValue(row.prev)}</span>
              ) : row.status === "changed" ? (
                <div className="space-y-0.5">
                  <div className="text-rose-300/60 line-through">
                    {renderValue(row.prev)}
                  </div>
                  <div>{renderValue(row.cur)}</div>
                </div>
              ) : (
                <div>{renderValue(row.cur)}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
