"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { explainError } from "@/lib/narrator";
import type { InputRequirement } from "@/lib/input-analyzer";
import { Terminal } from "lucide-react";

interface OutputPanelProps {
  stdout: string;
  hasError: boolean;
  errorMessage?: string;
  errorTraceback?: string;
  errorStep?: number | null;
  // Dynamic input props
  inputRequirements: InputRequirement[];
  inputValues: string[];
  onInputChange: (index: number, value: string) => void;
  hasRun: boolean;
}

export function PrintPanel({
  stdout,
  hasError,
  errorMessage,
  errorTraceback,
  errorStep,
  inputRequirements,
  inputValues,
  onInputChange,
  hasRun,
}: OutputPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [stdout, errorMessage]);

  const errorExplanation = hasError && errorMessage ? explainError(errorMessage) : null;
  const showInputs = inputRequirements.length > 0 && !hasRun;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 px-3 py-2">
        <Terminal className="h-3.5 w-3.5 text-zinc-400" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          {showInputs ? "Input Required" : "Output"}
        </span>
        {stdout && (
          <span className="ml-auto font-mono text-[10px] text-zinc-400">
            {stdout.length} chars
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Dynamic input section - shows before running if inputs are needed */}
        <AnimatePresence>
          {showInputs && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-zinc-200 bg-zinc-50/50"
            >
              <div className="p-3">
                <div className="mb-2 flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-600">
                    {inputRequirements.length}
                  </span>
                  <span className="text-[11px] font-medium text-zinc-600">
                    {inputRequirements.length === 1
                      ? "input needed before running"
                      : "inputs needed before running"}
                  </span>
                </div>
                <div className="space-y-2">
                  {inputRequirements.map((req, idx) => (
                    <div key={req.id} className="flex items-start gap-2">
                      <span className="mt-1.5 font-mono text-[10px] text-zinc-400">
                        [{idx + 1}]
                      </span>
                      <label className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[11px] text-zinc-500">
                          {req.prompt}
                        </span>
                        <input
                          type="text"
                          value={inputValues[idx] || ""}
                          onChange={(e) => onInputChange(idx, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                            }
                          }}
                          placeholder={req.inLoop ? "Values (separate with commas)" : "Enter value..."}
                          spellCheck={false}
                          className="mt-0.5 w-full rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono text-[12px] text-zinc-700 outline-none transition-colors focus:border-blue-400 focus:ring-1 focus:ring-blue-200 placeholder:text-zinc-300"
                        />
                      </label>
                      {req.inLoop && (
                        <span className="mt-1 shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-medium text-amber-600">
                          in loop
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-zinc-400">
                  {inputRequirements.some((r) => r.inLoop)
                    ? "Inputs in loops: enter values separated by commas (e.g. 3, 5, 7). Each value is used for one loop iteration."
                    : "Fill in the values above, then click Run."}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input echo - shows what was entered after running */}
        {hasRun && inputRequirements.length > 0 && inputValues.some((v) => v.trim()) && (
          <div className="border-b border-zinc-100 bg-zinc-50/30 px-3 py-2">
            <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Inputs Provided
            </div>
            <div className="space-y-0.5">
              {inputRequirements.map((req, idx) => (
                <div key={req.id} className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="text-zinc-400">{req.prompt}</span>
                  <span className="text-zinc-300">→</span>
                  <span className="font-medium text-blue-600">
                    {inputValues[idx] || "(empty)"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stdout output */}
        <div className="px-3 py-2">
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
          {stdout === "" && !hasError && !showInputs && (
            <div className="flex h-full items-center justify-center py-4">
              <p className="text-[12px] text-zinc-400">
                {hasRun ? "No output was produced." : "No output yet."}
              </p>
            </div>
          )}
        </div>
        <div ref={endRef} />
      </div>
    </div>
  );
}
