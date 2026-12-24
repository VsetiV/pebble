/* Pebble: Python (Pyodide) in a Web Worker. Messages in: {id, code, stdin[], echo, quiet, files} | {id, load[]}; out: {ready} | {id, out, err} | {id, loaded} */
// a relative override (used by tests) may come in ?u=; absolute URLs are ignored
const ov = new URLSearchParams(self.location.search).get('u');
self.PYODIDE_URL = ov && !/:|^\/\//.test(ov) ? new URL(ov, self.location.href).href : 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
let py = null, lines = [], out = '', dec = null;
const CAP = 20000;
const HELPER = `
import sys, os, json, builtins, traceback
__pb_echo = __pb_quiet = False
def __pb_input(prompt=""):
    if not __pb_quiet:
        print(prompt, end="")
    line = sys.stdin.readline()
    if not line:
        raise EOFError("EOF when reading a line")
    line = line.rstrip("\\n")
    if __pb_echo:
        print("\\x02" + line + "\\x03")  # marks of what was typed in, for PB.outPanel
    return line
def __pb_msg(e):
    # real tracebacks add "Did you mean ..."; str(e) does not
    if isinstance(e, (NameError, AttributeError)) and not isinstance(e, UnboundLocalError):
        last = list(traceback.TracebackException.from_exception(e).format_exception_only())[-1].strip()
        return last.split(": ", 1)[-1]
    return str(e)
def __pb_run(src, echo, quiet=False, files=""):
    # quiet: input() prompts are not printed (task checks); files: start from a folder with only these files
    global __pb_echo, __pb_quiet
    __pb_echo, __pb_quiet = echo, quiet
    if files:
        for name in os.listdir("."):
            if os.path.isfile(name):
                os.remove(name)
        for name, body in json.loads(files).items():
            with open(name, "w", encoding="utf-8") as f:
                f.write(body)
    g = {"__name__": "__main__", "__builtins__": builtins}
    builtins.input = __pb_input
    try:
        code = compile(src, "<код>", "exec")
    except SyntaxError as e:
        return json.dumps({"type": type(e).__name__, "msg": e.msg, "line": e.lineno, "text": (e.text or "").rstrip()})
    try:
        exec(code, g)
    except SystemExit:
        pass
    except BaseException as e:
        line = None
        for fr in traceback.extract_tb(e.__traceback__):
            if fr.filename == "<код>":
                line = fr.lineno
        return json.dumps({"type": type(e).__name__, "msg": __pb_msg(e), "line": line})
    finally:
        sys.stdout.flush()
    return ""
`;
async function boot() {
  const { loadPyodide } = await import(self.PYODIDE_URL + 'pyodide.mjs');
  py = await loadPyodide({ indexURL: self.PYODIDE_URL });
  const write = buf => { if (out.length < CAP) out += dec.decode(buf, { stream: true }); return buf.length; };
  py.setStdout({ write }); py.setStderr({ write });
  py.setStdin({ stdin: () => (lines.length ? lines.shift() : null) });
  py.runPython(HELPER);
  self.postMessage({ ready: true });
}
const booting = boot().catch(e => self.postMessage({ fail: String(e && e.message || e) }));
self.onmessage = async ev => {
  await booting; if (!py) return;
  const { id, code, stdin, echo, quiet, files, load } = ev.data;
  if (load) {
    let fail = '';
    try { await py.loadPackage(load); } catch (e) { fail = String(e && e.message || e); }
    if (!fail && load.some(n => !py.loadedPackages[n])) fail = 'package not loaded';
    self.postMessage({ id, loaded: !fail, why: fail }); return;
  }
  lines = (stdin || []).slice(); out = ''; dec = new TextDecoder();
  let err = null;
  try {
    const r = py.globals.get('__pb_run')(code, !!echo, !!quiet, files ? JSON.stringify(files) : '');
    if (r) err = JSON.parse(r);
  } catch (e) { err = { type: 'InternalError', msg: String(e && e.message || e), line: null }; }
  if (out.length >= CAP) out = out.slice(0, CAP) + '\n…';
  self.postMessage({ id, out, err });
};
