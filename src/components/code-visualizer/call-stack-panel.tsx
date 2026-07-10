"use client";

import { useMemo } from "react";
import type { TraceStep } from "@/lib/python-tracer";
import { CornerDownRight, ArrowUp, ArrowDown } from "lucide-react";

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
}

export function CallStackPanel({ step, steps, onJumpToStep }: CallStackPanelProps) {
  const frames = useMemo<StackFrame[]>(() => {
    if (!step) return [];
    // Walk back through steps to reconstruct the call stack at this point
    // Strategy: track call/return events up to current step
    const stack: { callId: number; funcName: string; enterStep: number }[] = [];
    for (let i = 0; i <= step.step && i < steps.length; i++) {
      const s = steps[i];
      if (s.type === "call") {
        stack.push({ callId: s.callId, funcName: s.funcName, enterStep: i });
      } else if (s.type === "return") {
        // pop matching call
        const idx = stack.findIndex((f) => f.callId === s.callId);
        if (idx >= 0) {
          stack.splice(idx, 1);
        }
      }
    }
    // Most recent call is the innermost frame
    // For each frame, find the most recent step (up to current step) that belongs to that call
    return stack
      .map((f) => {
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
        };
      })
      .reverse(); // outermost first
  }, [step, steps]);

  if (!step) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-zinc-500">
        Run the code to see the call stack.
      </div>
    );
  }

  if (frames.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-zinc-500">
        Empty call stack (running in module scope).
      </div>
    );
  }

  const maxDepth = Math.max(...steps.map((s) => s.callStackDepth), 1);

  return (
    <div className="h-full overflow-y-auto px-3 py-3">
      {/* Depth indicator */}
      <div className="mb-3 flex items-center justify-between rounded-md border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
        <span className="text-zinc-400">Call depth</span>
        <span className="flex items-center gap-1.5 font-mono">
          <span className="text-emerald-400">{frames.length}</span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-500">peak {maxDepth}</span>
        </span>
      </div>

      <div className="space-y-1.5">
        {frames.map((frame, i) => {
          const depth = frames.length - 1 - i; // 0 = outermost
          const indent = depth * 12;
          const localCount = Object.keys(frame.locals).filter(
            (k) => !k.startsWith("_") && k !== "self",
          ).length;
          const selfParam = frame.locals["self"];
          return (
            <button
              key={`${frame.callId}-${i}`}
              onClick={() => onJumpToStep?.(frame.enterStep)}
              className={
                "group relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left transition-all hover:scale-[1.005] " +
                (frame.isCurrent
                  ? "border-emerald-500/50 bg-emerald-500/[0.08] shadow-[0_0_0_1px_rgba(16,185,129,0.15)]"
                  : "border-white/5 bg-white/[0.02] hover:border-white/10 hover:bg-white/[0.04]")
              }
              style={{ marginLeft: `${indent}px` }}
            >
              {/* connector arrow */}
              {depth > 0 && (
                <div className="absolute -left-3 top-1/2 -translate-y-1/2 text-zinc-600">
                  <CornerDownRight className="h-3 w-3" />
                </div>
              )}
              <div className="flex items-center gap-2">
                <span
                  className={
                    "inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[10px] font-bold " +
                    (frame.isCurrent
                      ? "bg-emerald-500/30 text-emerald-200"
                      : "bg-white/5 text-zinc-400")
                  }
                >
                  {frame.callId}
                </span>
                <span
                  className={
                    "font-mono text-[13px] font-semibold " +
                    (frame.isCurrent ? "text-emerald-300" : "text-zinc-200")
                  }
                >
                  {frame.funcName}
                  <span className="text-zinc-500">()</span>
                </span>
                {selfParam && (
                  <span className="rounded bg-violet-500/15 px-1 text-[10px] text-violet-300">
                    {selfParam.repr || selfParam.type}
                  </span>
                )}
                <span className="ml-auto font-mono text-[10px] text-zinc-500">
                  line {frame.lineNo}
                </span>
              </div>
              {/* locals summary */}
              <div className="mt-1.5 flex flex-wrap gap-1">
                {Object.entries(frame.locals)
                  .filter(([k]) => !k.startsWith("_"))
                  .slice(0, 6)
                  .map(([k, v]) => (
                    <span
                      key={k}
                      className="rounded bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
                    >
                      <span className="text-zinc-400">{k}=</span>
                      <span className="text-emerald-300/90">
                        {v?.repr ?? (v as any)?.value ?? "—"}
                      </span>
                    </span>
                  ))}
                {localCount > 6 && (
                  <span className="rounded bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-500">
                    +{localCount - 6} more
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
