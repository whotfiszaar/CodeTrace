"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { SerializedValue, TraceStep } from "@/lib/python-tracer";

interface DataStructuresPanelProps {
  step: TraceStep | null;
  previousStep: TraceStep | null;
}

function isCollection(v: SerializedValue | null | undefined): v is SerializedValue {
  if (!v) return false;
  return ["dict", "list", "tuple", "set"].includes(v.type);
}

function primitiveLabel(v: SerializedValue): string {
  if (!v) return "-";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  return String(v.value);
}

function primitiveColor(v: SerializedValue): string {
  if (!v) return "text-zinc-400";
  if (v.type === "int" || v.type === "float") return "text-amber-600";
  if (v.type === "str") return "text-emerald-600";
  if (v.type === "bool") return "text-purple-600";
  return "text-zinc-600";
}

export function TreasurePanel({ step, previousStep }: DataStructuresPanelProps) {
  const collections = useMemo(() => {
    if (!step) return [];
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
        const order = (t: string) => (t === "dict" ? 0 : t === "list" ? 1 : t === "set" ? 2 : 3);
        return order(a.value.type) - order(b.value.type) || a.name.localeCompare(b.name);
      });
  }, [step, previousStep]);

  if (!step) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">Run the code to see data structures.</p>
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">No collections in scope.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="space-y-3">
        {collections.map((c) => {
          const val = c.value;
          const prevVal = c.prev;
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

          const changedKeys = new Set<string>();
          if (isDict) {
            curEntries.forEach(([k, v]) => {
              const prev = prevEntries.find(([pk]) => pk === k);
              if (!prev || JSON.stringify(prev[1]) !== JSON.stringify(v)) changedKeys.add(k);
            });
          }

          return (
            <div key={c.name} className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
              {/* Header */}
              <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50 px-3 py-2">
                <span className="font-mono text-[13px] font-semibold text-zinc-900">
                  {c.name}
                </span>
                <span className="rounded bg-zinc-200 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
                  {val.type}
                </span>
                <span className="ml-auto font-mono text-[11px] text-zinc-400">
                  {isDict ? curEntries.length : curItems.length} {isDict ? "keys" : "items"}
                </span>
              </div>

              {/* Contents */}
              <div className="p-3">
                {isDict && (
                  <div className="space-y-1">
                    <AnimatePresence mode="popLayout">
                      {curEntries.length === 0 && (
                        <div className="rounded border border-dashed border-zinc-200 py-3 text-center font-mono text-[12px] text-zinc-300">
                          {"{ }"}  empty
                        </div>
                      )}
                      {curEntries.map(([k, v]) => {
                        const isChanged = changedKeys.has(k);
                        const wasAdded = !prevEntries.find(([pk]) => pk === k);
                        return (
                          <motion.div
                            key={k}
                            layout
                            initial={{ opacity: 0, y: 2 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className={
                              "flex items-center gap-2 rounded px-2 py-1 font-mono text-[12px] " +
                              (wasAdded
                                ? "bg-emerald-50"
                                : isChanged
                                  ? "bg-amber-50"
                                  : "bg-zinc-50/50")
                            }
                          >
                            <span className="font-medium text-violet-600">{k}</span>
                            <span className="text-zinc-300">:</span>
                            <span className={primitiveColor(v as SerializedValue)}>
                              {primitiveLabel(v as SerializedValue)}
                            </span>
                            {wasAdded && (
                              <span className="ml-auto text-[10px] font-medium text-emerald-600">new</span>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}

                {(isList || isSet) && (
                  <div className="flex flex-wrap gap-1.5">
                    <AnimatePresence mode="popLayout">
                      {curItems.length === 0 && (
                        <div className="w-full rounded border border-dashed border-zinc-200 py-3 text-center font-mono text-[12px] text-zinc-300">
                          [ ]  empty
                        </div>
                      )}
                      {curItems.map((item, i) => {
                        const wasAdded = i >= prevItems.length;
                        const isChanged = !wasAdded && i < prevItems.length && JSON.stringify(prevItems[i]) !== JSON.stringify(item);
                        return (
                          <motion.div
                            key={i}
                            layout
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.15 }}
                            className={
                              "flex min-w-[40px] flex-col items-center rounded px-2 py-1 font-mono text-[12px] " +
                              (wasAdded
                                ? "bg-emerald-50"
                                : isChanged
                                  ? "bg-amber-50"
                                  : "bg-zinc-50")
                            }
                          >
                            {isList && (
                              <span className="text-[9px] text-zinc-400">[{i}]</span>
                            )}
                            <span className={primitiveColor(item as SerializedValue)}>
                              {primitiveLabel(item as SerializedValue)}
                            </span>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
