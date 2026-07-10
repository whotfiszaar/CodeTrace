"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { TraceStep } from "@/lib/python-tracer";

interface CallStackPanelProps {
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

function paramSummary(locals: Record<string, any>): string {
  const entries = Object.entries(locals).filter(
    ([k]) => !k.startsWith("_") && k !== "self",
  );
  if (entries.length === 0) return "";
  return entries.map(([k, v]) => `${k}=${v?.repr ?? (v as any)?.value ?? "?"}`).join(", ");
}

export function CallsPanel({ step, steps, onJumpToStep }: CallStackPanelProps) {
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
          depth: idx,
        };
      })
      .reverse();
  }, [step, steps]);

  const maxDepth = Math.max(...steps.map((s) => s.callStackDepth), 0);
  const totalCalls = steps.filter((s) => s.type === "call").length;

  if (!step) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">Run the code to see the call stack.</p>
      </div>
    );
  }

  if (frames.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">Running in module scope (not inside a function).</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      {/* Stats bar */}
      <div className="mb-3 grid grid-cols-3 gap-2">
        <div className="rounded-md border border-zinc-200 bg-white px-3 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">Depth</div>
          <div className="font-mono text-[16px] font-semibold text-zinc-900">
            {frames.length}
          </div>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-3 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">Peak</div>
          <div className="font-mono text-[16px] font-semibold text-zinc-900">
            {maxDepth}
          </div>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-3 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">Calls</div>
          <div className="font-mono text-[16px] font-semibold text-zinc-900">
            {totalCalls}
          </div>
        </div>
      </div>

      {/* Stack frames */}
      <div className="space-y-1">
        <AnimatePresence mode="popLayout">
          {frames.map((frame, i) => {
            const params = paramSummary(frame.locals);
            return (
              <motion.button
                key={`${frame.callId}-${frame.depth}`}
                layout
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.15 }}
                onClick={() => onJumpToStep?.(frame.enterStep)}
                className={
                  "w-full overflow-hidden rounded-md border px-3 py-2 text-left transition-colors " +
                  (frame.isCurrent
                    ? "border-blue-300 bg-blue-50/60"
                    : "border-zinc-200 bg-white hover:bg-zinc-50")
                }
                style={{ marginLeft: `${frame.depth * 12}px` }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={
                      "h-1.5 w-1.5 shrink-0 rounded-full " +
                      (frame.isCurrent ? "bg-blue-500" : "bg-zinc-300")
                    }
                  />
                  <span className="font-mono text-[13px] font-medium text-zinc-900">
                    {frame.funcName === "<module>" ? "<module>" : `${frame.funcName}()`}
                  </span>
                  {frame.isCurrent && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                      current
                    </span>
                  )}
                  <span className="ml-auto shrink-0 font-mono text-[11px] text-zinc-400">
                    line {frame.lineNo}
                  </span>
                </div>
                {params && (
                  <div className="mt-0.5 truncate pl-3.5 font-mono text-[11px] text-zinc-500">
                    {params}
                  </div>
                )}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
