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
import { Play, Loader2, Box, Layers, Database, FileCode, GitBranch, Search, Terminal } from "lucide-react";
import type { InputRequirement } from "@/lib/input-analyzer";
import { CodeViewer } from "@/components/kid/code-viewer";
import { StepControls } from "@/components/kid/step-controls";
import { BoxesPanel } from "@/components/kid/boxes-panel";
import { CallsPanel } from "@/components/kid/calls-panel";
import { TreasurePanel } from "@/components/kid/treasure-panel";
import { PrintPanel } from "@/components/kid/print-panel";
import { NarratorPanel } from "@/components/kid/narrator-panel";
import { FlowGraph } from "@/components/kid/flow-graph";
import { SAMPLE_CODES, DEFAULT_CODE, CATEGORIES, DIFFICULTIES } from "@/lib/sample-codes";
import { tracePythonCode, type TraceResult } from "@/lib/python-tracer";
import { narrateStep } from "@/lib/narrator";
import { analyzeInputs, extractSuggestedValues } from "@/lib/input-analyzer";
import { useIsDesktop } from "@/hooks/use-media-query";

export default function Home() {
  const [code, setCode] = useState<string>(DEFAULT_CODE);
  const [selectedExample, setSelectedExample] = useState<string>(SAMPLE_CODES[0].id);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(2000);
  const [isRunning, setIsRunning] = useState(false);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const [pyodideError, setPyodideError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("variables");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterDifficulty, setFilterDifficulty] = useState("All");
  const [breakpoints, setBreakpoints] = useState<number[]>([]);
  // inputValues is now a 2D array: [requirementIndex][valueIndex]
  // For non-loop inputs: [["value"]]
  // For loop inputs: [["3"], ["5"], ["7"]] - user can add multiple
  const [inputValues, setInputValues] = useState<string[][]>([[]]);

  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDesktop = useIsDesktop();

  // Dynamically analyze code for input() requirements
  const inputRequirements = useMemo(() => analyzeInputs(code), [code]);

  // Get suggested values from current example description
  const currentExample = SAMPLE_CODES.find((e) => e.id === selectedExample);
  const suggestedValues = useMemo(
    () => (currentExample ? extractSuggestedValues(currentExample.description) : null),
    [currentExample],
  );

  // Initialize/reset inputValues when inputRequirements change
  useEffect(() => {
    setInputValues(inputRequirements.map(() => [""]));
  }, [inputRequirements]);

  // Handle input value change (2D: reqIndex, valIndex)
  const handleInputChange = useCallback((reqIdx: number, valIdx: number, value: string) => {
    setInputValues((prev) => {
      const next = prev.map((arr) => [...arr]);
      if (!next[reqIdx]) next[reqIdx] = [""];
      next[reqIdx][valIdx] = value;
      return next;
    });
  }, []);

  // Add a new input value field for a loop input
  const handleAddInputValue = useCallback((reqIdx: number) => {
    setInputValues((prev) => {
      const next = prev.map((arr) => [...arr]);
      if (!next[reqIdx]) next[reqIdx] = [""];
      next[reqIdx].push("");
      return next;
    });
  }, []);

  // Remove an input value field for a loop input
  const handleRemoveInputValue = useCallback((reqIdx: number, valIdx: number) => {
    setInputValues((prev) => {
      const next = prev.map((arr) => [...arr]);
      if (!next[reqIdx] || next[reqIdx].length <= 1) return prev;
      next[reqIdx].splice(valIdx, 1);
      return next;
    });
  }, []);

  // Reset all input values to empty
  const resetInputValues = useCallback(() => {
    setInputValues(inputRequirements.map(() => [""]));
  }, [inputRequirements]);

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

  // Filter examples
  const filteredExamples = useMemo(() => {
    return SAMPLE_CODES.filter((ex) => {
      if (filterCategory !== "All" && ex.category !== filterCategory) return false;
      if (filterDifficulty !== "All" && ex.difficulty !== filterDifficulty) return false;
      return true;
    });
  }, [filterCategory, filterDifficulty]);

  // Snapshot of inputs used for the last run (for display in "Inputs Used")
  const [lastRunInputs, setLastRunInputs] = useState<string[]>([]);

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setPyodideError(null);
    setPyodideLoading(true);
    try {
      // Flatten the 2D inputValues array into a 1D list of inputs
      // For non-loop inputs: take the single value
      // For loop inputs: take all values (one per loop iteration)
      const inputs: string[] = [];
      inputRequirements.forEach((req, reqIdx) => {
        const values = inputValues[reqIdx] || [""];
        if (req.inLoop) {
          // For loop inputs, add all non-empty values
          values.forEach((v) => {
            if (v.trim()) inputs.push(v.trim());
          });
        } else {
          // For non-loop inputs, take the first (and only) value
          inputs.push((values[0] || "").trim());
        }
      });
      // Store a snapshot of the inputs used for this run (for display)
      setLastRunInputs([...inputs]);
      const result = await tracePythonCode(code, inputs);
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
      // NOTE: Do NOT reset inputValues here - keep them so the user can
      // see what they entered and modify for the next run.
    }
  }, [code, inputValues, inputRequirements]);

  const handleReset = useCallback(() => {
    setTraceResult(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setPyodideError(null);
    setLastRunInputs([]);
    resetInputValues();
  }, [resetInputValues]);

  // Toggle a breakpoint on a line number
  const handleToggleBreakpoint = useCallback((line: number) => {
    setBreakpoints((prev) =>
      prev.includes(line) ? prev.filter((l) => l !== line) : [...prev, line].sort((a, b) => a - b)
    );
  }, []);

  // Check if current step is at a breakpoint
  const atBreakpoint = useMemo(() => {
    if (!traceResult || breakpoints.length === 0) return false;
    const step = traceResult.steps[currentStepIndex];
    if (!step || step.type === "call" && step.funcName === "<module>") return false;
    return breakpoints.includes(step.lineNo);
  }, [traceResult, currentStepIndex, breakpoints]);

  useEffect(() => {
    if (!isPlaying || !traceResult) return;
    const total = traceResult.steps.length;
    playIntervalRef.current = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= total - 1) {
          setIsPlaying(false);
          return prev;
        }
        const next = prev + 1;
        // Stop at breakpoint (if breakpoints exist)
        if (breakpoints.length > 0) {
          const nextStep = traceResult.steps[next];
          if (nextStep && breakpoints.includes(nextStep.lineNo) && nextStep.type !== "call") {
            setIsPlaying(false);
          }
        }
        return next;
      });
    }, speed);
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, speed, traceResult, breakpoints]);

  useEffect(() => {
    if (traceResult && currentStepIndex >= traceResult.steps.length - 1) {
      setIsPlaying(false);
    }
  }, [currentStepIndex, traceResult]);

  // Continue to next breakpoint (or end if no more breakpoints)
  const handleContinue = useCallback(() => {
    if (!traceResult) return;
    setIsPlaying(true);
  }, [traceResult]);

  const handleSelectExample = (id: string) => {
    const ex = SAMPLE_CODES.find((e) => e.id === id);
    if (ex) {
      setCode(ex.code);
      setSelectedExample(id);
      setTraceResult(null);
      setCurrentStepIndex(0);
      setIsPlaying(false);
      setPyodideError(null);
      setBreakpoints([]); // Clear breakpoints when switching examples
      setLastRunInputs([]); // Clear last run inputs when switching examples
    }
  };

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

  // Shared inspector tabs content
  const inspectorTabs = (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className="flex min-h-0 flex-1 flex-col"
    >
      <TabsList className="mx-3 mt-2 grid h-9 shrink-0 grid-cols-4 gap-1 rounded-md border border-zinc-200 bg-zinc-50 p-1">
        <TabsTrigger
          value="variables"
          className="gap-1 text-[11px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm sm:text-[12px]"
        >
          <Box className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Variables</span>
        </TabsTrigger>
        <TabsTrigger
          value="calls"
          className="gap-1 text-[11px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm sm:text-[12px]"
        >
          <Layers className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Stack</span>
        </TabsTrigger>
        <TabsTrigger
          value="flow"
          className="gap-1 text-[11px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm sm:text-[12px]"
        >
          <GitBranch className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Flow</span>
        </TabsTrigger>
        <TabsTrigger
          value="data"
          className="gap-1 text-[11px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm sm:text-[12px]"
        >
          <Database className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Data</span>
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
      <TabsContent value="flow" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
        <FlowGraph
          steps={traceResult?.steps ?? []}
          currentStepIndex={currentStepIndex}
          code={code}
          onJumpToStep={setCurrentStepIndex}
        />
      </TabsContent>
      <TabsContent value="data" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
        <TreasurePanel step={currentStep} previousStep={previousStep} />
      </TabsContent>
    </Tabs>
  );

  // Step controls shared
  const stepControls = traceResult ? (
    <StepControls
      stepIndex={currentStepIndex}
      totalSteps={traceResult.steps.length}
      isPlaying={isPlaying}
      speed={speed}
      hasBreakpoints={breakpoints.length > 0}
      atBreakpoint={atBreakpoint}
      onPlay={() => {
        if (currentStepIndex >= traceResult.steps.length - 1) {
          setCurrentStepIndex(0);
        }
        setIsPlaying(true);
      }}
      onContinue={handleContinue}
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
    <div className="flex items-center justify-center py-1 text-[11px] text-zinc-400 sm:text-[12px]">
      Press Run to start. Click line numbers to add breakpoints.
    </div>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="flex shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-900">
            <FileCode className="h-4 w-4 text-white" />
          </div>
          <span className="text-[14px] font-semibold tracking-tight text-zinc-900 sm:text-[15px]">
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

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {/* Filters - hidden on very small screens */}
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="hidden h-8 w-[110px] border-zinc-200 bg-white text-[11px] text-zinc-600 hover:bg-zinc-50 md:flex">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-60 border-zinc-200 bg-white">
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat} className="text-[12px]">
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
            <SelectTrigger className="hidden h-8 w-[100px] border-zinc-200 bg-white text-[11px] text-zinc-600 hover:bg-zinc-50 md:flex">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-60 border-zinc-200 bg-white">
              {DIFFICULTIES.map((diff) => (
                <SelectItem key={diff} value={diff} className="text-[12px]">
                  {diff}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedExample} onValueChange={handleSelectExample}>
            <SelectTrigger className="h-8 w-[140px] border-zinc-200 bg-white font-mono text-[11px] text-zinc-700 hover:bg-zinc-50 sm:w-[200px] sm:text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80 border-zinc-200 bg-white">
              {filteredExamples.map((ex) => (
                <SelectItem
                  key={ex.id}
                  value={ex.id}
                  className="font-mono text-[11px] focus:bg-zinc-50 sm:text-[12px]"
                >
                  <span className="flex items-center gap-2">
                    <span className={
                      ex.difficulty === "Easy" ? "text-emerald-600" :
                      ex.difficulty === "Medium" ? "text-amber-600" :
                      "text-red-600"
                    }>
                      {ex.difficulty[0]}
                    </span>
                    <span>{ex.title}</span>
                  </span>
                </SelectItem>
              ))}
              {filteredExamples.length === 0 && (
                <div className="px-2 py-4 text-center text-[12px] text-zinc-400">
                  No examples match filters
                </div>
              )}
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
                <span className="hidden sm:inline">{pyodideLoading ? "Loading..." : "Running..."}</span>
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
          <span className={
            currentExample.difficulty === "Easy" ? "text-emerald-600" :
            currentExample.difficulty === "Medium" ? "text-amber-600" :
            "text-red-600"
          }>
            {currentExample.difficulty}
          </span>
          {" · "}
          {currentExample.category}
          {" · "}
          {currentExample.description}
        </div>
      )}

      {/* Main content - responsive */}
      <main className="min-h-0 flex-1">
        {isDesktop ? (
          /* Desktop: resizable side-by-side */
          <ResizablePanelGroup direction="horizontal" className="h-full">
            <ResizablePanel defaultSize={50} minSize={30}>
              <ResizablePanelGroup direction="vertical">
                <ResizablePanel defaultSize={65} minSize={25}>
                  <div className="flex h-full flex-col">
                    <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 py-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                        Source
                      </span>
                      {inputRequirements.length > 0 && (
                        <span className="ml-auto flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600">
                          <Terminal className="h-3 w-3" />
                          {inputRequirements.length} input{inputRequirements.length > 1 ? "s" : ""} needed
                        </span>
                      )}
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
                        breakpoints={breakpoints}
                        onToggleBreakpoint={handleToggleBreakpoint}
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
                    inputRequirements={inputRequirements}
                    inputValues={inputValues}
                    onInputChange={handleInputChange}
                    onAddInputValue={handleAddInputValue}
                    onRemoveInputValue={handleRemoveInputValue}
                    hasRun={!!traceResult}
                    suggestedValues={suggestedValues}
                    lastRunInputs={lastRunInputs}
                  />
                </ResizablePanel>
              </ResizablePanelGroup>
            </ResizablePanel>

            <ResizableHandle className="bg-zinc-200" />

            <ResizablePanel defaultSize={50} minSize={30}>
              <div className="flex h-full flex-col">
                <NarratorPanel
                  narration={narration}
                  stepNumber={traceResult ? currentStepIndex : null}
                  totalSteps={traceResult?.steps.length ?? null}
                />
                {inspectorTabs}
                <div className="shrink-0 border-t border-zinc-200 bg-white px-3 py-2.5">
                  {stepControls}
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          /* Mobile/Tablet: stacked with tabbed panels */
          <div className="flex h-full flex-col">
            {/* Narrator - always visible */}
            <NarratorPanel
              narration={narration}
              stepNumber={traceResult ? currentStepIndex : null}
              totalSteps={traceResult?.steps.length ?? null}
            />

            {/* Mobile tab switcher: Code | Inspect | Output */}
            <MobileTabs
              code={code}
              setCode={setCode}
              currentLine={currentStep?.lineNo ?? null}
              touchedLines={touchedLines}
              readOnly={isRunning}
              isRunning={isRunning}
              stdout={accumulatedStdout}
              hasError={!!traceResult?.error}
              errorMessage={traceResult?.error}
              errorTraceback={traceResult?.errorTraceback}
              errorStep={
                traceResult?.errorStep != null
                  ? traceResult.steps[traceResult.errorStep]?.lineNo ?? null
                  : null
              }
              inspectorTabs={inspectorTabs}
              inputRequirements={inputRequirements}
              inputValues={inputValues}
              onInputChange={handleInputChange}
              onAddInputValue={handleAddInputValue}
              onRemoveInputValue={handleRemoveInputValue}
              hasRun={!!traceResult}
              suggestedValues={suggestedValues}
              lastRunInputs={lastRunInputs}
              breakpoints={breakpoints}
              onToggleBreakpoint={handleToggleBreakpoint}
            />

            {/* Step controls - fixed at bottom */}
            <div className="shrink-0 border-t border-zinc-200 bg-white px-2 py-2 sm:px-3 sm:py-2.5">
              {stepControls}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Mobile tab component: Code / Inspect / Output
function MobileTabs({
  code,
  setCode,
  currentLine,
  touchedLines,
  readOnly,
  isRunning,
  stdout,
  hasError,
  errorMessage,
  errorTraceback,
  errorStep,
  inspectorTabs,
  inputRequirements,
  inputValues,
  onInputChange,
  onAddInputValue,
  onRemoveInputValue,
  hasRun,
  suggestedValues,
  lastRunInputs,
  breakpoints,
  onToggleBreakpoint,
}: {
  code: string;
  setCode: (c: string) => void;
  currentLine: number | null;
  touchedLines: number[];
  readOnly: boolean;
  isRunning: boolean;
  stdout: string;
  hasError: boolean;
  errorMessage?: string;
  errorTraceback?: string;
  errorStep?: number | null;
  inspectorTabs: React.ReactNode;
  inputRequirements: InputRequirement[];
  inputValues: string[][];
  onInputChange: (reqIdx: number, valIdx: number, value: string) => void;
  onAddInputValue: (reqIdx: number) => void;
  onRemoveInputValue: (reqIdx: number, valIdx: number) => void;
  hasRun: boolean;
  suggestedValues?: string[] | null;
  lastRunInputs?: string[];
  breakpoints: number[];
  onToggleBreakpoint: (line: number) => void;
}) {
  const [mobileTab, setMobileTab] = useState("inspect");

  return (
    <Tabs value={mobileTab} onValueChange={setMobileTab} className="flex min-h-0 flex-1 flex-col">
      <TabsList className="mx-2 mt-2 grid h-9 shrink-0 grid-cols-3 gap-1 rounded-md border border-zinc-200 bg-zinc-50 p-1">
        <TabsTrigger
          value="code"
          className="gap-1 text-[12px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm"
        >
          <FileCode className="h-3.5 w-3.5" /> Code
        </TabsTrigger>
        <TabsTrigger
          value="inspect"
          className="gap-1 text-[12px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm"
        >
          <Search className="h-3.5 w-3.5" /> Inspect
        </TabsTrigger>
        <TabsTrigger
          value="output"
          className="gap-1 text-[12px] font-medium data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-sm"
        >
          <Box className="h-3.5 w-3.5" /> Output
        </TabsTrigger>
      </TabsList>

      <TabsContent value="code" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Source
            </span>
            {inputRequirements.length > 0 && (
              <span className="ml-auto flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600">
                <Terminal className="h-3 w-3" />
                {inputRequirements.length} input{inputRequirements.length > 1 ? "s" : ""} needed
              </span>
            )}
            <span className="ml-auto font-mono text-[10px] text-zinc-400">
              {code.split("\n").length} lines
            </span>
          </div>
          <div className="min-h-0 flex-1">
            <CodeViewer
              code={code}
              onChange={setCode}
              currentLine={currentLine}
              highlightLines={touchedLines}
              readOnly={readOnly}
              breakpoints={breakpoints}
              onToggleBreakpoint={onToggleBreakpoint}
            />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="inspect" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
        <div className="flex h-full flex-col">
          {inspectorTabs}
        </div>
      </TabsContent>

      <TabsContent value="output" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden">
        <PrintPanel
          stdout={stdout}
          hasError={hasError}
          errorMessage={errorMessage}
          errorTraceback={errorTraceback}
          errorStep={errorStep}
          inputRequirements={inputRequirements}
          inputValues={inputValues}
          onInputChange={onInputChange}
          onAddInputValue={onAddInputValue}
          onRemoveInputValue={onRemoveInputValue}
          hasRun={hasRun}
          suggestedValues={suggestedValues}
          lastRunInputs={lastRunInputs}
        />
      </TabsContent>
    </Tabs>
  );
}
