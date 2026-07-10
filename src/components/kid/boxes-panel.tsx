"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { SerializedValue, TraceStep } from "@/lib/python-tracer";

interface BoxesPanelProps {
  step: TraceStep | null;
  previousStep: TraceStep | null;
}

// Color mapping per type — makes each variable type visually distinct
function typeColors(type: string): { bg: string; border: string; text: string; badge: string; emoji: string } {
  switch (type) {
    case "int":
    case "float":
      return { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", badge: "bg-amber-100 text-amber-700", emoji: "🔢" };
    case "str":
      return { bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-700", badge: "bg-rose-100 text-rose-700", emoji: "✏️" };
    case "bool":
      return { bg: "bg-violet-50", border: "border-violet-200", text: "text-violet-700", badge: "bg-violet-100 text-violet-700", emoji: "🔘" };
    case "NoneType":
      return { bg: "bg-stone-50", border: "border-stone-200", text: "text-stone-500", badge: "bg-stone-100 text-stone-500", emoji: "🚫" };
    case "list":
      return { bg: "bg-sky-50", border: "border-sky-200", text: "text-sky-700", badge: "bg-sky-100 text-sky-700", emoji: "📋" };
    case "tuple":
      return { bg: "bg-cyan-50", border: "border-cyan-200", text: "text-cyan-700", badge: "bg-cyan-100 text-cyan-700", emoji: "📦" };
    case "dict":
      return { bg: "bg-violet-50", border: "border-violet-300", text: "text-violet-700", badge: "bg-violet-100 text-violet-700", emoji: "🗝️" };
    case "set":
      return { bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-700", badge: "bg-orange-100 text-orange-700", emoji: "🎒" };
    default:
      // Functions, classes, objects
      return { bg: "bg-teal-50", border: "border-teal-200", text: "text-teal-700", badge: "bg-teal-100 text-teal-700", emoji: "⚙️" };
  }
}

function valuePreview(v: SerializedValue): string {
  if (!v) return "—";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  if (v.type === "bool") return v.value ? "True" : "False";
  if (v.type === "int" || v.type === "float") return String(v.value);
  if (v.type === "list" || v.type === "tuple" || v.type === "set") {
    const items = Array.isArray(v.value) ? v.value : [];
    return items.length <= 3
      ? v.repr || "[]"
      : `[${items.slice(0, 3).map((i: any) => i?.repr || i?.value).join(", ")}, ... +${items.length - 3}]`;
  }
  if (v.type === "dict") {
    const entries = Object.entries(v.value || {});
    return entries.length === 0 ? "{}" : `{${entries.length} item${entries.length > 1 ? "s" : ""}}`;
  }
  // Functions and objects — show a short name
  const repr = v.repr || String(v.value);
  if (repr.startsWith("<function")) return "function ✓";
  if (repr.startsWith("<class")) return "class ✓";
  return repr.length > 20 ? repr.slice(0, 20) + "..." : repr;
}

export function BoxesPanel({ step, previousStep }: BoxesPanelProps) {
  const rows = useMemo(() => {
    if (!step) return [];
    // Merge locals + globals for display
    const curAll: Record<string, SerializedValue> = {
      ...(step.globals || {}),
      ...(step.locals || {}),
    };
    const prevAll: Record<string, SerializedValue> = {
      ...(previousStep?.globals || {}),
      ...(previousStep?.locals || {}),
    };
    const allKeys = Array.from(new Set([...Object.keys(curAll), ...Object.keys(prevAll)])).sort();
    return allKeys.map((key) => {
      const inCur = key in curAll;
      const inPrev = key in prevAll;
      let status: "added" | "removed" | "changed" | "unchanged" = "unchanged";
      if (inCur && !inPrev) status = "added";
      else if (!inCur && inPrev) status = "removed";
      else if (inCur && inPrev) {
        if (JSON.stringify(curAll[key]) !== JSON.stringify(prevAll[key])) status = "changed";
      }
      return {
        key,
        cur: inCur ? curAll[key] : null,
        prev: inPrev ? prevAll[key] : null,
        status,
      };
    }).filter((r) => r.cur && r.cur.type !== "function" && r.cur.type !== "type"); // hide raw functions in boxes
  }, [step, previousStep]);

  if (!step) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="text-4xl">📦</div>
        <p className="mt-2 font-display text-[14px] font-semibold text-stone-500">
          Your boxes will appear here!
        </p>
        <p className="mt-1 text-[12px] text-stone-400">
          Every variable Python creates gets its own labeled box.
        </p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="text-4xl opacity-50">📭</div>
        <p className="mt-2 font-display text-[14px] font-semibold text-stone-400">
          No boxes yet!
        </p>
        <p className="mt-1 text-[12px] text-stone-400">
          Python hasn't created any variables in this step.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {rows.map((row) => {
            const v = row.cur;
            const colors = v ? typeColors(v.type) : typeColors("NoneType");
            return (
              <motion.div
                key={row.key}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={`relative rounded-xl border-2 ${colors.border} ${colors.bg} p-2.5 ${
                  row.status === "changed" ? "ring-2 ring-amber-300" : ""
                }`}
              >
                {/* Status indicator */}
                {row.status === "added" && (
                  <div className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-bold text-white shadow-sm">
                    +
                  </div>
                )}
                {row.status === "changed" && (
                  <div className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-white shadow-sm">
                    ✏
                  </div>
                )}

                {/* Box label (variable name) */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[14px]">{colors.emoji}</span>
                  <span className="font-display text-[14px] font-bold text-stone-700 truncate">
                    {row.key}
                  </span>
                </div>

                {/* Type badge */}
                {v && (
                  <span className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${colors.badge}`}>
                    {v.type}
                  </span>
                )}

                {/* Value */}
                <div className="mt-1.5">
                  {row.status === "changed" && row.prev ? (
                    <div>
                      <span className="font-mono text-[12px] text-stone-400 line-through">
                        {valuePreview(row.prev)}
                      </span>
                      <span className="px-1 text-stone-300">→</span>
                      <span className={`font-mono text-[13px] font-semibold ${colors.text}`}>
                        {valuePreview(v)}
                      </span>
                    </div>
                  ) : (
                    <span className={`font-mono text-[13px] font-semibold ${colors.text} break-all`}>
                      {valuePreview(v)}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
