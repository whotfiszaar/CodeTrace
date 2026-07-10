"use client";

import { motion } from "framer-motion";
import type { Mood } from "@/lib/narrator";
import { Mascot } from "./mascot";

interface NarratorPanelProps {
  mood: Mood;
  emoji: string;
  title: string;
  message: string;
  tip?: string;
  stepNumber: number | null;
  totalSteps: number | null;
}

const moodStyles: Record<Mood, { bg: string; border: string; accent: string; label: string }> = {
  idle:     { bg: "bg-emerald-50",  border: "border-emerald-200",  accent: "text-emerald-600",   label: "Ready" },
  thinking: { bg: "bg-amber-50",    border: "border-amber-200",    accent: "text-amber-600",     label: "Thinking" },
  happy:    { bg: "bg-emerald-50",  border: "border-emerald-300",  accent: "text-emerald-600",   label: "Done!" },
  magic:    { bg: "bg-violet-50",   border: "border-violet-200",   accent: "text-violet-600",    label: "Magic!" },
  checking: { bg: "bg-sky-50",      border: "border-sky-200",      accent: "text-sky-600",       label: "Checking" },
  error:    { bg: "bg-rose-50",     border: "border-rose-300",     accent: "text-rose-600",      label: "Oops!" },
  calling:  { bg: "bg-teal-50",     border: "border-teal-200",     accent: "text-teal-600",      label: "Calling" },
  returning:{ bg: "bg-emerald-50",  border: "border-emerald-200",  accent: "text-emerald-600",   label: "Returning" },
  printing: { bg: "bg-orange-50",   border: "border-orange-200",   accent: "text-orange-600",    label: "Printing" },
};

export function NarratorPanel({
  mood,
  emoji,
  title,
  message,
  tip,
  stepNumber,
  totalSteps,
}: NarratorPanelProps) {
  const style = moodStyles[mood] || moodStyles.idle;

  return (
    <div className={`flex shrink-0 flex-col border-b-2 ${style.border} ${style.bg}`}>
      {/* Header bar with step counter */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-1.5">
          <span className={`text-[11px] font-bold uppercase tracking-wide ${style.accent}`}>
            {style.label}
          </span>
        </div>
        {stepNumber !== null && totalSteps !== null && totalSteps > 0 && (
          <div className="flex items-center gap-2">
            <span className="font-display text-[12px] font-semibold text-stone-500">
              Step {stepNumber + 1} of {totalSteps}
            </span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-200">
              <motion.div
                className="h-full rounded-full bg-emerald-400"
                animate={{ width: `${totalSteps > 0 ? ((stepNumber + 1) / totalSteps) * 100 : 0}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main narration area */}
      <div className="flex items-start gap-3 px-4 pb-4">
        {/* Mascot */}
        <div className="shrink-0">
          <div className="animate-gentle-bounce">
            <Mascot mood={mood} size={56} />
          </div>
        </div>

        {/* Narration text */}
        <motion.div
          key={title + message}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25 }}
          className="min-w-0 flex-1 pt-1"
        >
          <div className="flex items-start gap-1.5">
            <span className="text-xl leading-none">{emoji}</span>
            <h3 className="font-display text-[15px] font-semibold leading-tight text-stone-800">
              {title}
            </h3>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-stone-600">
            {message}
          </p>
          {tip && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-2 flex items-start gap-1.5 rounded-lg bg-white/60 px-2.5 py-1.5"
            >
              <span className="text-[13px] leading-none">💡</span>
              <p className="text-[12px] font-medium leading-relaxed text-stone-500">
                {tip}
              </p>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
