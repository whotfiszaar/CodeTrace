"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { SerializedValue, TraceStep } from "@/lib/python-tracer";

interface TreasurePanelProps {
  step: TraceStep | null;
  previousStep: TraceStep | null;
}

function isCollection(v: SerializedValue | null | undefined): v is SerializedValue {
  if (!v) return false;
  return ["dict", "list", "tuple", "set"].includes(v.type);
}

function primitiveLabel(v: SerializedValue): string {
  if (!v) return "—";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  return String(v.value);
}

function primitiveColor(v: SerializedValue): string {
  if (!v) return "text-stone-400";
  if (v.type === "int" || v.type === "float") return "text-amber-600";
  if (v.type === "str") return "text-rose-600";
  if (v.type === "bool") return "text-violet-600";
  return "text-stone-600";
}

export function TreasurePanel({ step, previousStep }: TreasurePanelProps) {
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
        const order = (t: string) =>
          t === "dict" ? 0 : t === "list" ? 1 : t === "set" ? 2 : 3;
        return order(a.value.type) - order(b.value.type) || a.name.localeCompare(b.name);
      });
  }, [step, previousStep]);

  if (!step) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="text-4xl">💎</div>
        <p className="mt-2 font-display text-[14px] font-semibold text-stone-500">
          Your treasure will appear here!
        </p>
        <p className="mt-1 text-[12px] text-stone-400">
          Lists, dictionaries, and other collections show up like treasure chests you can peek inside.
        </p>
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="text-4xl opacity-50">📭</div>
        <p className="mt-2 font-display text-[14px] font-semibold text-stone-400">
          No treasure chests yet!
        </p>
        <p className="mt-1 text-[12px] text-stone-400">
          When Python creates a list, dict, or set, you'll see it here.
        </p>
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
            <div
              key={c.name}
              className="overflow-hidden rounded-2xl border-2 border-violet-200 bg-gradient-to-b from-violet-50 to-white shadow-sm"
            >
              {/* Treasure chest header */}
              <div className="flex items-center gap-2 bg-gradient-to-r from-violet-400 to-violet-500 px-3 py-2">
                <span className="text-lg">{isDict ? "🗝️" : isList ? "📋" : "🎒"}</span>
                <span className="font-display text-[14px] font-bold text-white">
                  {c.name}
                </span>
                <span className="ml-auto rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  {val.type}
                </span>
                <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold text-white">
                  {isDict ? curEntries.length : curItems.length} items
                </span>
              </div>

              {/* Treasure contents */}
              <div className="p-3">
                {isDict && (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <AnimatePresence mode="popLayout">
                      {curEntries.length === 0 && (
                        <div className="col-span-full rounded-xl border-2 border-dashed border-violet-200 py-4 text-center text-[12px] text-violet-400">
                          📭 The treasure chest is empty
                        </div>
                      )}
                      {curEntries.map(([k, v], i) => {
                        const isChanged = changedKeys.has(k);
                        const wasAdded = !prevEntries.find(([pk]) => pk === k);
                        const prevValForK = prevEntries.find(([pk]) => pk === k)?.[1];
                        return (
                          <motion.div
                            key={k}
                            layout
                            initial={{ opacity: 0, scale: 0.7, y: -5 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.7 }}
                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                            className={`flex items-center gap-1.5 rounded-lg border-2 px-2 py-1.5 ${
                              wasAdded
                                ? "border-emerald-300 bg-emerald-50"
                                : isChanged
                                  ? "border-amber-300 bg-amber-50"
                                  : "border-violet-100 bg-white"
                            }`}
                          >
                            <span className="text-[12px]">🔑</span>
                            <span className="font-mono text-[12px] font-bold text-violet-600">
                              {k}
                            </span>
                            <span className="text-stone-300">→</span>
                            {isChanged && prevValForK ? (
                              <span className={`font-mono text-[12px] font-semibold ${primitiveColor(v as SerializedValue)}`}>
                                {primitiveLabel(v as SerializedValue)}
                              </span>
                            ) : (
                              <span className={`font-mono text-[12px] font-semibold ${primitiveColor(v as SerializedValue)}`}>
                                {primitiveLabel(v as SerializedValue)}
                              </span>
                            )}
                            {wasAdded && (
                              <span className="ml-auto text-[10px]">✨</span>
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
                        <div className="w-full rounded-xl border-2 border-dashed border-sky-200 py-4 text-center text-[12px] text-sky-400">
                          📭 Empty
                        </div>
                      )}
                      {curItems.map((item, i) => {
                        const wasAdded = i >= prevItems.length;
                        const isChanged = !wasAdded && i < prevItems.length && JSON.stringify(prevItems[i]) !== JSON.stringify(item);
                        return (
                          <motion.div
                            key={i}
                            layout
                            initial={{ opacity: 0, scale: 0.7 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.7 }}
                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                            className={`flex min-w-[44px] flex-col items-center rounded-lg border-2 px-2 py-1.5 ${
                              wasAdded
                                ? "border-emerald-300 bg-emerald-50"
                                : isChanged
                                  ? "border-amber-300 bg-amber-50"
                                  : "border-sky-100 bg-white"
                            }`}
                          >
                            {isList && (
                              <span className="text-[9px] font-bold text-stone-400">
                                [{i}]
                              </span>
                            )}
                            <span className={`font-mono text-[12px] font-semibold ${primitiveColor(item as SerializedValue)}`}>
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
