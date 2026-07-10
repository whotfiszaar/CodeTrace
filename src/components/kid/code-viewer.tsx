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
      {/* Line number gutter */}
      <div
        ref={lineNumbersRef}
        className="absolute left-0 top-0 z-30 select-none overflow-hidden border-r border-zinc-100 bg-white py-3 text-right"
        style={{ width: "42px", height: "100%" }}
      >
        <div>
          {lines.map((_, i) => {
            const lineNo = i + 1;
            const isCurrent = lineNo === currentLine;
            return (
              <div
                key={i}
                style={{ height: `${LINE_HEIGHT}px`, paddingRight: "12px" }}
                className={
                  "text-[12px] transition-colors " +
                  (isCurrent ? "font-semibold text-zinc-900" : "text-zinc-300")
                }
              >
                {lineNo}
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
              />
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
