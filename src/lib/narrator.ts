import type { TraceStep, SerializedValue } from "./python-tracer";

export type Mood =
  | "idle"
  | "thinking"
  | "happy"
  | "magic"
  | "checking"
  | "error"
  | "calling"
  | "returning"
  | "printing";

export interface Narration {
  mood: Mood;
  emoji: string;
  title: string;
  message: string;
  tip?: string;
}

// ─── Value pretty-printer for narration ──────────────────────────────
function pretty(v: SerializedValue | undefined | null): string {
  if (!v) return "nothing";
  if (v.type === "NoneType") return "nothing (None)";
  if (v.type === "str") return `"${v.value}"`;
  if (v.type === "bool") return v.value ? "True" : "False";
  if (v.type === "int" || v.type === "float") return String(v.value);
  return v.repr || String(v.value);
}

function prettyArgs(locals: Record<string, SerializedValue>): string {
  const entries = Object.entries(locals).filter(
    ([k]) => !k.startsWith("_") && k !== "self",
  );
  if (entries.length === 0) return "(no inputs)";
  return entries
    .map(([k, v]) => `${k} = ${pretty(v)}`)
    .join(", ");
}

// ─── Line-level narration ────────────────────────────────────────────
// Analyzes a single line of Python code and explains it in kid-friendly English.
function narrateLine(line: string, _lineNumber: number): Narration {
  const trimmed = line.trim();

  // Empty line
  if (trimmed === "") {
    return {
      mood: "idle",
      emoji: "⬜",
      title: "Empty line",
      message: "Just a blank line. Python skips right over it!",
    };
  }

  // Comment
  if (trimmed.startsWith("#")) {
    const text = trimmed.slice(1).trim();
    return {
      mood: "idle",
      emoji: "📝",
      title: "A note for humans",
      message: text
        ? `This is a comment. Python ignores it — it's just a note to help you remember what the code does: "${text}"`
        : "This is a comment. Python ignores it — it's just a note for you and other humans reading the code.",
      tip: "Comments start with #. Use them to explain your thinking!",
    };
  }

  // Function definition
  const defMatch = trimmed.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*:/);
  if (defMatch) {
    const [, name, params] = defMatch;
    const paramList = params
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    return {
      mood: "thinking",
      emoji: "🎓",
      title: `Teaching Python a new trick: ${name}()`,
      message:
        paramList.length > 0
          ? `We're defining a function called ${name}. It needs ${paramList.length} input${paramList.length > 1 ? "s" : ""}: ${paramList.join(", ")}. Python remembers this recipe for later.`
          : `We're defining a function called ${name}. It doesn't need any inputs. Python remembers this recipe for later.`,
      tip: "Functions are like recipes — you write them once, then use them whenever you want!",
    };
  }

  // Class definition
  const classMatch = trimmed.match(/^class\s+(\w+)/);
  if (classMatch) {
    return {
      mood: "thinking",
      emoji: "🏫",
      title: `Building a new kind of thing: ${classMatch[1]}`,
      message: `We're creating a class called ${classMatch[1]}. Think of it like a cookie cutter — you can make many cookies (objects) from the same cutter.`,
    };
  }

  // If statement
  const ifMatch = trimmed.match(/^if\s+(.+?):\s*$/);
  if (ifMatch) {
    return {
      mood: "checking",
      emoji: "🤔",
      title: "Asking a yes-or-no question",
      message: `Python checks: is this true? → ${ifMatch[1]}`,
      tip: "If the answer is yes, Python runs the indented lines below. If no, Python skips them.",
    };
  }

  // Elif
  const elifMatch = trimmed.match(/^elif\s+(.+?):\s*$/);
  if (elifMatch) {
    return {
      mood: "checking",
      emoji: "🤔",
      title: "Trying another question",
      message: `The first "if" was no, so Python tries this one: ${elifMatch[1]}`,
    };
  }

  // Else
  if (trimmed.match(/^else\s*:/)) {
    return {
      mood: "checking",
      emoji: "🔀",
      title: "Otherwise...",
      message: 'None of the "if" or "elif" checks were yes, so Python does this part instead.',
      tip: '"else" is like saying "if all else fails, do this."',
    };
  }

  // For loop
  const forMatch = trimmed.match(/^for\s+(\w+)\s+in\s+(.+?):\s*$/);
  if (forMatch) {
    const [, varName, source] = forMatch;
    return {
      mood: "thinking",
      emoji: "🔁",
      title: "Repeating for each item",
      message: `Python will go through each item in ${source}, one at a time. Each item gets the name ${varName}.`,
      tip: "The indented lines below run once for every item!",
    };
  }

  // While loop
  const whileMatch = trimmed.match(/^while\s+(.+?):\s*$/);
  if (whileMatch) {
    return {
      mood: "thinking",
      emoji: "🔁",
      title: "Keep repeating while...",
      message: `Python keeps doing this as long as ${whileMatch[1]} is true. Be careful — if it never becomes false, it loops forever!`,
    };
  }

  // Return
  const returnMatch = trimmed.match(/^return\s+(.+)/);
  if (returnMatch) {
    return {
      mood: "returning",
      emoji: "🎁",
      title: "Giving back an answer",
      message: `The function sends this back as its answer: ${returnMatch[1]}`,
      tip: "When Python sees 'return', the function stops and gives this value back to whoever called it.",
    };
  }
  if (trimmed === "return") {
    return {
      mood: "returning",
      emoji: "🎁",
      title: "Going back (with nothing)",
      message: "The function is done. It doesn't give back a value — it just returns.",
    };
  }

  // Print
  const printMatch = trimmed.match(/^print\s*\((.*)\)\s*$/);
  if (printMatch) {
    return {
      mood: "printing",
      emoji: "🖨️",
      title: "Printing to the screen",
      message: `Python writes this on the screen: ${printMatch[1]}`,
      tip: "print() is how your code talks to the outside world!",
    };
  }

  // Cache/dict store:  cache[key] = value
  const dictStoreMatch = trimmed.match(/^(\w+)\[(.+?)\]\s*=\s*(.+)/);
  if (dictStoreMatch) {
    const [, dictName, key, value] = dictStoreMatch;
    return {
      mood: "magic",
      emoji: "📥",
      title: `Saving in ${dictName}`,
      message: `Python is storing ${value} inside ${dictName}, under the key ${key}.`,
      tip: dictName.toLowerCase().includes("cache")
        ? "This is how the cache remembers answers — so next time, it doesn't have to recompute!"
        : undefined,
    };
  }

  // Cache/dict lookup in if:  if key in cache
  if (trimmed.match(/^if\s+\S+\s+in\s+\w+/)) {
    const inMatch = trimmed.match(/^if\s+(\S+)\s+in\s+(\w+)/);
    if (inMatch) {
      return {
        mood: "checking",
        emoji: "🔍",
        title: `Looking inside ${inMatch[2]}`,
        message: `Python checks: is ${inMatch[1]} already inside ${inMatch[2]}?`,
        tip: inMatch[2].toLowerCase().includes("cache")
          ? "This is the magic of memoization — if we've seen this before, we skip the hard work!"
          : undefined,
      };
    }
  }

  // Variable assignment:  name = value
  const assignMatch = trimmed.match(/^(\w+)\s*=\s*(.+)/);
  if (assignMatch) {
    const [, name, value] = assignMatch;
    // Check if it's a function call
    if (value.match(/^\w+\s*\(/)) {
      const callName = value.match(/^(\w+)\s*\(/)?.[1];
      return {
        mood: "calling",
        emoji: "📦",
        title: `Saving the result in ${name}`,
        message: `Python calls ${callName}() and puts whatever it gives back into a box labeled ${name}.`,
      };
    }
    return {
      mood: "thinking",
      emoji: "📦",
      title: `Putting something in a box labeled ${name}`,
      message: `Python figures out ${value} and stores the result in a box called ${name}.`,
      tip: "The = sign doesn't mean 'equals' — it means 'put this into that box.'",
    };
  }

  // Augmented assignment:  x += 1
  const augMatch = trimmed.match(/^(\w+)\s*(\+=|-=|\*=|\/=)\s*(.+)/);
  if (augMatch) {
    const [, name, op, value] = augMatch;
    const opWord = op === "+=" ? "adds" : op === "-=" ? "subtracts" : op === "*=" ? "multiplies by" : "divides by";
    return {
      mood: "thinking",
      emoji: "📦",
      title: `Updating ${name}`,
      message: `Python ${opWord} ${value} to ${name} and puts the result back in the ${name} box.`,
    };
  }

  // "in" check inside other expressions
  if (trimmed.match(/\bin\s+\w+/) && !trimmed.startsWith("for")) {
    return {
      mood: "checking",
      emoji: "🔍",
      title: "Looking something up",
      message: "Python is checking if something is inside a collection (like a list or dictionary).",
    };
  }

  // Method call or function call on its own line
  if (trimmed.match(/^\w+(\.\w+)?\s*\(/)) {
    const callName = trimmed.match(/^(\w+)/)?.[1];
    return {
      mood: "calling",
      emoji: "▶️",
      title: `Calling ${callName}()`,
      message: `Python is running ${trimmed}`,
    };
  }

  // Default
  return {
    mood: "thinking",
    emoji: "▶️",
    title: "Running this line",
    message: `Python is doing: ${trimmed}`,
  };
}

// ─── Step-level narration ────────────────────────────────────────────
// Combines line analysis with step-type context (call/return/exception).
export function narrateStep(
  step: TraceStep | null,
  code: string,
  _previousStep: TraceStep | null,
): Narration {
  if (!step) {
    return {
      mood: "idle",
      emoji: "👋",
      title: "Ready to start!",
      message: "Pick a code example (or write your own!) and press the big green Run button. I'll explain everything Python does, step by step!",
      tip: "You can also use the ◀ and ▶ buttons to go one step at a time.",
    };
  }

  // Get the current line of code
  const lines = code.split("\n");
  const line = step.lineNo > 0 && step.lineNo <= lines.length ? lines[step.lineNo - 1] : "";

  // Exception step
  if (step.type === "exception") {
    return {
      mood: "error",
      emoji: "🚨",
      title: "Uh oh! Python got confused!",
      message: `Something went wrong on line ${step.lineNo}. Don't worry — making mistakes is how we learn! Check the red box below to see what happened and how to fix it.`,
    };
  }

  // Call step
  if (step.type === "call") {
    const args = prettyArgs(step.locals);
    if (step.funcName === "<module>") {
      return {
        mood: "calling",
        emoji: "🚀",
        title: "Starting the program!",
        message: "Python begins running your code from the top. Here we go!",
      };
    }
    return {
      mood: "calling",
      emoji: "📞",
      title: `Calling ${step.funcName}()`,
      message: `Python is calling the function ${step.funcName}. It takes these inputs: ${args}. Now we jump inside the function!`,
      tip:
        step.callStackDepth > 1
          ? `We're now ${step.callStackDepth} function calls deep. Python remembers how to get back!`
          : "When the function finishes, Python comes back here with the answer.",
    };
  }

  // Return step
  if (step.type === "return") {
    const retVal = pretty(step.returnValue);
    if (step.funcName === "<module>") {
      return {
        mood: "happy",
        emoji: "🎉",
        title: "All done!",
        message: "Your program finished running! Check the output below to see what it printed.",
      };
    }
    return {
      mood: "returning",
      emoji: "🎁",
      title: `${step.funcName}() is done!`,
      message: `The function finished and is giving back: ${retVal}. Now Python goes back to wherever this function was called from.`,
      tip: "The returned value can be used by the code that called the function.",
    };
  }

  // Line step — analyze the line
  return narrateLine(line, step.lineNo);
}

// ─── Error explainer ─────────────────────────────────────────────────
// Translates Python error messages into kid-friendly explanations.
export interface ErrorExplanation {
  title: string;
  message: string;
  fix: string;
  emoji: string;
}

export function explainError(error: string): ErrorExplanation {
  if (!error) {
    return {
      emoji: "🤔",
      title: "Something happened",
      message: "We're not sure what went wrong.",
      fix: "Read the error message carefully and check the line number.",
    };
  }

  if (error.includes("NameError") || error.includes("is not defined")) {
    const match = error.match(/name '([^']+)'/) || error.match(/'([^']+)' is not defined/);
    const name = match?.[1] || "that name";
    return {
      emoji: "🏷️",
      title: `Python doesn't know "${name}"`,
      message: `Python found the word "${name}" but doesn't know what it means. It's like someone using a word you've never heard before.`,
      fix: `Check: Did you spell "${name}" correctly? Did you create it first (with = ) before using it? Capital letters matter — "Name" and "name" are different!`,
    };
  }

  if (error.includes("TypeError") || error.includes("unsupported operand") || error.includes("can only concatenate")) {
    return {
      emoji: "🔧",
      title: "These things don't mix",
      message: "Python can't do this operation with these kinds of values. It's like trying to add a number to a word — they don't go together.",
      fix: "Check what types of things you're using (numbers, text, lists). Make sure the operation makes sense for those types. Use str() or int() to convert if needed.",
    };
  }

  if (error.includes("IndexError") || error.includes("list index out of range")) {
    return {
      emoji: "📋",
      title: "That position doesn't exist",
      message: "You're trying to get an item from a list, but the position number is too big (or too small). It's like asking for the 10th cookie when there are only 5.",
      fix: "Remember: lists start at position 0, not 1. So a list with 5 items has positions 0, 1, 2, 3, 4. Check the length with len() first!",
    };
  }

  if (error.includes("KeyError")) {
    const match = error.match(/KeyError:?\s*['\"]?([^'\"\n]+)['\"]?/);
    const key = match?.[1] || "that key";
    return {
      emoji: "🗝️",
      title: `Key "${key}" not found`,
      message: `You're looking for "${key}" in a dictionary, but it's not in there. It's like looking for a key that isn't on your keychain.`,
      fix: `Check if the key exists first: "if ${key} in my_dict:" Also check your spelling — keys are case-sensitive!`,
    };
  }

  if (error.includes("SyntaxError") || error.includes("IndentationError") || error.includes("unexpected EOF") || error.includes("invalid syntax")) {
    return {
      emoji: "📖",
      title: "Python can't read this",
      message: "Python can't understand this line. It's like a sentence with missing words or wrong punctuation.",
      fix: "Check for: missing colons (:) at the end of if/for/while/def lines, missing parentheses or quotes, or wrong indentation (use the same number of spaces).",
    };
  }

  if (error.includes("ZeroDivisionError") || error.includes("division by zero")) {
    return {
      emoji: "➗",
      title: "Can't divide by zero!",
      message: "You tried to divide a number by zero. In math, this is impossible — it breaks the rules!",
      fix: "Before dividing, check if the bottom number is zero. If it could be, use an if statement to handle that case.",
    };
  }

  if (error.includes("RecursionError") || error.includes("maximum recursion depth")) {
    return {
      emoji: "♾️",
      title: "Too many function calls!",
      message: "Your function called itself too many times. It's like two mirrors facing each other — it never stops!",
      fix: "Check two things: 1) Does your function have a 'base case' that stops it? 2) Is each call getting closer to the base case?",
    };
  }

  if (error.includes("ValueError")) {
    return {
      emoji: "🔢",
      title: "Wrong kind of value",
      message: "The value you gave is the right type, but it's not allowed. Like putting a negative number where only positives make sense.",
      fix: "Check what values the function expects. Use print() to see what value you're actually passing.",
    };
  }

  if (error.includes("AttributeError") || error.includes("has no attribute")) {
    const match = error.match(/has no attribute '([^']+)'/);
    const attr = match?.[1] || "that thing";
    return {
      emoji: "❓",
      title: `Can't find "${attr}"`,
      message: `Python tried to use "${attr}" on something, but that thing doesn't have it. It's like asking a fish to climb a tree.`,
      fix: `Check: is the variable the right type? Does it actually have "${attr}"? Use print(type(x)) to check what kind of thing it is.`,
    };
  }

  // Generic fallback
  return {
    emoji: "🤔",
    title: "Something went wrong",
    message: error.split("\n")[0] || error,
    fix: "Read the error message above. The line number tells you where the problem is. Look at that line in your code carefully!",
  };
}
