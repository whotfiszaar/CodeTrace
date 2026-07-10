// Types for the traced execution
export interface SerializedValue {
  type: string; // "int", "float", "str", "bool", "NoneType", "list", "dict", "tuple", etc.
  value: any; // primitive, or array/object for collections
  repr?: string; // human-readable short repr
}

export interface TraceStep {
  step: number;
  type: "call" | "line" | "return" | "exception";
  lineNo: number; // 1-indexed
  funcName: string;
  locals: Record<string, SerializedValue>;
  globals?: Record<string, SerializedValue>; // module-level data vars (non-functions)
  callStackDepth: number;
  callId: number;
  parentCallId: number | null;
  returnValue?: SerializedValue;
  timestamp: number; // ms since start
  stdout?: string; // new stdout emitted at this step
}

export interface FunctionStat {
  name: string;
  callCount: number;
  totalTimeMs: number; // wall time from first call to last return (inclusive)
  selfTimeMs: number; // exclusive of children
  calls: { callId: number; enterStep: number; exitStep: number; durationMs: number }[];
}

export interface TraceResult {
  steps: TraceStep[];
  totalTimeMs: number;
  stdout: string;
  error?: string;
  errorTraceback?: string;
  errorStep?: number; // step at which the exception occurred
  finalGlobals: Record<string, SerializedValue>;
  functionStats: Record<string, FunctionStat>;
  maxCallDepth: number;
}

