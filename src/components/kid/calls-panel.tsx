"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { TraceStep } from "@/lib/python-tracer";

interface CallsPanelProps {
  step: TraceStep | null;
  steps: TraceStep[];
  onJumpToStep?: (stepIndex: number) => void;
}

interface StackFrame {
  callId: number;
  funcName: string;
  lineNo: number;
  enterStep: number;
  locals: Record<string, any>;
  isCurrent: boolean;
  depth: number;
}

// Friendly colors for nested frames — outer to inner
const frameColors = [
  { bg: "bg-emerald-50",   border: "border-emerald-200",   accent: "text-emerald-600",   dot: "bg-emerald-400" },
  { bg: "bg-sky-50",       border: "border-sky-200",       accent: "text-sky-600",       dot: "bg-sky-400" },
  { bg: "bg-amber-50",     border: "border-amber-200",     accent: "text-amber-600",     dot: "bg-amber-400" },
  { bg: "bg-violet-50",    border: "border-violet-200",    accent: "text-violet-600",    dot: "bg-violet-400" },
  { bg: "bg-rose-50",      border: "border-rose-200",      accent: "text-rose-600",      dot: "bg-rose-400" },
  { bg: "bg-teal-50",      border: "border-teal-200",      accent: "text-teal-600",      dot: "bg-teal-400" },
  { bg: "bg-orange-50",    border: "border-orange-200",    accent: "text-orange-600",    dot: "bg-orange-400" },
];

function paramSummary(locals: Record<string, any>): string {
  const entries = Object.entries(locals).filter(
    ([k]) => !k.startsWith("_") && k !== "self",
  );
  if (entries.length === 0) return "";
  return entries
    .map(([k, v]) => `${k}=${v?.repr ?? (v as any)?.value ?? "?"}`)
    .join(", ");
}

export function CallsPanel({ step, steps, onJumpToStep }: CallsPanelProps) {
  const frames = useMemo<StackFrame[]>(() => {
    if (!step) return [];
    const stack: { callId: number; funcName: string; enterStep: number }[] = [];
    for (let i = 0; i <= step.step && i < steps.length; i++) {
      const s = steps[i];
      if (s.type === "call") {
        stack.push({ callId: s.callId, funcName: s.funcName, enterStep: i });
      } else if (s.type === "return") {
        const idx = stack.findIndex((f) => f.callId === s.callId);
        if (idx >= 0) stack.splice(idx, 1);
      }
    }
    return stack
      .map((f, idx) => {
        let lastLineStep: TraceStep | null = null;
        for (let i = step.step; i >= f.enterStep; i--) {
          const s = steps[i];
          if (s.callId === f.callId && (s.type === "line" || s.type === "call")) {
            lastLineStep = s;
            break;
          }
        }
        return {
          callId: f.callId,
          funcName: f.funcName,
          lineNo: lastLineStep?.lineNo ?? steps[f.enterStep].lineNo,
          enterStep: f.enterStep,
          locals: lastLineStep?.locals ?? steps[f.enterStep].locals,
          isCurrent: step.callId === f.callId,
          depth: idx, // 0 = outermost
        };
      })
      .reverse(); // outermost first
  }, [step, steps]);

  if (!step) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="text-4xl">📚</div>
        <p className="mt-2 font-display text-[14px] font-semibold text-stone-500">
          The call stack will show here!
        </p>
        <p className="mt-1 text-[12px] text-stone-400">
          When functions call functions, you'll see them stack up like nesting dolls.
        </p>
      </div>
    );
  }

  if (frames.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="text-4xl opacity-50">🤷</div>
        <p className="mt-2 font-display text-[14px] font-semibold text-stone-400">
          Not inside any function
        </p>
        <p className="mt-1 text-[12px] text-stone-400">
          Right now Python is running the main program (not inside a function).
        </p>
      </div>
    );
  }

  const maxDepth = Math.max(...steps.map((s) => s.callStackDepth), 1);
  const totalCalls = steps.filter((s) => s.type === "call").length;

  return (
    <div className="h-full overflow-y-auto p-3">
      {/* Depth indicator */}
      <div className="mb-3 flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="text-lg">🎯</span>
          <div>
            <div className="font-display text-[18px] font-bold leading-none text-emerald-500">
              {frames.length}
            </div>
            <div className="text-[10px] text-stone-400">deep now</div>
          </div>
        </div>
        <div className="h-8 w-px bg-stone-200" />
        <div className="flex items-center gap-1.5">
          <span className="text-lg">🏔️</span>
          <div>
            <div className="font-display text-[18px] font-bold leading-none text-amber-500">
              {maxDepth}
            </div>
            <div className="text-[10px] text-stone-400">deepest ever</div>
          </div>
        </div>
        <div className="h-8 w-px bg-stone-200" />
        <div className="flex items-center gap-1.5">
          <span className="text-lg">📞</span>
          <div>
            <div className="font-display text-[18px] font-bold leading-none text-sky-500">
              {totalCalls}
            </div>
            <div className="text-[10px] text-stone-400">total calls</div>
          </div>
        </div>
      </div>

      {/* Stack frames — nested like Russian dolls */}
      <div className="space-y-1.5">
        <AnimatePresence mode="popLayout">
          {frames.map((frame, i) => {
            const colors = frameColors[frame.depth % frameColors.length];
            const params = paramSummary(frame.locals);
            return (
              <motion.button
                key={`${frame.callId}-${frame.depth}`}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                onClick={() => onJumpToStep?.(frame.enterStep)}
                className={`relative w-full overflow-hidden rounded-xl border-2 px-3 py-2 text-left transition-transform hover:scale-[1.01] ${
                  frame.isCurrent
                    ? `${colors.border} ${colors.bg} shadow-md ring-2 ring-emerald-300/40`
                    : `${colors.border} ${colors.bg} opacity-80 hover:opacity-100`
                }`}
                style={{ marginLeft: `${frame.depth * 10}px` }}
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${colors.dot} ${frame.isCurrent ? "animate-pulse" : ""}`} />
                  <span className="font-display text-[14px] font-bold text-stone-700">
                    {frame.funcName === "<module>" ? "main program" : `${frame.funcName}()`}
                  </span>
                  {frame.isCurrent && (
                    <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      ← here now
                    </span>
                  )}
                  <span className="ml-auto font-mono text-[10px] text-stone-400">
                    line {frame.lineNo}
                  </span>
                </div>
                {params && (
                  <div className="mt-1 truncate font-mono text-[11px] text-stone-500">
                    inputs: {params}
                  </div>
                )}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      {frames.length > 1 && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed text-emerald-700">
          💡 Each box is a function that called the next one. When a function finishes, it pops off and we go back to the one above!
        </p>
      )}
    </div>
  );
}
