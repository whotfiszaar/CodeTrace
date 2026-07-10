"use client";

import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronFirst,
  ChevronLast,
  RotateCcw,
  Square,
} from "lucide-react";

interface StepControlsProps {
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number; // steps per second
  onPlay: () => void;
  onPause: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onJumpToStart: () => void;
  onJumpToEnd: () => void;
  onSpeedChange: (speed: number) => void;
  onReset: () => void;
  variant?: "compact" | "full";
}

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
  variant = "full",
}: StepControlsProps) {
  const atStart = stepIndex <= 0;
  const atEnd = stepIndex >= totalSteps - 1;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-1">
        <button
          onClick={onJumpToStart}
          disabled={atStart}
          title="Jump to start"
          className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronFirst className="h-4 w-4" />
        </button>
        <button
          onClick={onStepBackward}
          disabled={atStart}
          title="Step back"
          className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <SkipBack className="h-4 w-4" />
        </button>
        {isPlaying ? (
          <button
            onClick={onPause}
            title="Pause"
            className="rounded bg-emerald-500/20 p-1.5 text-emerald-300 transition-colors hover:bg-emerald-500/30"
          >
            <Pause className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={onPlay}
            disabled={atEnd}
            title="Play"
            className="rounded bg-emerald-500/20 p-1.5 text-emerald-300 transition-colors hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Play className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={onStepForward}
          disabled={atEnd}
          title="Step forward"
          className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <SkipForward className="h-4 w-4" />
        </button>
        <button
          onClick={onJumpToEnd}
          disabled={atEnd}
          title="Jump to end"
          className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLast className="h-4 w-4" />
        </button>
      </div>

      {variant === "full" && (
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1">
          <span className="font-mono text-[11px] text-zinc-400">
            step{" "}
            <span className="font-bold text-emerald-300">
              {totalSteps === 0 ? 0 : stepIndex + 1}
            </span>
            <span className="text-zinc-600"> / {totalSteps}</span>
          </span>
        </div>
      )}

      {variant === "full" && (
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1">
          <span className="text-[10px] uppercase tracking-wide text-zinc-500">
            speed
          </span>
          <input
            type="range"
            min={1}
            max={200}
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="h-1 w-24 cursor-pointer appearance-none rounded-full bg-white/10 accent-emerald-400"
          />
          <span className="w-14 font-mono text-[10px] text-zinc-400">
            {speed} steps/s
          </span>
        </div>
      )}

      <button
        onClick={onReset}
        title="Reset"
        className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[11px] text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {variant === "full" && "Reset"}
      </button>
    </div>
  );
}

export function StopButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-medium text-rose-300 transition-colors hover:bg-rose-500/20"
    >
      <Square className="h-3.5 w-3.5 fill-current" />
      Stop
    </button>
  );
}