// The Python tracer script that runs inside Pyodide.
// It uses sys.settrace() to capture every line, call, return, and exception.
const TRACER_PYTHON = `
import sys
import io
import time
import json
import traceback
from contextlib import redirect_stdout

_MAX_ITEMS = 30
_MAX_STR = 200
_MAX_DEPTH = 4

def _serialize(v, depth=0):
    try:
        if v is None:
            return {"type": "NoneType", "value": None, "repr": "None"}
        if isinstance(v, bool):
            return {"type": "bool", "value": bool(v), "repr": repr(v)}
        if isinstance(v, int):
            return {"type": "int", "value": int(v), "repr": repr(v)}
        if isinstance(v, float):
            return {"type": "float", "value": float(v), "repr": repr(v)}
        if isinstance(v, str):
            s = v
            return {"type": "str", "value": s[:_MAX_STR], "repr": repr(s)[:_MAX_STR + 4]}
        if isinstance(v, (list, tuple)):
            items = []
            for x in list(v)[:_MAX_ITEMS]:
                if depth < _MAX_DEPTH:
                    items.append(_serialize(x, depth + 1))
                else:
                    items.append({"type": type(x).__name__, "value": str(x)[:_MAX_STR], "repr": "..."})
            t = "list" if isinstance(v, list) else "tuple"
            return {"type": t, "value": items, "repr": repr(v)[:_MAX_STR]}
        if isinstance(v, dict):
            out = {}
            cnt = 0
            for k, val in v.items():
                if cnt >= _MAX_ITEMS:
                    break
                if depth < _MAX_DEPTH:
                    out[str(k)] = _serialize(val, depth + 1)
                else:
                    out[str(k)] = {"type": type(val).__name__, "value": str(val)[:_MAX_STR], "repr": "..."}
                cnt += 1
            return {"type": "dict", "value": out, "repr": repr(v)[:_MAX_STR]}
        if isinstance(v, set):
            items = []
            for x in list(v)[:_MAX_ITEMS]:
                if depth < _MAX_DEPTH:
                    items.append(_serialize(x, depth + 1))
                else:
                    items.append({"type": type(x).__name__, "value": str(x)[:_MAX_STR], "repr": "..."})
            return {"type": "set", "value": items, "repr": repr(v)[:_MAX_STR]}
        # Objects / classes / functions / anything else
        return {"type": type(v).__name__, "value": str(v)[:_MAX_STR], "repr": str(v)[:_MAX_STR]}
    except Exception as e:
        return {"type": "error", "value": "<serialize error: " + str(e) + ">", "repr": "<err>"}


def trace_code(source_code, input_values=None):
    steps = []
    call_stack = []  # list of (call_id, enter_step_index, enter_time)
    call_counter = [0]
    stdout_buffer = io.StringIO()
    start_time = time.perf_counter()
    last_stdout_len = [0]
    error_info = {"error": None, "traceback": None, "error_step": None}

    # Prepare input() mock: returns predefined values, one per call
    if input_values is None:
        input_values = []
    input_queue = list(input_values)
    input_index = [0]

    _MAX_STEPS = 5000
    _step_count = [0]

    def mock_input(prompt=""):
        # Show the prompt in stdout so the user sees what was asked
        if prompt:
            stdout_buffer.write(str(prompt))
        # Return the next predefined input value
        if input_index[0] < len(input_queue):
            val = input_queue[input_index[0]]
            input_index[0] += 1
            # Echo the "typed" value so it appears in output like a real terminal
            # Use chr(10) for newline to avoid escaping issues
            stdout_buffer.write(str(val) + chr(10))
            return str(val)
        # No more input values - raise a clear error instead of returning empty string
        # (empty string causes confusing errors like "invalid literal for int() with base 10: ''")
        stdout_buffer.write(chr(10))
        raise EOFError("No more input values. The program called input() more times than expected. Add more input values and try again.")

    def emit(event, frame, arg):
        # Only trace user code (filename == '<user_code>')
        fname = frame.f_code.co_filename
        if fname != "<user_code>":
            return None

        # capture any new stdout
        cur = stdout_buffer.getvalue()
        new_stdout = cur[last_stdout_len[0]:] if len(cur) > last_stdout_len[0] else ""
        last_stdout_len[0] = len(cur)

        locals_snap = {}
        try:
            for k, val in frame.f_locals.items():
                if k.startswith("__"):
                    continue
                locals_snap[k] = _serialize(val)
        except Exception:
            pass

        # Also capture non-builtin globals (module-level vars like fibonacci_cache).
        # At module scope, f_locals IS f_globals, so we avoid double-capture.
        globals_snap = {}
        try:
            if frame.f_locals is not frame.f_globals:
                for k, val in frame.f_globals.items():
                    if k.startswith("__"):
                        continue
                    if k in ("__builtins__",):
                        continue
                    # Skip functions / classes / modules - only keep data
                    if callable(val) and not isinstance(val, (dict, list, tuple, set, str, int, float, bool, type(None))):
                        continue
                    if hasattr(val, "__module__") and type(val).__name__ == "module":
                        continue
                    globals_snap[k] = _serialize(val)
        except Exception:
            pass

        call_id = call_stack[-1][0] if call_stack else 0
        parent_id = call_stack[-2][0] if len(call_stack) > 1 else None

        step_obj = {
            "step": len(steps),
            "type": event,
            "lineNo": frame.f_lineno,
            "funcName": frame.f_code.co_name,
            "locals": locals_snap,
            "globals": globals_snap,
            "callStackDepth": len(call_stack),
            "callId": call_id,
            "parentCallId": parent_id,
            "timestamp": (time.perf_counter() - start_time) * 1000.0,
            "stdout": new_stdout if new_stdout else None,
        }

        if event == "call":
            call_counter[0] += 1
            new_call_id = call_counter[0]
            parent_id = call_stack[-1][0] if call_stack else None
            step_obj["callId"] = new_call_id
            step_obj["parentCallId"] = parent_id
            call_stack.append((new_call_id, len(steps), time.perf_counter()))
        elif event == "return":
            step_obj["returnValue"] = _serialize(arg)
            if call_stack:
                cid, enter_idx, enter_t = call_stack.pop()
                step_obj["callId"] = cid
                step_obj["parentCallId"] = call_stack[-1][0] if call_stack else None
        elif event == "exception":
            exc_type, exc_value, exc_tb = arg
            error_info["error"] = str(exc_value)
            error_info["traceback"] = "".join(traceback.format_exception(exc_type, exc_value, exc_tb))
            error_info["error_step"] = len(steps)

        steps.append(step_obj)
        return tracer

    def tracer(frame, event, arg):
        _step_count[0] += 1
        if _step_count[0] > _MAX_STEPS:
            # Raise to break out of infinite loops
            raise RuntimeError("Execution limit reached (5000 steps). Your code may have an infinite loop.")
        try:
            return emit(event, frame, arg)
        except Exception:
            return None

    user_globals = {"__name__": "__main__", "__builtins__": __builtins__, "input": mock_input}

    try:
        compiled = compile(source_code, "<user_code>", "exec")
    except SyntaxError as e:
        return {
            "steps": [],
            "totalTimeMs": 0.0,
            "stdout": "",
            "error": "SyntaxError: " + str(e),
            "errorTraceback": traceback.format_exc(),
            "finalGlobals": {},
            "functionStats": {},
            "maxCallDepth": 0,
        }

    try:
        with redirect_stdout(stdout_buffer):
            old_trace = sys.gettrace()
            sys.settrace(tracer)
            try:
                exec(compiled, user_globals)
            finally:
                sys.settrace(old_trace)
    except Exception as e:
        if not error_info["error"]:
            error_info["error"] = str(e)
            error_info["traceback"] = traceback.format_exc()

    total_time = (time.perf_counter() - start_time) * 1000.0
    final_stdout = stdout_buffer.getvalue()

    # Build function stats
    func_stats = {}
    # First pass: collect enter/exit pairs
    open_calls = {}  # callId -> (enter_step_index, enter_time_ms)
    for i, s in enumerate(steps):
        if s["type"] == "call":
            open_calls[s["callId"]] = (i, s["timestamp"])
        elif s["type"] == "return":
            cid = s["callId"]
            if cid in open_calls:
                enter_idx, enter_t = open_calls.pop(cid)
                name = s["funcName"]
                if name not in func_stats:
                    func_stats[name] = {
                        "name": name,
                        "callCount": 0,
                        "totalTimeMs": 0.0,
                        "selfTimeMs": 0.0,
                        "calls": [],
                    }
                fs = func_stats[name]
                dur = s["timestamp"] - enter_t
                fs["callCount"] += 1
                fs["totalTimeMs"] += dur
                fs["calls"].append({
                    "callId": cid,
                    "enterStep": enter_idx,
                    "exitStep": i,
                    "durationMs": dur,
                })

    # Compute self time = total - time spent in direct children
    # For each function, sum durations of all child calls whose parentCallId matches its calls
    # Simpler approach: compute total time per call, then subtract child call durations
    # Build a map callId -> list of direct child callIds using step parentCallId info
    call_id_to_children = {}
    for s in steps:
        if s["type"] == "call":
            cid = s["callId"]
            pid = s["parentCallId"]
            if pid is not None:
                call_id_to_children.setdefault(pid, []).append(cid)

    # For each function stat, subtract child durations from each call's self time
    # Need a map: callId -> duration
    call_duration = {}
    for fname, fs in func_stats.items():
        for c in fs["calls"]:
            call_duration[c["callId"]] = c["durationMs"]

    for fname, fs in func_stats.items():
        for c in fs["calls"]:
            child_total = 0.0
            for child_cid in call_id_to_children.get(c["callId"], []):
                if child_cid in call_duration:
                    child_total += call_duration[child_cid]
            fs["selfTimeMs"] += max(0.0, c["durationMs"] - child_total)

    # Final globals (everything is in user_globals because we used exec(compiled, user_globals))
    final_globals = {}
    for k, val in user_globals.items():
        if k.startswith("__"):
            continue
        if k in ("user_globals", "user_locals"):
            continue
        final_globals[k] = _serialize(val)

    max_depth = max((s["callStackDepth"] for s in steps), default=0)

    return {
        "steps": steps,
        "totalTimeMs": total_time,
        "stdout": final_stdout,
        "error": error_info["error"],
        "errorTraceback": error_info["traceback"],
        "errorStep": error_info["error_step"],
        "finalGlobals": final_globals,
        "functionStats": func_stats,
        "maxCallDepth": max_depth,
    }

trace_code
`;

