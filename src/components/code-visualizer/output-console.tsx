"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "lucide-react";

interface OutputConsoleProps {
  stdout: string;
  currentStepStdout: string | null;
  hasError: boolean;
  errorMessage?: string;
  errorTraceback?: string;
}

export function OutputConsole({
  stdout,
  currentStepStdout,
  hasError,
  errorMessage,
  errorTraceback,
}: OutputConsoleProps) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [stdout, currentStepStdout, errorMessage]);

  return (
    <div className="flex h-full flex-col bg-[#0a0e14] font-mono text-[12px]">
      <div className="flex items-center gap-1.5 border-b border-white/5 bg-white/[0.02] px-3 py-1.5">
        <Terminal className="h-3 w-3 text-emerald-400" />
        <span className="text-[10px] uppercase tracking-wide text-zinc-500">
          stdout
        </span>
        <span className="ml-auto text-[10px] text-zinc-600">
          {stdout.length} chars
        </span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {stdout === "" && !hasError && (
          <div className="text-zinc-600">No output yet.</div>
        )}
        {stdout !== "" && (
          <pre className="whitespace-pre-wrap break-words text-zinc-300">
            {stdout}
            {currentStepStdout && (
              <span className="ml-1 inline-block h-3 w-1.5 animate-pulse bg-emerald-400 align-middle" />
            )}
          </pre>
        )}
        {hasError && (
          <div className="mt-2 rounded border border-rose-500/40 bg-rose-500/[0.08] p-2">
            <div className="mb-1 font-sans text-[11px] font-bold text-rose-400">
              Runtime error
            </div>
            <div className="text-rose-300">{errorMessage}</div>
            {errorTraceback && (
              <details className="mt-1">
                <summary className="cursor-pointer text-[10px] text-rose-400/70 hover:text-rose-300">
                  Show traceback
                </summary>
                <pre className="mt-1 whitespace-pre-wrap text-[10px] text-rose-300/70">
                  {errorTraceback}
                </pre>
              </details>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
