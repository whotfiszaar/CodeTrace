"use client";

import { useMemo } from "react";
import type { SerializedValue, TraceStep } from "@/lib/python-tracer";
import { Database, Eye, ArrowRight } from "lucide-react";

interface MemoryPanelProps {
  step: TraceStep | null;
  previousStep: TraceStep | null;
}

function isCollection(v: SerializedValue | null | undefined): v is SerializedValue {
  if (!v) return false;
  return ["dict", "list", "tuple", "set"].includes(v.type);
}

function changedKeys(
  cur: Record<string, any> | null,
  prev: Record<string, any> | null,
): Set<string> {
  const out = new Set<string>();
  if (cur && prev) {
    for (const k of Object.keys(cur)) {
      if (!(k in prev) || JSON.stringify(prev[k]) !== JSON.stringify(cur[k])) {
        out.add(k);
      }
    }
  } else if (cur) {
    for (const k of Object.keys(cur)) out.add(k);
  }
  return out;
}

function changedIndices(cur: any[] | null, prev: any[] | null): Set<number> {
  const out = new Set<number>();
  if (cur && prev) {
    cur.forEach((v, i) => {
      if (i >= prev.length || JSON.stringify(prev[i]) !== JSON.stringify(v)) {
        out.add(i);
      }
    });
  } else if (cur) {
    cur.forEach((_, i) => out.add(i));
  }
  return out;
}

function primitiveLabel(v: SerializedValue): string {
  if (!v) return "—";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  return String(v.value);
}