// Pyodide loader - loads Pyodide from CDN on first use, caches the instance.
declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<any>;
    __pyodideInstance?: Promise<any>;
  }
}

const PYODIDE_VERSION = "0.27.2";
const PYODIDE_INDEX = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export function loadPyodide(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Pyodide can only be loaded in the browser"));
  }
  if (window.__pyodideInstance) {
    return window.__pyodideInstance;
  }
  window.__pyodideInstance = new Promise((resolve, reject) => {
    const existing = document.getElementById("pyodide-loader");
    if (!existing) {
      const script = document.createElement("script");
      script.id = "pyodide-loader";
      script.src = `${PYODIDE_INDEX}pyodide.js`;
      script.onload = async () => {
        try {
          if (!window.loadPyodide) {
            reject(new Error("loadPyodide not available after script load"));
            return;
          }
          // Bind to window to avoid "Illegal invocation" errors
          const loadFn = window.loadPyodide.bind(window);
          const py = await loadFn({ indexURL: PYODIDE_INDEX });
          resolve(py);
        } catch (err) {
          reject(err);
        }
      };
      script.onerror = () => reject(new Error("Failed to load Pyodide script from CDN"));
      document.head.appendChild(script);
    } else {
      // Script already there - wait for it to be ready
      const wait = () => {
        if (window.loadPyodide) {
          const loadFn = window.loadPyodide.bind(window);
          loadFn({ indexURL: PYODIDE_INDEX })
            .then(resolve)
            .catch(reject);
        } else {
          setTimeout(wait, 100);
        }
      };
      wait();
    }
  });
  return window.__pyodideInstance;
}

let tracerReady = false;

export async function ensureTracerLoaded(): Promise<any> {
  const py = await loadPyodide();
  if (!tracerReady) {
    // Execute the tracer Python source - defines trace_code() in globals
    py.runPython(TRACER_PYTHON);
    tracerReady = true;
  }
  return py;
}

export async function tracePythonCode(sourceCode: string, inputValues?: string[]): Promise<TraceResult> {
  const py = await ensureTracerLoaded();
  // Pass data as strings to avoid JS-to-Python conversion issues
  py.globals.set("__user_source__", sourceCode);
  // Pass input values as a JSON string, parse in Python
  const inputJson = JSON.stringify(inputValues || []);
  py.globals.set("__input_json__", inputJson);
  const raw = py.runPython("import json; trace_code(__user_source__, json.loads(__input_json__))");
  // raw is a Python dict - convert to JS
  const result = raw.toJs({ dict_converter: Object.fromEntries });
  // functionStats is a nested dict - ensure proper conversion
  if (result.functionStats && typeof result.functionStats === "object") {
    for (const k of Object.keys(result.functionStats)) {
      const fs = result.functionStats[k];
      if (fs.calls && typeof fs.calls.toJs === "function") {
        fs.calls = fs.calls.toJs({ dict_converter: Object.fromEntries });
      }
    }
  }
  return result as TraceResult;
}
