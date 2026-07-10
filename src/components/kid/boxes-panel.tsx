"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { SerializedValue, TraceStep } from "@/lib/python-tracer";

interface VariablesPanelProps {
  step: TraceStep | null;
  previousStep: TraceStep | null;
}

function typeColor(type: string): string {
  switch (type) {
    case "int":
    case "float":
      return "text-amber-600";
    case "str":
      return "text-emerald-600";
    case "bool":
      return "text-purple-600";
    case "NoneType":
      return "text-zinc-400";
    case "list":
    case "tuple":
      return "text-blue-600";
    case "dict":
      return "text-violet-600";
    case "set":
      return "text-orange-600";
    default:
      return "text-zinc-600";
  }
}

function typeLabel(type: string): string {
  switch (type) {
    case "int": return "int";
    case "float": return "float";
    case "str": return "str";
    case "bool": return "bool";
    case "NoneType": return "None";
    case "list": return "list";
    case "tuple": return "tuple";
    case "dict": return "dict";
    case "set": return "set";
    default: return type;
  }
}

function valuePreview(v: SerializedValue): string {
  if (!v) return "-";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  if (v.type === "bool") return v.value ? "True" : "False";
  if (v.type === "int" || v.type === "float") return String(v.value);
  if (v.type === "list" || v.type === "tuple" || v.type === "set") {
    const items = Array.isArray(v.value) ? v.value : [];
    if (items.length <= 4) return v.repr || "[]";
    return `[${items.slice(0, 4).map((i: any) => i?.repr || i?.value).join(", ")}, ... +${items.length - 4}]`;
  }
  if (v.type === "dict") {
    const entries = Object.entries(v.value || {});
    return entries.length === 0 ? "{}" : `{${entries.length} ${entries.length === 1 ? "key" : "keys"}}`;
  }
  const repr = v.repr || String(v.value);
  if (repr.startsWith("<function")) return "<function>";
  if (repr.startsWith("<class")) return "<class>";
  return repr.length > 24 ? repr.slice(0, 24) + "..." : repr;
}

export function BoxesPanel({ step, previousStep }: VariablesPanelProps) {
  const rows = useMemo(() => {
    if (!step) return [];
    const curAll: Record<string, SerializedValue> = {
      ...(step.globals || {}),
      ...(step.locals || {}),
    };
    const prevAll: Record<string, SerializedValue> = {
      ...(previousStep?.globals || {}),
      ...(previousStep?.locals || {}),
    };
    const allKeys = Array.from(new Set([...Object.keys(curAll), ...Object.keys(prevAll)])).sort();
    return allKeys
      .map((key) => {
        const inCur = key in curAll;
        const inPrev = key in prevAll;
        let status: "added" | "removed" | "changed" | "unchanged" = "unchanged";
        if (inCur && !inPrev) status = "added";
        else if (!inCur && inPrev) status = "removed";
        else if (inCur && inPrev) {
          if (JSON.stringify(curAll[key]) !== JSON.stringify(prevAll[key])) status = "changed";
        }
        return { key, cur: inCur ? curAll[key] : null, prev: inPrev ? prevAll[key] : null, status };
      })
      .filter((r) => r.cur && r.cur.type !== "function" && r.cur.type !== "type");
  }, [step, previousStep]);

  if (!step) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">Run the code to see variables.</p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">No variables in scope.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="space-y-1.5">
        <AnimatePresence mode="popLayout">
          {rows.map((row) => {
            const v = row.cur;
            return (
              <motion.div
                key={row.key}
                layout
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={
                  "flex items-center gap-3 rounded-md border px-3 py-2 " +
                  (row.status === "added"
                    ? "border-emerald-200 bg-emerald-50/50"
                    : row.status === "changed"
                      ? "border-amber-200 bg-amber-50/50"
                      : "border-zinc-200 bg-white")
                }
              >
                {/* Variable name */}
                <div className="w-28 shrink-0">
                  <span className="font-mono text-[13px] font-medium text-zinc-900">
                    {row.key}
                  </span>
                </div>

                {/* Type */}
                {v && (
                  <div className="w-14 shrink-0">
                    <span className={"font-mono text-[11px] " + typeColor(v.type)}>
                      {typeLabel(v.type)}
                    </span>
                  </div>
                )}

                {/* Value */}
                <div className="min-w-0 flex-1 truncate">
                  {row.status === "changed" && row.prev ? (
                    <span className="font-mono text-[13px]">
                      <span className="text-zinc-400 line-through">{valuePreview(row.prev)}</span>
                      <span className="mx-1 text-zinc-300">{"->"}</span>
                      <span className={typeColor(v?.type || "")}>{valuePreview(v!)}</span>
                    </span>
                  ) : (
                    <span className={"font-mono text-[13px] " + typeColor(v?.type || "")}>
                      {valuePreview(v!)}
                    </span>
                  )}
                </div>

                {/* Status indicator */}
                {row.status === "added" && (
                  <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                    new
                  </span>
                )}
                {row.status === "changed" && (
                  <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                    changed
                  </span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
