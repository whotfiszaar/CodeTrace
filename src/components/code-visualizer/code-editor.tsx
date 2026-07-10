"use client";

import { useEffect, useMemo, useRef } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodeEditorProps {
  code: string;
  onChange?: (code: string) => void;
  currentLine?: number | null; // 1-indexed
  readOnly?: boolean;
  previousLine?: number | null;
  highlightLines?: number[]; // lines that have been "touched" so far
}

const LINE_HEIGHT = 21; // px, must match the font-size + line-height in style
const PAD_TOP = 12;
const PAD_LEFT = 16;

export function CodeEditor({
  code,
  onChange,
  currentLine,
  readOnly = false,
  previousLine,
  highlightLines = [],
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLDivElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const highlightOverlayRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => code.split("\n"), [code]);

  // Sync scroll between textarea, syntax highlight pre, and line numbers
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

  // Auto-scroll to keep current line in view
  useEffect(() => {
    if (currentLine == null) return;
    const ta = textareaRef.current;
    if (!ta) return;
    const targetY = (currentLine - 1) * LINE_HEIGHT;
    const viewportTop = ta.scrollTop;
    const viewportBottom = viewportTop + ta.clientHeight;
    if (targetY < viewportTop + 40 || targetY > viewportBottom - 80) {
      ta.scrollTop = Math.max(0, targetY - ta.clientHeight / 2);
      handleScroll();
    }
  }, [currentLine]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d1117] font-mono text-[13px] leading-[21px]">
      {/* line-number gutter */}
      <div
        ref={lineNumbersRef}
        className="absolute left-0 top-0 z-30 select-none overflow-hidden border-r border-white/5 bg-[#0d1117] py-3 text-right text-[#6b7280]"
        style={{ width: "48px", height: "100%" }}
      >
        <div style={{ paddingTop: 0 }}>
          {lines.map((_, i) => {
            const lineNo = i + 1;
            const isCurrent = lineNo === currentLine;
            const isPrev = lineNo === previousLine;
            return (
              <div
                key={i}
                style={{ height: `${LINE_HEIGHT}px`, paddingRight: "12px" }}
                className={
                  isCurrent
                    ? "font-bold text-emerald-400"
                    : isPrev
                      ? "text-emerald-400/40"
                      : ""
                }
              >
                {lineNo}
              </div>
            );
          })}
        </div>
      </div>

      {/* highlight overlay (behind textarea & pre) */}
      <div
        ref={highlightOverlayRef}
        className="absolute top-0 z-10 overflow-hidden"
        style={{ left: "48px", right: 0, height: "100%" }}
      >
        <div style={{ paddingTop: PAD_TOP, paddingLeft: PAD_LEFT, paddingBottom: 200 }}>
          {lines.map((_, i) => {
            const lineNo = i + 1;
            const isCurrent = lineNo === currentLine;
            const isPrev = lineNo === previousLine && !isCurrent;
            const isTouched = highlightLines.includes(lineNo) && !isCurrent;
            return (
              <div
                key={i}
                style={{ height: `${LINE_HEIGHT}px` }}
                className={
                  isCurrent
                    ? "rounded-sm bg-emerald-500/20 ring-1 ring-inset ring-emerald-400/50"
                    : isPrev
                      ? "bg-emerald-500/5"
                      : isTouched
                        ? "bg-white/[0.025]"
                        : ""
                }
              />
            );
          })}
        </div>
      </div>

      {/* syntax-highlighted pre (read-only) */}
      <div
        ref={preRef}
        className="absolute top-0 z-20 overflow-auto"
        style={{ left: "48px", right: 0, height: "100%" }}
        aria-hidden
      >
        <div style={{ paddingTop: PAD_TOP, paddingLeft: PAD_LEFT, paddingBottom: 200, paddingRight: 16 }}>
          <SyntaxHighlighter
            language="python"
            style={oneDark}
            customStyle={{
              margin: 0,
              padding: 0,
              background: "transparent",
              fontSize: "13px",
              lineHeight: "21px",
              fontFamily:
                'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
            }}
            codeTagProps={{
              style: {
                fontFamily:
                  'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
              },
            }}
            showLineNumbers={false}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      </div>

      {/* textarea overlay (transparent text, visible caret) */}
      <textarea
        ref={textareaRef}
        value={code}
        onChange={(e) => onChange?.(e.target.value)}
        onScroll={handleScroll}
        readOnly={readOnly}
        spellCheck={false}
        className="absolute top-0 z-40 resize-none overflow-auto whitespace-pre bg-transparent caret-emerald-300 outline-none"
        style={{
          left: "48px",
          right: 0,
          height: "100%",
          paddingTop: PAD_TOP,
          paddingLeft: PAD_LEFT,
          paddingRight: 16,
          paddingBottom: 200,
          fontSize: "13px",
          lineHeight: "21px",
          fontFamily:
            'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
          color: "transparent",
          textShadow: "none",
        }}
        wrap="off"
      />
    </div>
  );
}
