"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Play,
  Loader2,
  AlertCircle,
  Boxes,
  Brain,
  Activity,
  Database,
  Code2,
  Github,
  ChevronDown,
  Zap,
} from "lucide-react";
import { CodeEditor } from "@/components/code-visualizer/code-editor";
import { StepControls, StopButton } from "@/components/code-visualizer/step-controls";
import { VariablesPanel } from "@/components/code-visualizer/variables-panel";
import { CallStackPanel } from "@/components/code-visualizer/call-stack-panel";
import { ProfilerPanel } from "@/components/code-visualizer/profiler-panel";
import { MemoryPanel } from "@/components/code-visualizer/memory-panel";
import { OutputConsole } from "@/components/code-visualizer/output-console";
import { SAMPLE_CODES, DEFAULT_CODE } from "@/lib/sample-codes";
import { tracePythonCode, type TraceResult } from "@/lib/python-tracer";

export default function Home() {
  const [code, setCode] = useState<string>(DEFAULT_CODE);
  const [selectedExample, setSelectedExample] = useState<string>(SAMPLE_CODES[0].id);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(20); // steps per second
  const [isRunning, setIsRunning] = useState(false);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const [pyodideError, setPyodideError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("variables");

  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Compute "touched lines" — lines that have been executed up to current step
  const touchedLines = useMemo(() => {
    if (!traceResult) return [];
    const set = new Set<number>();
    for (let i = 0; i <= currentStepIndex && i < traceResult.steps.length; i++) {
      const s = traceResult.steps[i];
      if (s.lineNo > 0) set.add(s.lineNo);
    }
    return Array.from(set);
  }, [traceResult, currentStepIndex]);

  const currentStep = traceResult?.steps[currentStepIndex] ?? null;
  const previousStep =
    currentStepIndex > 0 ? traceResult?.steps[currentStepIndex - 1] ?? null : null;
  const accumulatedStdout = useMemo(() => {
    if (!traceResult) return "";
    let out = "";
    for (let i = 0; i <= currentStepIndex && i < traceResult.steps.length; i++) {
      const s = traceResult.steps[i];
      if (s.stdout) out += s.stdout;
    }
    return out;
  }, [traceResult, currentStepIndex]);

  // Run the code through Pyodide
  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setPyodideError(null);
    setPyodideLoading(true);
    try {
      const result = await tracePythonCode(code);
      setTraceResult(result);
      setCurrentStepIndex(0);
      setIsPlaying(false);
      setActiveTab("variables");
    } catch (err: any) {
      console.error("Trace failed", err);
      setPyodideError(err?.message || String(err));
      setTraceResult(null);
    } finally {
      setIsRunning(false);
      setPyodideLoading(false);
    }
  }, [code]);

  // Reset to no-trace state
  const handleReset = useCallback(() => {
    setTraceResult(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setPyodideError(null);
  }, []);

  // Play loop
  useEffect(() => {
    if (!isPlaying || !traceResult) return;
    const total = traceResult.steps.length;
    const interval = Math.max(5, 1000 / speed);
    playIntervalRef.current = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= total - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, interval);
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, speed, traceResult]);

  // Stop playing when reaching end
  useEffect(() => {
    if (traceResult && currentStepIndex >= traceResult.steps.length - 1) {
      setIsPlaying(false);
    }
  }, [currentStepIndex, traceResult]);

  const handleSelectExample = (id: string) => {
    const ex = SAMPLE_CODES.find((e) => e.id === id);
    if (ex) {
      setCode(ex.code);
      setSelectedExample(id);
      setTraceResult(null);
      setCurrentStepIndex(0);
      setIsPlaying(false);
      setPyodideError(null);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger when typing in inputs/textareas
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (traceResult && currentStepIndex < traceResult.steps.length - 1) {
          setCurrentStepIndex((i) => i + 1);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (currentStepIndex > 0) setCurrentStepIndex((i) => i - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        if (traceResult) setIsPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [traceResult, currentStepIndex]);

  const currentExample = SAMPLE_CODES.find((e) => e.id === selectedExample);
  const stepTypeLabel = currentStep?.type
    ? currentStep.type === "call"
      ? "Function call"
      : currentStep.type === "return"
        ? "Function return"
        : currentStep.type === "exception"
          ? "Exception"
          : "Line execution"
    : "";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0a0e14] text-zinc-100">
      {/* ===== Header ===== */}
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-white/5 bg-[#0d1117] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 shadow-lg shadow-emerald-500/20">
            <Code2 className="h-4 w-4 text-white" />
          </div>
          <div className="leading-tight">
            <div className="font-mono text-[15px] font-bold tracking-tight">
              py<span className="text-emerald-400">Trace</span>
            </div>
            <div className="text-[10px] text-zinc-500">
              Python code visualizer · debugger · profiler
            </div>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 md:flex">
          <Zap className="h-3 w-3 text-amber-400" />
          <span className="text-[11px] text-zinc-400">
            Powered by Pyodide · runs in your browser
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Select value={selectedExample} onValueChange={handleSelectExample}>
            <SelectTrigger className="h-9 w-[200px] border-white/10 bg-white/[0.03] font-mono text-[12px] hover:bg-white/[0.06]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80 border-white/10 bg-[#0d1117]">
              {SAMPLE_CODES.map((ex) => (
                <SelectItem
                  key={ex.id}
                  value={ex.id}
                  className="font-mono text-[12px] focus:bg-emerald-500/10"
                >
                  <div className="flex flex-col">
                    <span>{ex.title}</span>
                    <span className="text-[10px] text-zinc-500">{ex.category}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {traceResult && !isRunning && (
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-300"
            >
              {traceResult.steps.length} steps · {traceResult.totalTimeMs.toFixed(2)}ms
            </Badge>
          )}

          <Button
            onClick={handleRun}
            disabled={isRunning}
            className="h-9 gap-1.5 bg-emerald-500 text-[12px] font-semibold text-white hover:bg-emerald-400"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {pyodideLoading ? "Loading Pyodide..." : "Tracing..."}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                Run &amp; Trace
              </>
            )}
          </Button>

          {isPlaying && (
            <StopButton
              onClick={() => {
                setIsPlaying(false);
                if (traceResult) setCurrentStepIndex(traceResult.steps.length - 1);
              }}
            />
          )}
        </div>
      </header>

      {/* ===== Pyodide error banner ===== */}
      {pyodideError && (
        <div className="flex shrink-0 items-center gap-2 border-b border-rose-500/30 bg-rose-500/10 px-4 py-2 text-[12px] text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Failed to load Python runtime: {pyodideError}
          </span>
          <button
            onClick={() => setPyodideError(null)}
            className="ml-auto rounded px-2 py-0.5 text-rose-400 hover:bg-rose-500/20"
          >
            dismiss
          </button>
        </div>
      )}

      {/* ===== Example description ===== */}
      {currentExample && !traceResult && (
        <div className="shrink-0 border-b border-white/5 bg-white/[0.015] px-4 py-2 text-[12px] text-zinc-400">
          <span className="font-semibold text-emerald-400">{currentExample.title}</span>
          {" — "}
          {currentExample.description}
        </div>
      )}

      {/* ===== Main content ===== */}
      <main className="min-h-0 flex-1">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* Left: code + output */}
          <ResizablePanel defaultSize={48} minSize={30}>
            <ResizablePanelGroup direction="vertical">
              <ResizablePanel defaultSize={70} minSize={30}>
                <div className="flex h-full flex-col">
                  <div className="flex shrink-0 items-center gap-1.5 border-b border-white/5 bg-white/[0.02] px-3 py-1.5">
                    <Code2 className="h-3 w-3 text-emerald-400" />
                    <span className="text-[10px] uppercase tracking-wide text-zinc-500">
                      source
                    </span>
                    <span className="ml-auto font-mono text-[10px] text-zinc-600">
                      {code.split("\n").length} lines · editable
                    </span>
                  </div>
                  <div className="min-h-0 flex-1">
                    <CodeEditor
                      code={code}
                      onChange={setCode}
                      currentLine={currentStep?.lineNo ?? null}
                      previousLine={
                        currentStepIndex > 0
                          ? traceResult?.steps[currentStepIndex - 1]?.lineNo ?? null
                          : null
                      }
                      highlightLines={touchedLines}
                      readOnly={isRunning}
                    />
                  </div>
                </div>
              </ResizablePanel>
              <ResizableHandle className="bg-white/5" />
              <ResizablePanel defaultSize={30} minSize={15}>
                <OutputConsole
                  stdout={accumulatedStdout}
                  currentStepStdout={currentStep?.stdout ?? null}
                  hasError={!!traceResult?.error}
                  errorMessage={traceResult?.error}
                  errorTraceback={traceResult?.errorTraceback}
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle className="bg-white/5" />

          {/* Right: inspector tabs */}
          <ResizablePanel defaultSize={52} minSize={30}>
            <div className="flex h-full flex-col">
              {/* Current step banner */}
              <div className="flex shrink-0 items-center gap-2 border-b border-white/5 bg-white/[0.02] px-3 py-2">
                {currentStep ? (
                  <>
                    <div
                      className={
                        "flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold " +
                        (currentStep.type === "call"
                          ? "bg-sky-500/15 text-sky-300"
                          : currentStep.type === "return"
                            ? "bg-fuchsia-500/15 text-fuchsia-300"
                            : currentStep.type === "exception"
                              ? "bg-rose-500/15 text-rose-300"
                              : "bg-emerald-500/15 text-emerald-300")
                      }
                    >
                      {stepTypeLabel}
                    </div>
                    <span className="font-mono text-[12px] text-zinc-300">
                      <span className="text-zinc-500">in</span>{" "}
                      <span className="font-semibold text-emerald-300">
                        {currentStep.funcName}
                      </span>
                      <span className="text-zinc-500">()</span>
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      · line {currentStep.lineNo} · depth {currentStep.callStackDepth}
                    </span>
                    <span className="ml-auto font-mono text-[10px] text-zinc-600">
                      t = {currentStep.timestamp.toFixed(3)}ms
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-zinc-500">
                    Press <span className="font-mono text-emerald-400">Run &amp; Trace</span> to
                    start visualizing.
                  </span>
                )}
              </div>

              {/* Tabs */}
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="flex min-h-0 flex-1 flex-col"
              >
                <TabsList className="mx-3 mt-2 grid h-9 shrink-0 grid-cols-4 gap-1 rounded-lg border border-white/5 bg-white/[0.02] p-1">
                  <TabsTrigger
                    value="variables"
                    className="gap-1.5 text-[11px] data-[state=active]:bg-emerald-500/15 data-[state=active]:text-emerald-300"
                  >
                    <Brain className="h-3 w-3" /> Variables
                  </TabsTrigger>
                  <TabsTrigger
                    value="callstack"
                    className="gap-1.5 text-[11px] data-[state=active]:bg-emerald-500/15 data-[state=active]:text-emerald-300"
                  >
                    <Boxes className="h-3 w-3" /> Stack
                  </TabsTrigger>
                  <TabsTrigger
                    value="profiler"
                    className="gap-1.5 text-[11px] data-[state=active]:bg-emerald-500/15 data-[state=active]:text-emerald-300"
                  >
                    <Activity className="h-3 w-3" /> Profiler
                  </TabsTrigger>
                  <TabsTrigger
                    value="memory"
                    className="gap-1.5 text-[11px] data-[state=active]:bg-emerald-500/15 data-[state=active]:text-emerald-300"
                  >
                    <Database className="h-3 w-3" /> Memory
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="variables" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <VariablesPanel step={currentStep} previousStep={previousStep} />
                </TabsContent>
                <TabsContent value="callstack" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <CallStackPanel
                    step={currentStep}
                    steps={traceResult?.steps ?? []}
                    onJumpToStep={setCurrentStepIndex}
                  />
                </TabsContent>
                <TabsContent value="profiler" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <ProfilerPanel
                    result={traceResult}
                    currentStep={currentStepIndex}
                    onJumpToStep={setCurrentStepIndex}
                  />
                </TabsContent>
                <TabsContent value="memory" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <MemoryPanel step={currentStep} previousStep={previousStep} />
                </TabsContent>
              </Tabs>

              {/* Step controls footer */}
              <div className="shrink-0 border-t border-white/5 bg-[#0d1117] px-3 py-2.5">
                {traceResult ? (
                  <StepControls
                    stepIndex={currentStepIndex}
                    totalSteps={traceResult.steps.length}
                    isPlaying={isPlaying}
                    speed={speed}
                    onPlay={() => {
                      if (currentStepIndex >= traceResult.steps.length - 1) {
                        setCurrentStepIndex(0);
                      }
                      setIsPlaying(true);
                    }}
                    onPause={() => setIsPlaying(false)}
                    onStepForward={() =>
                      setCurrentStepIndex((i) =>
                        Math.min(i + 1, traceResult.steps.length - 1),
                      )
                    }
                    onStepBackward={() =>
                      setCurrentStepIndex((i) => Math.max(i - 1, 0))
                    }
                    onJumpToStart={() => setCurrentStepIndex(0)}
                    onJumpToEnd={() =>
                      setCurrentStepIndex(traceResult.steps.length - 1)
                    }
                    onSpeedChange={setSpeed}
                    onReset={handleReset}
                  />
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Keyboard: ← → to step, Space to play/pause</span>
                    <span className="flex items-center gap-1">
                      <Github className="h-3 w-3" /> 100% client-side · no data leaves browser
                    </span>
                  </div>
                )}
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
    </div>
  );
}
