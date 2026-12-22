/* Pebble: main-thread side of the Python runner. PB.py.run(code, stdin, {echo, quiet, files, timeout}) → {out, err, timeout} */
(function (PB) {
  const TIMEOUT = 5000;
  let w = null, seq = 0, libs = new Set(), loading = null, pending = null, readyP = null, queue = Promise.resolve();
  const py = PB.py = { state: 'idle', onstate: null };
  const setState = s => { py.state = s; py.onstate && py.onstate(s); document.documentElement.dataset.py = s; };
  function spawn() {
    setState('loading'); libs = new Set();
    const u = window.PB_PYODIDE_URL; w = new Worker(PB.base + 'js/py-worker.js' + (u ? '?u=' + encodeURIComponent(u) : ''), { type: 'module' });
    readyP = new Promise((res, rej) => {
      w.onmessage = ev => {
        const d = ev.data;
        if (d.ready) { setState('ready'); res(); return; }
        if (d.fail) { setState('failed'); rej(new Error(d.fail)); return; }
        if (loading && d.id === loading.id) { const l = loading; loading = null; l.res(d.loaded); return; }
        if (pending && d.id === pending.id) { const p = pending; pending = null; clearTimeout(p.t); p.res({ out: d.out, err: d.err, timeout: false }); }
      };
      w.onerror = e => { setState('failed'); rej(new Error(e.message || 'worker error')); };
    });
    readyP.catch(() => {});
  }
  py.ready = () => { if (!w || py.state === 'failed') { if (w) w.terminate(); spawn(); } return readyP; };
  py.restart = () => { if (w) w.terminate(); w = null; return py.ready(); };
  // big libraries are downloaded on first use, outside the 5-second limit
  const LIBS = ['pandas', 'numpy'];
  py.needs = code => LIBS.filter(n => new RegExp('^\\s*(?:import|from)\\s+' + n + '\\b', 'm').test(code) && !libs.has(n));
  const loadLibs = names => new Promise(res => { const id = ++seq; loading = { id, res }; w.postMessage({ id, load: names }); }).then(ok => { if (!ok) throw new Error('lib'); names.forEach(n => libs.add(n)); });
  function runOne(code, stdin, opts) {
    return py.ready().then(() => { const need = py.needs(code); return need.length ? loadLibs(need) : null; }).then(() => new Promise(res => {
      const id = ++seq;
      const t = setTimeout(() => {
        if (!pending || pending.id !== id) return;
        pending = null; w.terminate(); w = null; py.ready();
        res({ out: '', err: { type: 'Timeout', msg: '', line: null }, timeout: true });
      }, (opts && opts.timeout) || TIMEOUT);
      pending = { id, res, t };
      w.postMessage({ id, code, stdin: stdin || [], echo: !!(opts && opts.echo), quiet: !!(opts && opts.quiet), files: opts && opts.files });
    }), e => ({ out: '', err: { type: e.message === 'lib' ? 'LibError' : 'LoadError', msg: String(e.message || e), line: null }, timeout: false }));
  }
  py.run = (code, stdin, opts) => { const p = queue.then(() => runOne(code, stdin, opts)); queue = p.catch(() => {}); return p; };
})(window.PB = window.PB || {});
