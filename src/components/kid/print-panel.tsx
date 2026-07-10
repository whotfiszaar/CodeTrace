"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { explainError } from "@/lib/narrator";

interface OutputPanelProps {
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
}: OutputPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [stdout, errorMessage]);

  const errorExplanation = hasError && errorMessage ? explainError(errorMessage) : null;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Output
        </span>
        {stdout && (
          <span className="ml-auto font-mono text-[10px] text-zinc-400">
            {stdout.length} chars
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        {/* Stdout */}
        {stdout !== "" && (
          <pre className="whitespace-pre-wrap break-words rounded-md bg-zinc-50 p-3 font-mono text-[13px] text-zinc-700">
            {stdout}
          </pre>
        )}

        {/* Error */}
        <AnimatePresence>
          {hasError && errorExplanation && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-2 overflow-hidden rounded-lg border border-red-200"
            >
              <div className="border-b border-red-200 bg-red-50 px-3 py-2">
                <div className="text-[13px] font-semibold text-red-900">
                  {errorExplanation.title}
                </div>
              </div>
              <div className="space-y-2 p-3">
                <p className="text-[12px] leading-relaxed text-red-700">
                  {errorExplanation.message}
                </p>
                <div className="rounded-md bg-zinc-50 p-2">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                    How to fix
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-600">
                    {errorExplanation.fix}
                  </p>
                </div>
                {errorStep != null && (
                  <p className="text-[12px] text-red-600">
                    Error occurred on line {errorStep}.
                  </p>
                )}
                {errorTraceback && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[11px] text-zinc-400 hover:text-zinc-600">
                      Show traceback
                    </summary>
                    <pre className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap rounded bg-zinc-50 p-2 font-mono text-[10px] text-zinc-500">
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
          <div className="flex h-full items-center justify-center py-4">
            <p className="text-[12px] text-zinc-400">No output yet.</p>
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
