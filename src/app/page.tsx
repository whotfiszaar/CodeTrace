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
import { Play, Loader2, Box, Layers, Database, FileCode } from "lucide-react";
import { CodeViewer } from "@/components/kid/code-viewer";
import { StepControls } from "@/components/kid/step-controls";
import { BoxesPanel } from "@/components/kid/boxes-panel";
import { CallsPanel } from "@/components/kid/calls-panel";
import { TreasurePanel } from "@/components/kid/treasure-panel";
import { PrintPanel } from "@/components/kid/print-panel";
import { NarratorPanel } from "@/components/kid/narrator-panel";
import { SAMPLE_CODES, DEFAULT_CODE } from "@/lib/sample-codes";
import { tracePythonCode, type TraceResult } from "@/lib/python-tracer";
import { narrateStep } from "@/lib/narrator";

export default function Home() {
  const [code, setCode] = useState<string>(DEFAULT_CODE);
  const [selectedExample, setSelectedExample] = useState<string>(SAMPLE_CODES[0].id);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(2000); // ms per step (Normal = 2s)
  const [isRunning, setIsRunning] = useState(false);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const [pyodideError, setPyodideError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("variables");

  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const narration = useMemo(
    () => narrateStep(currentStep, code),
    [currentStep, code],
  );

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

  const handleReset = useCallback(() => {
    setTraceResult(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setPyodideError(null);
  }, []);

  // Play loop - speed is in ms per step
  useEffect(() => {
    if (!isPlaying || !traceResult) return;
    const total = traceResult.steps.length;
    playIntervalRef.current = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= total - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speed);
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, speed, traceResult]);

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

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="flex shrink-0 items-center gap-4 border-b border-zinc-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900">
            <FileCode className="h-4 w-4 text-white" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-zinc-900">
            CodeTrace
          </span>
        </div>

        {traceResult && !isRunning && (
          <div className="hidden items-center gap-3 sm:flex">
            <span className="font-mono text-[12px] text-zinc-400">
              {traceResult.steps.length} steps
            </span>
            <span className="text-zinc-300">|</span>
            <span className="font-mono text-[12px] text-zinc-400">
              {traceResult.totalTimeMs.toFixed(1)}ms
            </span>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Select value={selectedExample} onValueChange={handleSelectExample}>
            <SelectTrigger className="h-8 w-[240px] border-zinc-200 bg-white font-mono text-[12px] text-zinc-700 hover:bg-zinc-50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80 border-zinc-200 bg-white">
              {SAMPLE_CODES.map((ex) => (
                <SelectItem
                  key={ex.id}
                  value={ex.id}
                  className="font-mono text-[12px] focus:bg-zinc-50"
                >
                  <span>{ex.title}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={handleRun}
            disabled={isRunning}
            className="h-8 gap-1.5 bg-zinc-900 px-3 text-[12px] font-medium text-white hover:bg-zinc-800"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {pyodideLoading ? "Loading..." : "Running..."}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                Run
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Error banner */}
      {pyodideError && (
        <div className="flex shrink-0 items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-[12px] text-red-700">
          <span>Failed to load Python runtime: {pyodideError}</span>
          <button
            onClick={() => setPyodideError(null)}
            className="ml-auto rounded px-2 py-0.5 text-red-500 hover:bg-red-100"
          >
            dismiss
          </button>
        </div>
      )}

      {/* Example description */}
      {currentExample && !traceResult && !isRunning && (
        <div className="shrink-0 border-b border-zinc-200 bg-zinc-50 px-4 py-1.5 text-[12px] text-zinc-500">
          {currentExample.description}
        </div>
      )}

      {/* Main content */}
      <main className="min-h-0 flex-1">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* Left: code + output */}
          <ResizablePanel defaultSize={50} minSize={30}>
            <ResizablePanelGroup direction="vertical">
              <ResizablePanel defaultSize={65} minSize={30}>
                <div className="flex h-full flex-col">
                  <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 py-2">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Source
                    </span>
                    <span className="ml-auto font-mono text-[10px] text-zinc-400">
                      {code.split("\n").length} lines
                    </span>
                  </div>
                  <div className="min-h-0 flex-1">
                    <CodeViewer
                      code={code}
                      onChange={setCode}
                      currentLine={currentStep?.lineNo ?? null}
                      highlightLines={touchedLines}
                      readOnly={isRunning}
                    />
                  </div>
                </div>
              </ResizablePanel>
              <ResizableHandle className="bg-zinc-200" />
              <ResizablePanel defaultSize={35} minSize={15}>
                <PrintPanel
                  stdout={accumulatedStdout}
                  hasError={!!traceResult?.error}
                  errorMessage={traceResult?.error}
                  errorTraceback={traceResult?.errorTraceback}
                  errorStep={
                    traceResult?.errorStep != null
                      ? traceResult.steps[traceResult.errorStep]?.lineNo ?? null
                      : null
                  }
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle className="bg-zinc-200" />

          {/* Right: narrator + tabs + controls */}
          <ResizablePanel defaultSize={50} minSize={30}>
            <div className="flex h-full flex-col">
              {/* Narrator */}
              <NarratorPanel
                narration={narration}
                stepNumber={traceResult ? currentStepIndex : null}
                totalSteps={traceResult?.steps.length ?? null}
              />

              {/* Tabs */}
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="flex min-h-0 flex-1 flex-col"
              >
                <TabsList className="mx-3 mt-2 grid h-9 shrink-0 grid-cols-3 gap-1 rounded-md border border-zinc-200 bg-zinc-50 p-1">
                  <TabsTrigger
                    value="variables"
                    className="gap-1.5 text-[12px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm"
                  >
                    <Box className="h-3.5 w-3.5" /> Variables
                  </TabsTrigger>
                  <TabsTrigger
                    value="calls"
                    className="gap-1.5 text-[12px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm"
                  >
                    <Layers className="h-3.5 w-3.5" /> Call Stack
                  </TabsTrigger>
                  <TabsTrigger
                    value="data"
                    className="gap-1.5 text-[12px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm"
                  >
                    <Database className="h-3.5 w-3.5" /> Data
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="variables" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
                  <BoxesPanel step={currentStep} previousStep={previousStep} />
                </TabsContent>
                <TabsContent value="calls" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
                  <CallsPanel
                    step={currentStep}
                    steps={traceResult?.steps ?? []}
                    onJumpToStep={setCurrentStepIndex}
                  />
                </TabsContent>
                <TabsContent value="data" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
                  <TreasurePanel step={currentStep} previousStep={previousStep} />
                </TabsContent>
              </Tabs>

              {/* Step controls */}
              <div className="shrink-0 border-t border-zinc-200 bg-white px-3 py-2.5">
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
                      setCurrentStepIndex((i) => Math.min(i + 1, traceResult.steps.length - 1))
                    }
                    onStepBackward={() => setCurrentStepIndex((i) => Math.max(i - 1, 0))}
                    onJumpToStart={() => setCurrentStepIndex(0)}
                    onJumpToEnd={() => setCurrentStepIndex(traceResult.steps.length - 1)}
                    onSpeedChange={setSpeed}
                    onReset={handleReset}
                  />
                ) : (
                  <div className="flex items-center justify-center py-1 text-[12px] text-zinc-400">
                    Press Run to start tracing. Use arrow keys to step, space to play/pause.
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
