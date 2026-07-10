"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { explainError } from "@/lib/narrator";

interface PrintPanelProps {
  stdout: string;
  hasError: boolean;
  errorMessage?: string;
  errorTraceback?: string;
  errorStep?: number | null;
}

export function PrintPanel({
  stdout,
  hasError,
  errorMessage,
  errorTraceback,
  errorStep,
}: PrintPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [stdout, errorMessage]);

  const errorExplanation = hasError && errorMessage ? explainError(errorMessage) : null;

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-stone-50 to-white">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-stone-100 bg-white px-3 py-2">
        <span className="text-[14px]">📤</span>
        <span className="font-display text-[12px] font-bold uppercase tracking-wide text-stone-500">
          What Python Says
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        {/* Stdout output */}
        {stdout !== "" && (
          <pre className="whitespace-pre-wrap break-words rounded-xl bg-emerald-50 p-3 font-mono text-[14px] font-medium text-emerald-800">
            {stdout}
          </pre>
        )}

        {/* Error explanation */}
        <AnimatePresence>
          {hasError && errorExplanation && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-2 overflow-hidden rounded-2xl border-2 border-rose-300 bg-rose-50 shadow-sm"
            >
              {/* Error header */}
              <div className="flex items-center gap-2 bg-rose-400 px-3 py-2">
                <span className="text-lg">{errorExplanation.emoji}</span>
                <span className="font-display text-[14px] font-bold text-white">
                  {errorExplanation.title}
                </span>
              </div>

              {/* Error body */}
              <div className="space-y-2 p-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wide text-rose-400">
                    What happened
                  </div>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-rose-700">
                    {errorExplanation.message}
                  </p>
                </div>

                <div className="rounded-xl bg-white/60 p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-500">
                    💡 How to fix it
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-emerald-700">
                    {errorExplanation.fix}
                  </p>
                </div>

                {errorStep != null && (
                  <div className="text-[12px] text-rose-500">
                    📍 The problem is on <span className="font-bold">line {errorStep}</span>. Look at that line in your code!
                  </div>
                )}

                {/* Technical details (collapsed) */}
                {errorTraceback && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[11px] font-medium text-rose-400 hover:text-rose-600">
                      Show technical details (for grown-ups)
                    </summary>
                    <pre className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap rounded-lg bg-rose-100/50 p-2 text-[10px] text-rose-600">
                      {errorTraceback}
                    </pre>
                  </details>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state */}
        {stdout === "" && !hasError && (
          <div className="flex h-full flex-col items-center justify-center py-4 text-center">
            <div className="text-3xl opacity-40">💬</div>
            <p className="mt-1 text-[12px] text-stone-400">
              Python hasn't printed anything yet.
            </p>
            <p className="mt-0.5 text-[11px] text-stone-300">
              Use print() in your code to make Python talk!
            </p>
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
