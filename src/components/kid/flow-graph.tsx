"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";
import type { TraceStep, SerializedValue } from "@/lib/python-tracer";

interface FlowGraphProps {
  steps: TraceStep[];
  currentStepIndex: number;
  code: string;
  onJumpToStep: (index: number) => void;
}

interface VariableChange {
  stepIndex: number;
  value: SerializedValue;
  status: "added" | "changed";
}

interface VariableHistory {
  name: string;
  changes: VariableChange[];
}

// Node width in pixels
const NODE_SPACING = 26;
const NODE_RADIUS = 5;
const PLAYHEAD_WIDTH = 2;

// Step type colors
const typeColors: Record<string, string> = {
  line: "#a1a1aa",       // zinc-400
  call: "#3b82f6",       // blue-500
  return: "#a855f7",     // purple-500
  exception: "#ef4444",  // red-500
};

// Check if a source line is a decision point (if/elif/else/for/while)
function isDecisionLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("if ") ||
    trimmed.startsWith("elif ") ||
    trimmed.startsWith("else:") ||
    trimmed.startsWith("for ") ||
    trimmed.startsWith("while ") ||
    trimmed.startsWith("try:")
  );
}

// Compute variable change history from steps
function computeVariableHistory(steps: TraceStep[], upToStep: number): VariableHistory[] {
  const histories: Map<string, VariableHistory> = new Map();

  for (let i = 0; i <= upToStep && i < steps.length; i++) {
    const step = steps[i];
    const curAll: Record<string, SerializedValue> = {
      ...(step.globals || {}),
      ...(step.locals || {}),
    };

    // Find previous step's variables
    const prevAll: Record<string, SerializedValue> = {};
    if (i > 0) {
      const prev = steps[i - 1];
      Object.assign(prevAll, prev.globals || {});
      Object.assign(prevAll, prev.locals || {});
    }

    for (const [name, val] of Object.entries(curAll)) {
      if (name.startsWith("_")) continue;
      // Skip functions and types
      if (val.type === "function" || val.type === "type") continue;

      let hist = histories.get(name);
      if (!hist) {
        hist = { name, changes: [] };
        histories.set(name, hist);
      }

      const prevVal = prevAll[name];
      let status: "added" | "changed" = "changed";
      if (!prevVal) {
        status = "added";
      } else if (JSON.stringify(prevVal) === JSON.stringify(val)) {
        continue; // no change
      }

      // Avoid duplicate entries at same step
      if (hist.changes.length > 0 && hist.changes[hist.changes.length - 1].stepIndex === i) {
        hist.changes[hist.changes.length - 1] = { stepIndex: i, value: val, status };
      } else {
        hist.changes.push({ stepIndex: i, value: val, status });
      }
    }
  }

  return Array.from(histories.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function valuePreview(v: SerializedValue): string {
  if (!v) return "-";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  if (v.type === "bool") return v.value ? "True" : "False";
  if (v.type === "int" || v.type === "float") return String(v.value);
  if (v.type === "list" || v.type === "tuple" || v.type === "set") {
    const items = Array.isArray(v.value) ? v.value : [];
    if (items.length <= 4) return v.repr || "[]";
    return `[${items.length} items]`;
  }
  if (v.type === "dict") {
    const entries = Object.entries(v.value || {});
    return entries.length === 0 ? "{}" : `{${entries.length} keys}`;
  }
  const repr = v.repr || String(v.value);
  if (repr.startsWith("<function")) return "<function>";
  return repr.length > 16 ? repr.slice(0, 16) + "..." : repr;
}

export function FlowGraph({ steps, currentStepIndex, code, onJumpToStep }: FlowGraphProps) {
  const [selectedVar, setSelectedVar] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const codeLines = useMemo(() => code.split("\n"), [code]);

  const variableHistory = useMemo(
    () => computeVariableHistory(steps, currentStepIndex),
    [steps, currentStepIndex],
  );

  // Calculate which steps involve the selected variable
  const highlightedSteps = useMemo(() => {
    if (!selectedVar) return null;
    const hist = variableHistory.find((h) => h.name === selectedVar);
    if (!hist) return null;
    return new Set(hist.changes.map((c) => c.stepIndex));
  }, [selectedVar, variableHistory]);

  // Auto-scroll to keep current step visible
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const targetX = currentStepIndex * NODE_SPACING;
    const visibleStart = container.scrollLeft;
    const visibleEnd = visibleStart + container.clientWidth;
    if (targetX < visibleStart + 50 || targetX > visibleEnd - 50) {
      container.scrollTo({
        left: Math.max(0, targetX - container.clientWidth / 2),
        behavior: "smooth",
      });
    }
  }, [currentStepIndex]);

  if (steps.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-[13px] text-zinc-400">Run the code to see the execution flow.</p>
      </div>
    );
  }

  const totalWidth = steps.length * NODE_SPACING + 40;
  const visibleSteps = currentStepIndex + 1; // Only show steps up to current

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-zinc-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          Execution Flow
        </span>
        {selectedVar && (
          <button
            onClick={() => setSelectedVar(null)}
            className="flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-600 hover:bg-blue-100"
          >
            {selectedVar} <span className="text-blue-400">x</span>
          </button>
        )}
        <div className="ml-auto flex items-center gap-3 text-[10px] text-zinc-400">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-zinc-400" /> Line
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-500" /> Call
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-purple-500" /> Return
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rotate-45 bg-amber-500" /> Decision
          </span>
        </div>
      </div>

      {/* Execution path - horizontally scrollable */}
      <div ref={scrollRef} className="shrink-0 overflow-x-auto border-b border-zinc-200">
        <svg width={totalWidth} height={70} className="block">
          {/* Connection line */}
          <line
            x1={20}
            y1={35}
            x2={20 + (visibleSteps - 1) * NODE_SPACING}
            y2={35}
            stroke="#e4e4e7"
            strokeWidth={1.5}
          />

          {/* Playhead at current step */}
          <line
            x1={20 + currentStepIndex * NODE_SPACING}
            y1={5}
            x2={20 + currentStepIndex * NODE_SPACING}
            y2={65}
            stroke="#3b82f6"
            strokeWidth={PLAYHEAD_WIDTH}
            opacity={0.3}
          />

          {/* Render nodes up to current step */}
          {steps.slice(0, visibleSteps).map((step, i) => {
            const x = 20 + i * NODE_SPACING;
            const y = 35;
            const isCurrent = i === currentStepIndex;
            const isDecision = step.lineNo > 0 && step.lineNo <= codeLines.length
              ? isDecisionLine(codeLines[step.lineNo - 1])
              : false;
            const isDimmed = highlightedSteps !== null && !highlightedSteps.has(i);
            const isHighlighted = highlightedSteps !== null && highlightedSteps.has(i);

            const color = step.type === "exception"
              ? "#ef4444"
              : step.type === "call"
                ? "#3b82f6"
                : step.type === "return"
                  ? "#a855f7"
                  : isDecision
                    ? "#f59e0b"
                    : "#a1a1aa";

            return (
              <g
                key={i}
                onClick={() => onJumpToStep(i)}
                className="cursor-pointer"
                opacity={isDimmed ? 0.25 : 1}
              >
                {/* Highlight ring for highlighted steps */}
                {isHighlighted && (
                  <circle cx={x} cy={y} r={9} fill={color} opacity={0.2} />
                )}
                {/* Current step ring */}
                {isCurrent && (
                  <circle cx={x} cy={y} r={9} fill="none" stroke="#3b82f6" strokeWidth={1.5}>
                    <animate attributeName="r" values="9;11;9" dur="1.5s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.8;0.3;0.8" dur="1.5s" repeatCount="indefinite" />
                  </circle>
                )}
                {/* Node shape */}
                {isDecision ? (
                  <rect
                    x={x - 5}
                    y={y - 5}
                    width={10}
                    height={10}
                    transform={`rotate(45 ${x} ${y})`}
                    fill={isCurrent ? color : "white"}
                    stroke={color}
                    strokeWidth={isCurrent ? 0 : 1.5}
                  />
                ) : (
                  <circle
                    cx={x}
                    cy={y}
                    r={isCurrent ? NODE_RADIUS + 1 : NODE_RADIUS}
                    fill={isCurrent ? color : "white"}
                    stroke={color}
                    strokeWidth={isCurrent ? 0 : 1.5}
                  />
                )}
                {/* Step number tooltip on hover */}
                <title>
                  {`Step ${i + 1}: ${step.type} on line ${step.lineNo} in ${step.funcName}()`}
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Variable change tracks */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-3 py-2">
          <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Variable Timeline {selectedVar && `- click a dot to jump, click name to filter`}
          </div>
          {variableHistory.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-zinc-400">
              No variables created yet.
            </p>
          ) : (
            <div className="space-y-0.5">
              {variableHistory.map((vh) => {
                const isSelected = selectedVar === vh.name;
                const isDimmed = selectedVar !== null && !isSelected;
                const currentValue = vh.changes[vh.changes.length - 1]?.value;
                return (
                  <div
                    key={vh.name}
                    className={
                      "flex items-center gap-2 rounded-md px-1 py-1 transition-opacity " +
                      (isDimmed ? "opacity-30" : "opacity-100")
                    }
                  >
                    {/* Variable name - clickable */}
                    <button
                      onClick={() => setSelectedVar(isSelected ? null : vh.name)}
                      className={
                        "w-20 shrink-0 truncate text-left font-mono text-[12px] font-medium transition-colors " +
                        (isSelected ? "text-blue-600" : "text-zinc-700 hover:text-zinc-900")
                      }
                    >
                      {vh.name}
                    </button>

                    {/* Timeline SVG */}
                    <div className="min-w-0 flex-1 overflow-x-auto">
                      <svg
                        width={Math.max(totalWidth, 200)}
                        height={24}
                        className="block"
                      >
                        {/* Baseline */}
                        <line
                          x1={20}
                          y1={12}
                          x2={20 + Math.max(visibleSteps - 1, 0) * NODE_SPACING}
                          y2={12}
                          stroke="#e4e4e7"
                          strokeWidth={1}
                        />
                        {/* Change dots */}
                        {vh.changes.map((change, ci) => {
                          const x = 20 + change.stepIndex * NODE_SPACING;
                          const isCurrent = change.stepIndex === currentStepIndex;
                          const color = change.status === "added" ? "#10b98f" : "#f59e0b";
                          return (
                            <g
                              key={ci}
                              onClick={() => onJumpToStep(change.stepIndex)}
                              className="cursor-pointer"
                            >
                              {/* Hover target */}
                              <circle cx={x} cy={12} r={8} fill="transparent" />
                              {/* Visible dot */}
                              <circle
                                cx={x}
                                cy={12}
                                r={isCurrent ? 5 : 4}
                                fill={color}
                                stroke="white"
                                strokeWidth={1.5}
                              />
                              <title>
                                {`Step ${change.stepIndex + 1}: ${vh.name} = ${valuePreview(change.value)} (${change.status})`}
                              </title>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Current value */}
                    <div className="w-24 shrink-0 truncate text-right font-mono text-[11px] text-zinc-500">
                      {valuePreview(currentValue)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 border-t border-zinc-100 px-3 py-2 text-[10px] text-zinc-400">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Created
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Modified
          </span>
          <span className="ml-auto">Click any node or dot to jump to that step</span>
        </div>
      </div>
    </div>
  );
}
