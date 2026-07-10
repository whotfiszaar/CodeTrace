// Analyzes Python code to detect input() calls and extract their prompt strings.
// This enables the Jupyter-style dynamic input UI.

export interface InputRequirement {
  id: number;
  prompt: string;
  defaultValue: string;
  inLoop: boolean;
  suggestedValues?: string[];
}

/**
 * Scans Python code for input() calls and extracts prompt strings.
 * Also detects if the input() is inside a loop (while/for) so the UI can
 * allow the user to add multiple values dynamically.
 */
export function analyzeInputs(code: string): InputRequirement[] {
  const inputs: InputRequirement[] = [];
  const lines = code.split("\n");

  const inputRegex = /input\s*\(\s*((?:"[^"]*"|'[^']*')|)\s*\)/g;

  let id = 0;
  let loopDepth = 0;
  let loopIndent = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip comment lines and empty lines
    if (trimmed.startsWith("#") || trimmed === "") continue;

    const indent = line.length - line.trimStart().length;

    // Track loop depth - if we dedent below the loop start, we're out of the loop
    if (loopDepth > 0 && indent <= loopIndent) {
      loopDepth = 0;
      loopIndent = -1;
    }

    // Detect loop start
    if (trimmed.match(/^(while|for)\s+.+?:\s*$/)) {
      loopDepth = 1;
      loopIndent = indent;
    }

    // Find all input() calls on this line
    let match;
    const regex = new RegExp(inputRegex.source, "g");
    while ((match = regex.exec(line)) !== null) {
      const arg = match[1];

      let prompt: string;
      if (!arg || arg.trim() === "") {
        prompt = `Input ${id + 1}`;
      } else if (arg.startsWith('"') || arg.startsWith("'")) {
        prompt = arg.slice(1, -1);
      } else {
        prompt = `${arg.trim()}`;
      }

      inputs.push({
        id: id++,
        prompt,
        defaultValue: "",
        inLoop: loopDepth > 0,
      });
    }
  }

  return inputs;
}

/**
 * Extracts suggested input values from the example description.
 * Looks for patterns like "try: 3, 5, 7" or "enter: Alex, 14"
 */
export function extractSuggestedValues(description: string): string[] | null {
  // Look for patterns like "try: 3, 5, 7" or "inputs: Alex, 14"
  const match = description.match(/(?:try|inputs?|enter|values?):\s*(.+?)(?:\.|$)/i);
  if (match) {
    const values = match[1]
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.match(/^(e\.g\.?|example)$/i));
    if (values.length > 0) {
      return values;
    }
  }
  return null;
}