export function MemoryPanel({ step, previousStep }: MemoryPanelProps) {
  const collections = useMemo(() => {
    if (!step) return [];
    // Merge locals + globals so module-level collections (e.g. fibonacci_cache)
    // show up even when we're inside a function call.
    const curAll: Record<string, SerializedValue> = {
      ...(step.globals || {}),
      ...(step.locals || {}),
    };
    const prevAll: Record<string, SerializedValue> = {
      ...(previousStep?.globals || {}),
      ...(previousStep?.locals || {}),
    };
    return Object.entries(curAll)
      .filter(([, v]) => isCollection(v))
      .map(([name, val]) => ({
        name,
        value: val as SerializedValue,
        prev: (prevAll[name] as SerializedValue) || null,
      }))
      .sort((a, b) => {
        // Sort: dicts first (most interesting for caching), then by name
        const order = (t: string) =>
          t === "dict" ? 0 : t === "list" ? 1 : t === "set" ? 2 : 3;
        return order(a.value.type) - order(b.value.type) || a.name.localeCompare(b.name);
      });
  }, [step, previousStep]);

  if (!step) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-zinc-500">
        Run the code to inspect data structures in memory.
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-4 text-center text-sm text-zinc-500">
        <Database className="mb-2 h-8 w-8 opacity-30" />
        <div>No collection variables in scope yet.</div>
        <div className="mt-1 text-xs text-zinc-600">
          dicts, lists, tuples and sets will appear here as they are created.
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-3 py-3">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-500">
        <Eye className="h-3 w-3" /> Watching {collections.length} data structure
        {collections.length === 1 ? "" : "s"}
      </div>
      <div className="space-y-3">
        {collections.map((c) => {
          const prevVal = c.prev;
          const val = c.value;
          const isDict = val.type === "dict";
          const isList = val.type === "list" || val.type === "tuple";
          const isSet = val.type === "set";
          const curEntries = isDict ? Object.entries(val.value || {}) : [];
          const curItems = isList || isSet ? (val.value as any[]) || [] : [];
          const prevEntries =
            isDict && prevVal && prevVal.type === "dict"
              ? Object.entries(prevVal.value || {})
              : [];
          const prevItems =
            (isList || isSet) && prevVal && (prevVal.type === "list" || prevVal.type === "tuple" || prevVal.type === "set")
              ? (prevVal.value as any[]) || []
              : [];

          const changed = isDict
            ? changedKeys(Object.fromEntries(curEntries), Object.fromEntries(prevEntries))
            : changedIndices(curItems, prevItems);

          return (
            <div
              key={c.name}
              className="rounded-lg border border-white/5 bg-white/[0.02] p-3"
            >
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={
                    "rounded border px-1.5 py-0.5 text-[10px] font-mono uppercase " +
                    (isDict
                      ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                      : isList
                        ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                        : "border-orange-500/30 bg-orange-500/10 text-orange-300")
                  }
                >
                  {val.type}
                </span>
                <span className="font-mono text-[13px] font-semibold text-zinc-100">
                  {c.name}
                </span>
                <span className="ml-auto font-mono text-[11px] text-zinc-500">
                  {isDict ? `${curEntries.length} items` : `${curItems.length} items`}
                </span>
              </div>

              {/* Render dict as a grid of key→value cards */}
              {isDict && (
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {curEntries.length === 0 && (
                    <div className="col-span-full rounded border border-dashed border-white/10 py-3 text-center text-[11px] text-zinc-600">
                      empty {val.type}
                    </div>
                  )}
                  {curEntries.map(([k, v], i) => {
                    const isChanged = changed.has(k);
                    const prevValForK = prevEntries.find(([pk]) => pk === k)?.[1];
                    const wasAdded = !prevValForK;
                    return (
                      <div
                        key={k}
                        className={
                          "flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition-colors " +
                          (wasAdded
                            ? "border-emerald-500/40 bg-emerald-500/[0.10]"
                            : isChanged
                              ? "border-amber-500/40 bg-amber-500/[0.10]"
                              : "border-white/5 bg-white/[0.02]")
                        }
                      >
                        <span className="font-semibold text-violet-300">{k}</span>
                        {wasAdded ? (
                          <ArrowRight className="h-3 w-3 text-emerald-400" />
                        ) : isChanged ? (
                          <ArrowRight className="h-3 w-3 text-amber-400" />
                        ) : (
                          <span className="text-zinc-600">:</span>
                        )}
                        {isChanged && prevValForK ? (
                          <span className="flex items-center gap-1 truncate">
                            <span className="text-rose-300/50 line-through">
                              {primitiveLabel(prevValForK as SerializedValue)}
                            </span>
                            <span className="text-zinc-500">→</span>
                            <span className="text-emerald-300">
                              {primitiveLabel(v as SerializedValue)}
                            </span>
                          </span>
                        ) : (
                          <span className="truncate text-emerald-300">
                            {primitiveLabel(v as SerializedValue)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Render list/set as a horizontal array of cells */}
              {(isList || isSet) && (
                <div className="flex flex-wrap gap-1">
                  {curItems.length === 0 && (
                    <div className="w-full rounded border border-dashed border-white/10 py-3 text-center text-[11px] text-zinc-600">
                      empty {val.type}
                    </div>
                  )}
                  {curItems.map((item, i) => {
                    const isChanged = changed.has(i);
                    const wasAdded = i >= prevItems.length;
                    return (
                      <div
                        key={i}
                        className={
                          "flex min-w-9 flex-col items-center rounded-md border px-2 py-1 font-mono text-[11px] transition-colors " +
                          (wasAdded
                            ? "border-emerald-500/40 bg-emerald-500/[0.10]"
                            : isChanged
                              ? "border-amber-500/40 bg-amber-500/[0.10]"
                              : "border-white/5 bg-white/[0.02]")
                        }
                      >
                        {isList && (
                          <span className="text-[9px] text-zinc-600">[{i}]</span>
                        )}
                        <span className="text-emerald-300">
                          {primitiveLabel(item as SerializedValue)}
                        </span>
                      </div>
                    );
                  })}
                  {isSet && (
                    <span className="self-center text-[10px] text-zinc-600">
                      {" "}
                      (unordered)
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
