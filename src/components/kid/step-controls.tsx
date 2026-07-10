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
} from "lucide-react";

interface StepControlsProps {
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  onPlay: () => void;
  onPause: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onJumpToStart: () => void;
  onJumpToEnd: () => void;
  onSpeedChange: (speed: number) => void;
  onReset: () => void;
}

const SPEED_PRESETS = [
  { label: "🐢", value: 5,   name: "Slow" },
  { label: "🚶", value: 15,  name: "Medium" },
  { label: "🏃", value: 50,  name: "Fast" },
  { label: "⚡", value: 120, name: "Turbo" },
];

export function StepControls({
  stepIndex,
  totalSteps,
  isPlaying,
  speed,
  onPlay,
  onPause,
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
    <div className="flex flex-wrap items-center justify-center gap-2">
      {/* Reset button */}
      <button
        onClick={onReset}
        title="Start over"
        className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-stone-200 bg-white text-stone-400 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-400 active:scale-90"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      {/* Jump to start */}
      <button
        onClick={onJumpToStart}
        disabled={atStart}
        title="Jump to start"
        className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-stone-200 bg-white text-stone-500 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-500 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-stone-200 disabled:hover:bg-white disabled:hover:text-stone-500"
      >
        <ChevronFirst className="h-5 w-5" />
      </button>

      {/* Step back */}
      <button
        onClick={onStepBackward}
        disabled={atStart}
        title="Step back (← key)"
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-stone-200 bg-white text-stone-500 transition-all hover:border-sky-200 hover:bg-sky-50 hover:text-sky-500 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
      >
        <SkipBack className="h-5 w-5 fill-current" />
      </button>

      {/* Play / Pause — big and prominent */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={isPlaying ? onPause : onPlay}
        disabled={!isPlaying && atEnd}
        title={isPlaying ? "Pause (Space)" : "Play (Space)"}
        className={`flex h-14 items-center gap-2 rounded-full px-6 font-display text-[15px] font-bold text-white shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
          isPlaying
            ? "bg-gradient-to-r from-amber-400 to-orange-400 shadow-amber-200"
            : "bg-gradient-to-r from-emerald-400 to-teal-400 shadow-emerald-200"
        }`}
      >
        {isPlaying ? (
          <>
            <Pause className="h-5 w-5 fill-current" /> Pause
          </>
        ) : (
          <>
            <Play className="h-5 w-5 fill-current" /> Play
          </>
        )}
      </motion.button>

      {/* Step forward */}
      <button
        onClick={onStepForward}
        disabled={atEnd}
        title="Step forward (→ key)"
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-stone-200 bg-white text-stone-500 transition-all hover:border-sky-200 hover:bg-sky-50 hover:text-sky-500 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
      >
        <SkipForward className="h-5 w-5 fill-current" />
      </button>

      {/* Jump to end */}
      <button
        onClick={onJumpToEnd}
        disabled={atEnd}
        title="Jump to end"
        className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-stone-200 bg-white text-stone-500 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-500 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
      >
        <ChevronLast className="h-5 w-5" />
      </button>

      {/* Speed presets */}
      {totalSteps > 0 && (
        <div className="ml-2 flex items-center gap-1 rounded-full border-2 border-stone-200 bg-white p-1">
          {SPEED_PRESETS.map((preset) => {
            const isActive = speed === preset.value;
            return (
              <button
                key={preset.value}
                onClick={() => onSpeedChange(preset.value)}
                title={`${preset.name} (${preset.value} steps/sec)`}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[16px] transition-all active:scale-90 ${
                  isActive
                    ? "bg-emerald-100 ring-2 ring-emerald-300"
                    : "hover:bg-stone-100"
                }`}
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
