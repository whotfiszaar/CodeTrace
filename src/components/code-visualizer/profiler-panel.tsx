"use client";

import { useMemo, useState } from "react";
import type { FunctionStat, TraceResult } from "@/lib/python-tracer";
import { Activity, Clock, Repeat, Zap } from "lucide-react";

interface ProfilerPanelProps {
  result: TraceResult | null;
  currentStep: number | null;
  onJumpToStep?: (stepIndex: number) => void;
}

function formatMs(ms: number): string {
  if (ms < 0.01) return "<0.01ms";
  if (ms < 1) return ms.toFixed(3) + "ms";
  if (ms < 100) return ms.toFixed(2) + "ms";
  if (ms < 1000) return ms.toFixed(1) + "ms";
  return (ms / 1000).toFixed(2) + "s";
}

export function ProfilerPanel({ result, currentStep, onJumpToStep }: ProfilerPanelProps) {
  const [selectedFn, setSelectedFn] = useState<string | null>(null);

  const sorted = useMemo(() => {
    if (!result) return [];
    return Object.values(result.functionStats).sort((a, b) => b.totalTimeMs - a.totalTimeMs);
  }, [result]);

  const maxTotal = useMemo(() => {
    if (sorted.length === 0) return 1;
    return Math.max(...sorted.map((f) => f.totalTimeMs), 0.001);
  }, [sorted]);

  if (!result) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-zinc-500">
        Run the code to see profiling data.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-3 py-3">
      {/* summary cards */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-500">
            <Clock className="h-3 w-3" /> Total time
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-emerald-300">
            {formatMs(result.totalTimeMs)}
          </div>
        </div>
        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-500">
            <Activity className="h-3 w-3" /> Total steps
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-zinc-200">
            {result.steps.length.toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-500">
            <Repeat className="h-3 w-3" /> Func calls
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-sky-300">
            {sorted.reduce((a, f) => a + f.callCount, 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-500">
            <Zap className="h-3 w-3" /> Peak depth
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-fuchsia-300">
            {result.maxCallDepth}
          </div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="py-4 text-center text-sm text-zinc-500">
          No function calls were recorded.
        </div>
      ) : (
        <>
          <div className="mb-2 text-[10px] uppercase tracking-wide text-zinc-500">
            Hot paths (sorted by total time)
          </div>
          <div className="space-y-1.5">
            {sorted.map((fn) => {
              const pct = (fn.totalTimeMs / maxTotal) * 100;
              const selfPct = (fn.selfTimeMs / fn.totalTimeMs) * 100;
              const isSelected = selectedFn === fn.name;
              return (
                <div key={fn.name}>
                  <button
                    onClick={() => setSelectedFn(isSelected ? null : fn.name)}
                    className={
                      "w-full overflow-hidden rounded-lg border px-3 py-2 text-left transition-colors " +
                      (isSelected
                        ? "border-emerald-500/50 bg-emerald-500/[0.06]"
                        : "border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]")
                    }
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-zinc-100">
                        {fn.name}
                        <span className="text-zinc-500">()</span>
                      </span>
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-mono text-sky-300">
                        ×{fn.callCount}
                      </span>
                      <span className="ml-auto font-mono text-[11px] text-emerald-300">
                        {formatMs(fn.totalTimeMs)}
                      </span>
                    </div>
                    {/* total bar */}
                    <div className="relative mt-1.5 h-2 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-500/60 to-emerald-400"
                        style={{ width: `${pct}%` }}
                      />
                      {/* self portion overlay */}
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-amber-400/80"
                        style={{ width: `${(pct * selfPct) / 100}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500">
                      <span>
                        <span className="text-amber-400">self</span>{" "}
                        {formatMs(fn.selfTimeMs)}
                        {" ("}
                        {selfPct.toFixed(0)}
                        {"%)"}
                      </span>
                      <span>
                        avg {formatMs(fn.totalTimeMs / Math.max(fn.callCount, 1))} / call
                      </span>
                    </div>
                  </button>

                  {isSelected && (
                    <div className="mt-1 rounded-md border border-white/5 bg-black/30 p-2">
                      <div className="mb-1 text-[10px] uppercase tracking-wide text-zinc-500">
                        Call timeline ({fn.calls.length} calls)
                      </div>
                      <div className="max-h-40 space-y-0.5 overflow-y-auto">
                        {fn.calls.slice(0, 50).map((c, i) => {
                          const isCurrent =
                            currentStep != null &&
                            currentStep >= c.enterStep &&
                            currentStep <= c.exitStep;
                          return (
                            <button
                              key={i}
                              onClick={() => onJumpToStep?.(c.enterStep)}
                              className={
                                "flex w-full items-center gap-2 rounded px-2 py-0.5 text-left font-mono text-[10px] transition-colors hover:bg-white/5 " +
                                (isCurrent ? "bg-emerald-500/10 text-emerald-300" : "text-zinc-400")
                              }
                            >
                              <span className="text-zinc-600">#{i + 1}</span>
                              <span>
                                step {c.enterStep}→{c.exitStep}
                              </span>
                              <span className="ml-auto text-emerald-300/80">
                                {formatMs(c.durationMs)}
                              </span>
                            </button>
                          );
                        })}
                        {fn.calls.length > 50 && (
                          <div className="px-2 py-1 text-[10px] text-zinc-600">
                            + {fn.calls.length - 50} more calls
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-3 text-[10px] text-zinc-500">
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded-sm bg-emerald-400" /> total
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded-sm bg-amber-400" /> self (excl. children)
            </span>
          </div>
        </>
      )}
    </div>
  );
}
