"use client";

import { useEffect, useMemo, useRef } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodeViewerProps {
  code: string;
  onChange?: (code: string) => void;
  currentLine?: number | null;
  readOnly?: boolean;
  highlightLines?: number[];
  breakpoints?: number[];
  onToggleBreakpoint?: (line: number) => void;
}

const LINE_HEIGHT = 22;
const PAD_TOP = 12;
const PAD_LEFT = 16;

export function CodeViewer({
  code,
  onChange,
  currentLine,
  readOnly = false,
  highlightLines = [],
  breakpoints = [],
  onToggleBreakpoint,
}: CodeViewerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLDivElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const highlightOverlayRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => code.split("\n"), [code]);

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = ta.scrollTop;
    }
    if (highlightOverlayRef.current) {
      highlightOverlayRef.current.scrollTop = ta.scrollTop;
      highlightOverlayRef.current.scrollLeft = ta.scrollLeft;
    }
  };

  useEffect(() => {
    if (currentLine == null) return;
    const ta = textareaRef.current;
    if (!ta) return;
    const targetY = (currentLine - 1) * LINE_HEIGHT;
    const viewportTop = ta.scrollTop;
    const viewportBottom = viewportTop + ta.clientHeight;
    if (targetY < viewportTop + 40 || targetY > viewportBottom - 60) {
      ta.scrollTop = Math.max(0, targetY - ta.clientHeight / 2);
      handleScroll();
    }
  }, [currentLine]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white font-mono text-[13px] leading-[22px]">
      {/* Line number gutter with breakpoint support */}
      <div
        ref={lineNumbersRef}
        className="absolute left-0 top-0 z-30 select-none overflow-hidden border-r border-zinc-100 bg-white py-3"
        style={{ width: "42px", height: "100%" }}
      >
        <div>
          {lines.map((_, i) => {
            const lineNo = i + 1;
            const isCurrent = lineNo === currentLine;
            const hasBreakpoint = breakpoints.includes(lineNo);
            return (
              <div
                key={i}
                style={{ height: `${LINE_HEIGHT}px` }}
                className="group relative flex items-center justify-end pr-2"
              >
                {/* Breakpoint dot - clickable */}
                {onToggleBreakpoint && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggleBreakpoint(lineNo);
                    }}
                    className="absolute left-1 top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-full transition-all"
                    title={hasBreakpoint ? "Remove breakpoint" : "Add breakpoint"}
                  >
                    {hasBreakpoint ? (
                      <span className="h-3 w-3 rounded-full bg-red-500 shadow-sm ring-1 ring-red-300" />
                    ) : (
                      <span className="h-3 w-3 rounded-full bg-transparent opacity-0 ring-1 ring-zinc-300 transition-opacity group-hover:opacity-100 hover:bg-red-200 hover:ring-red-400" />
                    )}
                  </button>
                )}
                <span
                  className={
                    "text-[12px] transition-colors " +
                    (isCurrent ? "font-semibold text-zinc-900" : "text-zinc-300")
                  }
                >
                  {lineNo}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Highlight overlay */}
      <div
        ref={highlightOverlayRef}
        className="absolute top-0 z-10 overflow-hidden"
        style={{ left: "42px", right: 0, height: "100%" }}
      >
        <div style={{ paddingTop: PAD_TOP, paddingLeft: PAD_LEFT, paddingBottom: 200 }}>
          {lines.map((_, i) => {
            const lineNo = i + 1;
            const isCurrent = lineNo === currentLine;
            const isTouched = highlightLines.includes(lineNo) && !isCurrent;
            const hasBreakpoint = breakpoints.includes(lineNo);
            return (
              <div
                key={i}
                style={{ height: `${LINE_HEIGHT}px` }}
                className={
                  isCurrent
                    ? "rounded-sm bg-blue-50"
                    : isTouched
                      ? "bg-zinc-50/60"
                      : ""
                }
              >
                {hasBreakpoint && (
                  <div className="h-full w-0.5 bg-red-400/30" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Syntax-highlighted code */}
      <div
        ref={preRef}
        className="absolute top-0 z-20 overflow-auto"
        style={{ left: "42px", right: 0, height: "100%" }}
        aria-hidden
      >
        <div style={{ paddingTop: PAD_TOP, paddingLeft: PAD_LEFT, paddingBottom: 200, paddingRight: 16 }}>
          <SyntaxHighlighter
            language="python"
            style={oneLight}
            customStyle={{
              margin: 0,
              padding: 0,
              background: "transparent",
              fontSize: "13px",
              lineHeight: "22px",
              fontFamily: "var(--font-jetbrains), ui-monospace, SFMono-Regular, monospace",
            }}
            codeTagProps={{
              style: {
                fontFamily: "var(--font-jetbrains), ui-monospace, SFMono-Regular, monospace",
              },
            }}
            showLineNumbers={false}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      </div>

      {/* Editable textarea overlay */}
      <textarea
        ref={textareaRef}
        value={code}
        onChange={(e) => onChange?.(e.target.value)}
        onScroll={handleScroll}
        readOnly={readOnly}
        spellCheck={false}
        className="absolute top-0 z-40 resize-none overflow-auto whitespace-pre bg-transparent caret-blue-500 outline-none"
        style={{
          left: "42px",
          right: 0,
          height: "100%",
          paddingTop: PAD_TOP,
          paddingLeft: PAD_LEFT,
          paddingRight: 16,
          paddingBottom: 200,
          fontSize: "13px",
          lineHeight: "22px",
          fontFamily: "var(--font-jetbrains), ui-monospace, SFMono-Regular, monospace",
          color: "transparent",
          textShadow: "none",
        }}
        wrap="off"
      />
    </div>
  );
}
