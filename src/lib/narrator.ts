import type { TraceStep, SerializedValue } from "./python-tracer";

export type StepType = "idle" | "line" | "call" | "return" | "exception";

export interface Narration {
  type: StepType;
  title: string;
  message: string;
  detail?: string;
}

// Pretty-print a serialized value for narration text
function pretty(v: SerializedValue | undefined | null): string {
  if (!v) return "nothing";
  if (v.type === "NoneType") return "None";
  if (v.type === "str") return `"${v.value}"`;
  if (v.type === "bool") return v.value ? "True" : "False";
  if (v.type === "int" || v.type === "float") return String(v.value);
  return v.repr || String(v.value);
}

function prettyArgs(locals: Record<string, SerializedValue>): string {
  const entries = Object.entries(locals).filter(
    ([k]) => !k.startsWith("_") && k !== "self",
  );
  if (entries.length === 0) return "no arguments";
  return entries.map(([k, v]) => `${k} = ${pretty(v)}`).join(", ");
}

// Analyze a single line of Python code and explain what it does
function narrateLine(line: string): Narration {
  const trimmed = line.trim();

  if (trimmed === "") {
    return {
      type: "line",
      title: "Empty line",
      message: "Python skips blank lines. They exist to keep code readable.",
    };
  }

  if (trimmed.startsWith("#")) {
    const text = trimmed.slice(1).trim();
    return {
      type: "line",
      title: "Comment",
      message: text
        ? `Python ignores this line. It is a note for humans: "${text}"`
        : "Python ignores comments. They are notes for people reading the code.",
    };
  }

  // Function definition
  const defMatch = trimmed.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*:/);
  if (defMatch) {
    const [, name, params] = defMatch;
    const paramList = params.split(",").map((p) => p.trim()).filter(Boolean);
    return {
      type: "line",
      title: `Define function: ${name}()`,
      message:
        paramList.length > 0
          ? `Python records a function named ${name}. It accepts ${paramList.length} parameter${paramList.length > 1 ? "s" : ""}: ${paramList.join(", ")}. The body runs later when the function is called.`
          : `Python records a function named ${name}. It takes no parameters. The body runs later when the function is called.`,
      detail: "A function is a named block of code you can run on demand.",
    };
  }

  // Class definition
  const classMatch = trimmed.match(/^class\s+(\w+)/);
  if (classMatch) {
    return {
      type: "line",
      title: `Define class: ${classMatch[1]}`,
      message: `Python creates a new class named ${classMatch[1]}. Classes are templates for creating objects.`,
    };
  }

  // If statement
  const ifMatch = trimmed.match(/^if\s+(.+?):\s*$/);
  if (ifMatch) {
    return {
      type: "line",
      title: "If condition",
      message: `Python evaluates: ${ifMatch[1]}. If True, the indented block below runs. If False, it is skipped.`,
    };
  }

  // Elif
  const elifMatch = trimmed.match(/^elif\s+(.+?):\s*$/);
  if (elifMatch) {
    return {
      type: "line",
      title: "Elif condition",
      message: `The previous condition was False. Python now checks: ${elifMatch[1]}.`,
    };
  }

  // Else
  if (trimmed.match(/^else\s*:/)) {
    return {
      type: "line",
      title: "Else branch",
      message: "All previous conditions were False. Python runs this block as the fallback.",
    };
  }

  // For loop
  const forMatch = trimmed.match(/^for\s+(\w+)\s+in\s+(.+?):\s*$/);
  if (forMatch) {
    const [, varName, source] = forMatch;
    return {
      type: "line",
      title: "For loop",
      message: `Python iterates over ${source}. Each item is assigned to ${varName}. The block below runs once per item.`,
    };
  }

  // While loop
  const whileMatch = trimmed.match(/^while\s+(.+?):\s*$/);
  if (whileMatch) {
    return {
      type: "line",
      title: "While loop",
      message: `Python checks: ${whileMatch[1]}. If True, the block runs and the check repeats. If False, the loop ends.`,
      detail: "Make sure the condition eventually becomes False, or the loop runs forever.",
    };
  }

  // Return
  const returnMatch = trimmed.match(/^return\s+(.+)/);
  if (returnMatch) {
    return {
      type: "return",
      title: "Return value",
      message: `The function stops here and sends this value back: ${returnMatch[1]}`,
      detail: "Execution jumps back to wherever the function was called.",
    };
  }
  if (trimmed === "return") {
    return {
      type: "return",
      title: "Return",
      message: "The function stops here and returns None (no value).",
    };
  }

  // Print
  const printMatch = trimmed.match(/^print\s*\((.*)\)\s*$/);
  if (printMatch) {
    return {
      type: "line",
      title: "Print to output",
      message: `Python evaluates ${printMatch[1]} and writes the result to stdout.`,
    };
  }

  // Try / except
  if (trimmed.match(/^try\s*:/)) {
    return {
      type: "line",
      title: "Try block",
      message: "Python attempts to run the block below. If an error occurs, it jumps to the except handler.",
    };
  }
  const exceptMatch = trimmed.match(/^except\s+(\w+)\s*:/);
  if (exceptMatch) {
    return {
      type: "line",
      title: `Except ${exceptMatch[1]}`,
      message: `If a ${exceptMatch[1]} occurred in the try block, Python runs this handler instead of crashing.`,
    };
  }
  if (trimmed.match(/^except\s*:/)) {
    return {
      type: "line",
      title: "Except handler",
      message: "If any error occurred in the try block, Python runs this handler instead of crashing.",
    };
  }

  // Dict/list store:  cache[key] = value
  const dictStoreMatch = trimmed.match(/^(\w+)\[(.+?)\]\s*=\s*(.+)/);
  if (dictStoreMatch) {
    const [, name, key, value] = dictStoreMatch;
    return {
      type: "line",
      title: `Store in ${name}`,
      message: `Python puts ${value} into ${name} at key ${key}.`,
      detail: name.toLowerCase().includes("cache")
        ? "The cache now remembers this result so it does not need to be recomputed."
        : undefined,
    };
  }

  // "in" check inside if
  if (trimmed.match(/^if\s+\S+\s+in\s+\w+/)) {
    const inMatch = trimmed.match(/^if\s+(\S+)\s+in\s+(\w+)/);
    if (inMatch) {
      return {
        type: "line",
        title: `Check membership in ${inMatch[2]}`,
        message: `Python checks whether ${inMatch[1]} exists as a key in ${inMatch[2]}.`,
        detail: inMatch[2].toLowerCase().includes("cache")
          ? "If the value is cached, Python returns it immediately without recomputing."
          : undefined,
      };
    }
  }

  // Variable assignment:  name = value
  const assignMatch = trimmed.match(/^(\w+)\s*=\s*(.+)/);
  if (assignMatch) {
    const [, name, value] = assignMatch;
    if (value.match(/^\w+\s*\(/)) {
      const callName = value.match(/^(\w+)\s*\(/)?.[1];
      return {
        type: "line",
        title: `Assign ${name}`,
        message: `Python calls ${callName}() and stores the result in ${name}.`,
      };
    }
    return {
      type: "line",
      title: `Assign ${name}`,
      message: `Python evaluates ${value} and stores the result in ${name}.`,
      detail: 'The = sign means "store in", not "equals".',
    };
  }

  // Augmented assignment:  x += 1
  const augMatch = trimmed.match(/^(\w+)\s*(\+=|-=|\*=|\/=)\s*(.+)/);
  if (augMatch) {
    const [, name, op, value] = augMatch;
    const opWord = op === "+=" ? "adds" : op === "-=" ? "subtracts" : op === "*=" ? "multiplies by" : "divides by";
    return {
      type: "line",
      title: `Update ${name}`,
      message: `Python ${opWord} ${value} to ${name} and stores the result back in ${name}.`,
    };
  }

  // Method call on its own line
  if (trimmed.match(/^\w+(\.\w+)?\s*\(/)) {
    const callName = trimmed.match(/^(\w+)/)?.[1];
    return {
      type: "line",
      title: `Call ${callName}()`,
      message: `Python executes: ${trimmed}`,
    };
  }

  return {
    type: "line",
    title: "Execute line",
    message: `Python runs: ${trimmed}`,
  };
}

// Combine line analysis with step-type context
export function narrateStep(
  step: TraceStep | null,
  code: string,
): Narration {
  if (!step) {
    return {
      type: "idle",
      title: "Ready to run",
      message: "Select an example or write your own code, then press Run. Each step will be explained here.",
    };
  }

  const lines = code.split("\n");
  const line = step.lineNo > 0 && step.lineNo <= lines.length ? lines[step.lineNo - 1] : "";

  if (step.type === "exception") {
    return {
      type: "exception",
      title: "Error occurred",
      message: `Python hit an error on line ${step.lineNo}. Check the output panel for details and a suggested fix.`,
    };
  }

  if (step.type === "call") {
    const args = prettyArgs(step.locals);
    if (step.funcName === "<module>") {
      return {
        type: "call",
        title: "Program starts",
        message: "Python begins executing your code from the top of the file.",
      };
    }
    return {
      type: "call",
      title: `Call ${step.funcName}()`,
      message: `Python calls ${step.funcName} with arguments: ${args}. Execution jumps into the function body.`,
      detail: step.callStackDepth > 1
        ? `Call depth is now ${step.callStackDepth}. Python remembers the path back.`
        : "When the function returns, execution continues from where it was called.",
    };
  }

  if (step.type === "return") {
    const retVal = pretty(step.returnValue);
    if (step.funcName === "<module>") {
      return {
        type: "return",
        title: "Program finished",
        message: "Your code has finished executing. Check the output panel for anything Python printed.",
      };
    }
    return {
      type: "return",
      title: `Return from ${step.funcName}()`,
      message: `The function completes and returns: ${retVal}. Execution goes back to the caller.`,
    };
  }

  // Line step
  return narrateLine(line);
}

// Error explanation - clean, helpful, no em dashes
export interface ErrorExplanation {
  title: string;
  message: string;
  fix: string;
}

export function explainError(error: string): ErrorExplanation {
  if (!error) {
    return {
      title: "Something went wrong",
      message: "An error occurred but we do not have details.",
      fix: "Check the traceback below for the error type and line number.",
    };
  }

  if (error.includes("NameError") || error.includes("is not defined")) {
    const match = error.match(/name '([^']+)'/) || error.match(/'([^']+)' is not defined/);
    const name = match?.[1] || "that name";
    return {
      title: `NameError: "${name}" is not defined`,
      message: `Python encountered the word "${name}" but no variable with that name exists.`,
      fix: `Check the spelling of "${name}". Make sure you assigned it (with =) before using it. Remember that names are case sensitive: "Name" and "name" are different.`,
    };
  }

  if (error.includes("TypeError") || error.includes("unsupported operand") || error.includes("can only concatenate")) {
    return {
      title: "TypeError: incompatible types",
      message: "Python cannot perform this operation with the given value types. For example, you cannot add a string to a number.",
      fix: "Check the types of the values involved. Use str(), int(), or float() to convert between types when needed.",
    };
  }

  if (error.includes("IndexError") || error.includes("list index out of range")) {
    return {
      title: "IndexError: list index out of range",
      message: "You tried to access a list position that does not exist. For example, accessing index 5 in a list of 3 items.",
      fix: "List indices start at 0. A list with N items has indices 0 through N-1. Check len(your_list) before accessing.",
    };
  }

  if (error.includes("KeyError")) {
    const match = error.match(/KeyError:?\s*['"]?([^'"\n]+)['"]?/);
    const key = match?.[1] || "that key";
    return {
      title: `KeyError: "${key}"`,
      message: `You tried to look up key "${key}" in a dictionary, but it does not exist.`,
      fix: `Check if the key exists first: "if ${key} in my_dict:". Verify spelling and case.`,
    };
  }

  if (error.includes("SyntaxError") || error.includes("IndentationError") || error.includes("unexpected EOF") || error.includes("invalid syntax")) {
    return {
      title: "SyntaxError: invalid syntax",
      message: "Python cannot parse this line. There may be a missing colon, parenthesis, or quote.",
      fix: "Check for: missing colons (:) after if/for/while/def, unbalanced parentheses or quotes, and inconsistent indentation. Use spaces, not tabs.",
    };
  }

  if (error.includes("ZeroDivisionError") || error.includes("division by zero")) {
    return {
      title: "ZeroDivisionError",
      message: "You attempted to divide a number by zero, which is undefined.",
      fix: "Check the divisor before dividing. Use an if statement to handle the zero case.",
    };
  }

  if (error.includes("RecursionError") || error.includes("maximum recursion depth")) {
    return {
      title: "RecursionError: maximum depth exceeded",
      message: "A function called itself too many times without stopping.",
      fix: "Ensure the function has a base case that stops the recursion. Each recursive call should move closer to that base case.",
    };
  }

  if (error.includes("ValueError")) {
    return {
      title: "ValueError",
      message: "The value is the right type but invalid for this operation. For example, int(\"hello\") fails because \"hello\" is not a number.",
      fix: "Check what value you are passing. Use print() to inspect it before the failing line.",
    };
  }

  if (error.includes("EOFError") || error.includes("No more input values")) {
    return {
      title: "Not enough input values",
      message: "The program called input() more times than you provided values for. This usually happens when input() is inside a loop.",
      fix: "Add more input values in the input field. For inputs in loops, separate multiple values with commas (e.g. 3, 5, 7).",
    };
  }

  if (error.includes("AttributeError") || error.includes("has no attribute")) {
    const match = error.match(/has no attribute '([^']+)'/);
    const attr = match?.[1] || "that attribute";
    return {
      title: `AttributeError: "${attr}" not found`,
      message: `You tried to access ".${attr}" on an object that does not have it.`,
      fix: `Check the type of the variable with print(type(x)). Verify that this type supports ".${attr}".`,
    };
  }

  return {
    title: "Error",
    message: error.split("\n")[0] || error,
    fix: "Read the error message above. The line number indicates where the problem occurred. Check that line in your code.",
  };
}
