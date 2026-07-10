"use client";

import { motion } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronFirst,
  ChevronLast,
  RotateCcw,
  FastForward,
  Circle,
} from "lucide-react";

interface StepControlsProps {
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number; // milliseconds per step
  hasBreakpoints: boolean;
  atBreakpoint: boolean;
  onPlay: () => void;
  onPause: () => void;
  onContinue: () => void; // play until next breakpoint
  onStepForward: () => void;
  onStepBackward: () => void;
  onJumpToStart: () => void;
  onJumpToEnd: () => void;
  onSpeedChange: (speed: number) => void;
  onReset: () => void;
}

// Speed presets: milliseconds per step
// 1x = 3s/step, 2x = 2s/step, 3x = 1s/step, 4x = 0.5s/step, 5x = 0.2s/step
const SPEED_PRESETS = [
  { label: "1x", value: 3000, name: "Slow" },
  { label: "2x", value: 2000, name: "Normal" },
  { label: "3x", value: 1000, name: "Fast" },
  { label: "4x", value: 500, name: "Faster" },
  { label: "5x", value: 200, name: "Turbo" },
];

export function StepControls({
  stepIndex,
  totalSteps,
  isPlaying,
  speed,
  hasBreakpoints,
  atBreakpoint,
  onPlay,
  onPause,
  onContinue,
  onStepForward,
  onStepBackward,
  onJumpToStart,
  onJumpToEnd,
  onSpeedChange,
  onReset,
}: StepControlsProps) {
  const atStart = stepIndex <= 0;
  const atEnd = stepIndex >= totalSteps - 1;

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {/* Reset */}
      <button
        onClick={onReset}
        title="Reset"
        className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>

      {/* Jump to start */}
      <button
        onClick={onJumpToStart}
        disabled={atStart}
        title="Jump to start"
        className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronFirst className="h-4 w-4" />
      </button>

      {/* Step back */}
      <button
        onClick={onStepBackward}
        disabled={atStart}
        title="Step back (Left arrow)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <SkipBack className="h-4 w-4 fill-current" />
      </button>

      {/* Play / Pause - changes based on breakpoints */}
      {hasBreakpoints ? (
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={isPlaying ? onPause : onContinue}
          disabled={!isPlaying && atEnd}
          title={isPlaying ? "Pause (Space)" : "Continue to next breakpoint (Space)"}
          className={
            "flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
            (atBreakpoint && !isPlaying
              ? "bg-red-500 text-white hover:bg-red-600"
              : "bg-zinc-900 text-white hover:bg-zinc-800")
          }
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" /> Pause
            </>
          ) : (
            <>
              <FastForward className="h-3.5 w-3.5 fill-current" /> Continue
            </>
          )}
        </motion.button>
      ) : (
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={isPlaying ? onPause : onPlay}
          disabled={!isPlaying && atEnd}
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          className="flex h-9 items-center gap-1.5 rounded-md bg-zinc-900 px-4 text-[13px] font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" /> Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" /> Play
            </>
          )}
        </motion.button>
      )}

      {/* Step forward */}
      <button
        onClick={onStepForward}
        disabled={atEnd}
        title="Step forward (Right arrow)"
        className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <SkipForward className="h-4 w-4 fill-current" />
      </button>

      {/* Jump to end */}
      <button
        onClick={onJumpToEnd}
        disabled={atEnd}
        title="Jump to end"
        className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronLast className="h-4 w-4" />
      </button>

      {/* Breakpoint indicator */}
      {hasBreakpoints && (
        <div className="flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-[10px] font-medium text-red-600">
          <Circle className="h-2 w-2 fill-red-500 text-red-500" />
          {atBreakpoint ? "Stopped at breakpoint" : "Breakpoints active"}
        </div>
      )}

      {/* Speed selector */}
      {totalSteps > 0 && (
        <div className="flex items-center gap-0.5 rounded-md border border-zinc-200 bg-white p-0.5">
          {SPEED_PRESETS.map((preset) => {
            const isActive = speed === preset.value;
            return (
              <button
                key={preset.value}
                onClick={() => onSpeedChange(preset.value)}
                title={`${preset.name} (${preset.value / 1000}s per step)`}
                className={
                  "flex h-7 min-w-[32px] items-center justify-center rounded px-1.5 font-mono text-[11px] font-medium transition-colors " +
                  (isActive
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900")
                }
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
