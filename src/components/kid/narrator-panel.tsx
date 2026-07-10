"use client";

import { motion } from "framer-motion";
import type { Narration, StepType } from "@/lib/narrator";

interface NarratorPanelProps {
  narration: Narration;
  stepNumber: number | null;
  totalSteps: number | null;
}

const typeConfig: Record<StepType, { dot: string; label: string }> = {
  idle:      { dot: "bg-zinc-400",   label: "Idle" },
  line:      { dot: "bg-zinc-500",   label: "Line" },
  call:      { dot: "bg-blue-500",   label: "Call" },
  return:    { dot: "bg-purple-500", label: "Return" },
  exception: { dot: "bg-red-500",    label: "Error" },
};

export function NarratorPanel({ narration, stepNumber, totalSteps }: NarratorPanelProps) {
  const config = typeConfig[narration.type] || typeConfig.idle;
  const progress = stepNumber !== null && totalSteps && totalSteps > 0
    ? ((stepNumber + 1) / totalSteps) * 100
    : 0;

  return (
    <div className="flex shrink-0 flex-col border-b border-zinc-200 bg-white">
      {/* Top bar: step type + progress */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${config.dot}`} />
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {config.label}
          </span>
        </div>
        {stepNumber !== null && totalSteps !== null && totalSteps > 0 && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-zinc-400">
              {stepNumber + 1}/{totalSteps}
            </span>
            <div className="h-1 w-16 overflow-hidden rounded-full bg-zinc-200 sm:w-24">
              <motion.div
                className="h-full rounded-full bg-zinc-800"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Narration content */}
      <motion.div
        key={narration.title + narration.message}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        className="px-3 pb-3"
      >
        <h3 className="text-[13px] font-semibold leading-snug text-zinc-900 sm:text-[14px]">
          {narration.title}
        </h3>
        <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-600 sm:text-[13px]">
          {narration.message}
        </p>
        {narration.detail && (
          <p className="mt-1 border-l-2 border-zinc-300 pl-2 text-[11px] leading-relaxed text-zinc-500 sm:text-[12px]">
            {narration.detail}
          </p>
        )}
      </motion.div>
    </div>
  );
}
