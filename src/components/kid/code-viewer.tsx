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
const PAD_RIGHT = 16;
const PAD_BOTTOM = 200;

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
  const lineNumbersInnerRef = useRef<HTMLDivElement>(null);
  const highlightInnerRef = useRef<HTMLDivElement>(null);
  const codeInnerRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => code.split("\n"), [code]);

  // Find the longest line width in characters (for sizing the inner content)
  const longestLineWidth = useMemo(() => {
    return Math.max(...lines.map((l) => l.length), 1);
  }, [lines]);

  // Sync all layers to the textarea's scroll position using transforms.
  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const { scrollTop, scrollLeft } = ta;
    const ty = -scrollTop;
    const tx = -scrollLeft;
    if (lineNumbersInnerRef.current) {
      lineNumbersInnerRef.current.style.transform = `translateY(${ty}px)`;
    }
    if (highlightInnerRef.current) {
      highlightInnerRef.current.style.transform = `translate(${tx}px, ${ty}px)`;
    }
    if (codeInnerRef.current) {
      codeInnerRef.current.style.transform = `translate(${tx}px, ${ty}px)`;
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

  // Check if a line has actual code (not empty/whitespace)
  const hasCode = (lineText: string) => lineText.trim().length > 0;

  // Approximate character width in pixels for JetBrains Mono at 13px
  // Used to size the inner content so it can scroll horizontally
  const CHAR_WIDTH = 7.8; // monospace char width approximation
  const minContentWidth = Math.max(longestLineWidth * CHAR_WIDTH + PAD_LEFT + PAD_RIGHT, 400);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white font-mono text-[13px] leading-[22px]">
      {/* Line number gutter - overflow hidden, inner content translated vertically */}
      <div
        className="absolute left-0 top-0 z-30 select-none overflow-hidden border-r border-zinc-100 bg-white"
        style={{ width: "48px", height: "100%" }}
      >
        <div ref={lineNumbersInnerRef} style={{ paddingTop: PAD_TOP, willChange: "transform" }}>
          {lines.map((lineText, i) => {
            const lineNo = i + 1;
            const isCurrent = lineNo === currentLine;
            const hasBreakpoint = breakpoints.includes(lineNo);
            const lineHasCode = hasCode(lineText);
            return (
              <div
                key={i}
                style={{ height: `${LINE_HEIGHT}px` }}
                className="group relative flex items-center justify-end pr-2"
              >
                {/* Breakpoint dot - only on lines with code */}
                {onToggleBreakpoint && lineHasCode && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggleBreakpoint(lineNo);
                    }}
                    className="absolute left-1.5 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full transition-all hover:bg-red-100"
                    title={hasBreakpoint ? "Remove breakpoint" : "Add breakpoint"}
                  >
                    {hasBreakpoint ? (
                      <span className="h-3 w-3 rounded-full bg-red-500 shadow-sm" />
                    ) : (
                      <span className="h-2.5 w-2.5 rounded-full border border-zinc-200 bg-white transition-colors group-hover:border-red-300 group-hover:bg-red-50" />
                    )}
                  </button>
                )}
                <span
                  className={
                    "ml-5 text-[12px] transition-colors " +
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

      {/* Highlight overlay - overflow hidden, inner content translated both axes */}
      <div
        className="absolute top-0 z-10 overflow-hidden"
        style={{ left: "48px", right: 0, height: "100%" }}
      >
        <div
          ref={highlightInnerRef}
          style={{
            paddingTop: PAD_TOP,
            paddingLeft: PAD_LEFT,
            paddingBottom: PAD_BOTTOM,
            willChange: "transform",
            minWidth: minContentWidth,
          }}
        >
          {lines.map((lineText, i) => {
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

      {/* Syntax-highlighted code - overflow HIDDEN, inner content translated both axes */}
      <div
        className="absolute top-0 z-20 overflow-hidden"
        style={{ left: "48px", right: 0, height: "100%" }}
        aria-hidden
      >
        <div
          ref={codeInnerRef}
          style={{
            paddingTop: PAD_TOP,
            paddingLeft: PAD_LEFT,
            paddingBottom: PAD_BOTTOM,
            paddingRight: PAD_RIGHT,
            willChange: "transform",
            minWidth: minContentWidth,
            width: "max-content",
          }}
        >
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
              whiteSpace: "pre",
              overflow: "visible",
            }}
            codeTagProps={{
              style: {
                fontFamily: "var(--font-jetbrains), ui-monospace, SFMono-Regular, monospace",
                whiteSpace: "pre",
              },
            }}
            showLineNumbers={false}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      </div>

      {/* Editable textarea - the ONLY scrollable element, with invisible scrollbar */}
      <textarea
        ref={textareaRef}
        value={code}
        onChange={(e) => onChange?.(e.target.value)}
        onScroll={handleScroll}
        readOnly={readOnly}
        spellCheck={false}
        className="codetrace-invisible-scroll absolute top-0 z-40 resize-none overflow-auto whitespace-pre bg-transparent caret-blue-500 outline-none"
        style={{
          left: "48px",
          right: 0,
          height: "100%",
          paddingTop: PAD_TOP,
          paddingLeft: PAD_LEFT,
          paddingRight: PAD_RIGHT,
          paddingBottom: PAD_BOTTOM,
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
