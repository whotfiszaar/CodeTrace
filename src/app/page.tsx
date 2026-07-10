"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
import {
  Play,
  Loader2,
  Box,
  Layers,
  Gem,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { CodeViewer } from "@/components/kid/code-viewer";
import { StepControls } from "@/components/kid/step-controls";
import { BoxesPanel } from "@/components/kid/boxes-panel";
import { CallsPanel } from "@/components/kid/calls-panel";
import { TreasurePanel } from "@/components/kid/treasure-panel";
import { PrintPanel } from "@/components/kid/print-panel";
import { NarratorPanel } from "@/components/kid/narrator-panel";
import { Mascot } from "@/components/kid/mascot";
import { SAMPLE_CODES, DEFAULT_CODE } from "@/lib/sample-codes";
import { tracePythonCode, type TraceResult } from "@/lib/python-tracer";
import { narrateStep } from "@/lib/narrator";

export default function Home() {
  const [code, setCode] = useState<string>(DEFAULT_CODE);
  const [selectedExample, setSelectedExample] = useState<string>(SAMPLE_CODES[0].id);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(15); // steps per second (Medium)
  const [isRunning, setIsRunning] = useState(false);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const [pyodideError, setPyodideError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("boxes");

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

  // Compute narration for the current step
  const narration = useMemo(
    () => narrateStep(currentStep, code, previousStep),
    [currentStep, code, previousStep],
  );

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
      setActiveTab("boxes");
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

  // Play loop
  useEffect(() => {
    if (!isPlaying || !traceResult) return;
    const total = traceResult.steps.length;
    const interval = Math.max(8, 1000 / speed);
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
  const errorStep = traceResult?.errorStep ?? null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gradient-to-br from-emerald-50 via-amber-50 to-rose-50">
      {/* ===== Header ===== */}
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b-2 border-emerald-100 bg-white/80 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex items-center gap-2.5">
          <Mascot mood="idle" size={44} />
          <div className="leading-tight">
            <div className="font-display text-[20px] font-bold tracking-tight text-stone-800">
              Code<span className="text-emerald-500">Quest</span>
            </div>
            <div className="text-[11px] font-medium text-stone-400">
              See your Python code come alive! ✨
            </div>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {/* Example picker */}
          <Select value={selectedExample} onValueChange={handleSelectExample}>
            <SelectTrigger className="h-10 w-[220px] border-2 border-emerald-200 bg-white font-display text-[13px] font-semibold text-stone-700 hover:bg-emerald-50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80 border-2 border-emerald-100 bg-white">
              {SAMPLE_CODES.map((ex) => (
                <SelectItem
                  key={ex.id}
                  value={ex.id}
                  className="font-display text-[13px] focus:bg-emerald-50"
                >
                  <div className="flex flex-col">
                    <span className="font-semibold">{ex.title}</span>
                    <span className="text-[10px] font-normal text-stone-400">
                      {ex.category}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Run button */}
          <Button
            onClick={handleRun}
            disabled={isRunning}
            className="h-10 gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-5 font-display text-[14px] font-bold text-white shadow-md shadow-emerald-200 transition-all hover:shadow-lg hover:shadow-emerald-300 active:scale-95"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {pyodideLoading ? "Loading Python..." : "Running..."}
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Run &amp; See!
              </>
            )}
          </Button>
        </div>
      </header>

      {/* ===== Pyodide error banner ===== */}
      {pyodideError && (
        <div className="flex shrink-0 items-center gap-2 border-b-2 border-rose-200 bg-rose-50 px-4 py-2 text-[13px] text-rose-600">
          <span className="text-base">😟</span>
          <span>
            Oops! We couldn't start Python: {pyodideError}
          </span>
          <button
            onClick={() => setPyodideError(null)}
            className="ml-auto rounded-full bg-rose-100 px-3 py-0.5 text-[12px] font-medium text-rose-500 hover:bg-rose-200"
          >
            OK
          </button>
        </div>
      )}

      {/* ===== Example description ===== */}
      {currentExample && !traceResult && !isRunning && (
        <div className="shrink-0 border-b border-emerald-100 bg-white/40 px-4 py-2 text-[13px] text-stone-500">
          <span className="font-display font-semibold text-emerald-500">
            {currentExample.title}
          </span>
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
              <ResizablePanel defaultSize={68} minSize={30}>
                <div className="flex h-full flex-col">
                  <div className="flex shrink-0 items-center gap-1.5 border-b border-stone-100 bg-white/60 px-3 py-2">
                    <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-display text-[12px] font-bold uppercase tracking-wide text-stone-500">
                      Your Code
                    </span>
                    <span className="ml-auto font-display text-[11px] text-stone-400">
                      ✏️ You can edit this!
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
              <ResizableHandle className="bg-emerald-100" />
              <ResizablePanel defaultSize={32} minSize={15}>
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

          <ResizableHandle className="bg-emerald-100" />

          {/* Right: narrator + tabs */}
          <ResizablePanel defaultSize={52} minSize={30}>
            <div className="flex h-full flex-col">
              {/* Narrator panel — always visible */}
              <NarratorPanel
                mood={narration.mood}
                emoji={narration.emoji}
                title={narration.title}
                message={narration.message}
                tip={narration.tip}
                stepNumber={traceResult ? currentStepIndex : null}
                totalSteps={traceResult?.steps.length ?? null}
              />

              {/* Tabs */}
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="flex min-h-0 flex-1 flex-col"
              >
                <TabsList className="mx-3 mt-2 grid h-11 shrink-0 grid-cols-3 gap-1 rounded-2xl border-2 border-stone-100 bg-white/60 p-1">
                  <TabsTrigger
                    value="boxes"
                    className="gap-1.5 font-display text-[12px] font-semibold data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-600 data-[state=active]:shadow-sm"
                  >
                    <Box className="h-4 w-4" /> Boxes
                  </TabsTrigger>
                  <TabsTrigger
                    value="calls"
                    className="gap-1.5 font-display text-[12px] font-semibold data-[state=active]:bg-sky-100 data-[state=active]:text-sky-600 data-[state=active]:shadow-sm"
                  >
                    <Layers className="h-4 w-4" /> Calls
                  </TabsTrigger>
                  <TabsTrigger
                    value="treasure"
                    className="gap-1.5 font-display text-[12px] font-semibold data-[state=active]:bg-violet-100 data-[state=active]:text-violet-600 data-[state=active]:shadow-sm"
                  >
                    <Gem className="h-4 w-4" /> Treasure
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="boxes" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <BoxesPanel step={currentStep} previousStep={previousStep} />
                </TabsContent>
                <TabsContent value="calls" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <CallsPanel
                    step={currentStep}
                    steps={traceResult?.steps ?? []}
                    onJumpToStep={setCurrentStepIndex}
                  />
                </TabsContent>
                <TabsContent value="treasure" className="min-h-0 flex-1 data-[state=inactive]:hidden">
                  <TreasurePanel step={currentStep} previousStep={previousStep} />
                </TabsContent>
              </Tabs>

              {/* Step controls footer */}
              <div className="shrink-0 border-t-2 border-emerald-100 bg-white/70 px-3 py-3 backdrop-blur">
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
                  <div className="flex items-center justify-center gap-2 py-2 text-[12px] text-stone-400">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-display font-medium">
                      Press "Run &amp; See!" to start the magic!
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
