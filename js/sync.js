/* Pebble: progress sync between devices through a private GitHub gist.
   The user pastes a GitHub token (scope "gist") once per device; it stays in this browser only.
   Every device keeps working offline; on start, on return to the app and after saves we pull, merge and push. */
(function (PB) {
  const CFG = 'pebble.sync', FILE = 'pebble-progress.json', API = 'https://api.github.com';
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(CFG) || '{}'); } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem(CFG, JSON.stringify(cfg)); } catch (e) {} };
  const Y = PB.sync = { state: cfg.token ? 'idle' : 'off', last: cfg.last || 0, error: '' };
  const emit = () => { if (Y.onchange) Y.onchange(); };
  const set = (s, err = '') => { Y.state = s; Y.error = err; emit(); };

  async function gh(path, opt = {}) {
    const r = await fetch(API + path, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + cfg.token, ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (r.status === 401) throw Object.assign(new Error('token'), { code: 'token' });
    if (r.status === 403 || r.status === 404 && path === '/gists') throw Object.assign(new Error('scope'), { code: 'scope' });
    if (!r.ok) throw Object.assign(new Error('http ' + r.status), { code: 'net' });
    return r.json();
  }

  // ---- merge two saved states: nothing done on either device is lost
  const later = (a, b) => ((b && b.t) || 0) > ((a && a.t) || 0) ? b : a;
  // base = when the sandbox was last the same on both sides; if both changed it after that, the older program is kept in sbAlt
  PB.mergeState = (a, b, base = Infinity) => {
    const sb = (a.sbT || 0) >= (b.sbT || 0) ? a : b, old = sb === a ? b : a;
    const both = (a.sbT || 0) > base && (b.sbT || 0) > base && (old.sandbox || '').trim() && old.sandbox !== sb.sandbox;
    const box = { sandbox: sb.sandbox, sandboxIn: sb.sandboxIn, sbT: sb.sbT || 0, sbAlt: both ? { sandbox: old.sandbox, sandboxIn: old.sandboxIn } : sb.sbAlt || null };
    if ((a.epoch || 0) !== (b.epoch || 0)) return { ...((a.epoch || 0) > (b.epoch || 0) ? a : b), ...box }; // "start over" wins over older progress
    const m = { ...a, ...b, done: { ...a.done }, best: { ...(a.best || {}), ...(b.best || {}) }, review: { ...a.review }, days: { ...a.days } };
    for (const [k, v] of Object.entries(b.done || {})) m.done[k] = m.done[k] ? Math.min(m.done[k], v) : v;
    for (const [k, v] of Object.entries(b.review || {})) {
      const x = m.review[k]; m.review[k] = !x ? v : (v.t || x.t) ? later(x, v) : (v.box > x.box || v.box === x.box && v.due > x.due ? v : x);
    }
    for (const [k, v] of Object.entries(b.days || {})) m.days[k] = Math.max(m.days[k] || 0, v);
    Object.assign(m, box);
    m.epoch = a.epoch || 0;
    return m;
  };

  async function findGist() {
    if (cfg.gist) return cfg.gist;
    for (let page = 1; page <= 5; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const g = list.find(x => x.files && x.files[FILE]);
      if (g) { cfg.gist = g.id; saveCfg(); return g.id; }
      if (list.length < 100) break;
    }
    const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Pebble — прогресс (синхронизация)', public: false, files: { [FILE]: { content: JSON.stringify(PB.S) } } }) });
    cfg.gist = g.id; saveCfg(); return g.id;
  }

  let running = null, again = false;
  // pull → merge → push; force = overwrite the remote with this device (used by "start over")
  Y.now = (force = false) => {
    if (!cfg.token) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async () => {
      set('busy');
      try {
        const id = await findGist();
        let remote = null;
        if (!force) {
          const g = await gh('/gists/' + id), f = g.files && g.files[FILE];
          if (f) remote = JSON.parse(f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content || 'null');
        }
        const before = JSON.stringify(PB.S);
        const merged = remote ? PB.mergeState(PB.S, remote, cfg.sbT || 0) : PB.S;
        const changedHere = JSON.stringify(merged) !== before;
        if (changedHere) { PB.S = merged; PB.saveLocal(); }
        if (force || !remote || JSON.stringify(merged) !== JSON.stringify(remote)) await gh('/gists/' + id, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(merged) } } }) });
        cfg.sbT = merged.sbT || 0; cfg.last = Y.last = Date.now(); saveCfg(); set('idle');
        if (changedHere && Y.onpulled) Y.onpulled();
      } catch (e) {
        if (e.code === 'token' || e.code === 'scope') { set('error', e.code); }
        else set('offline');
      } finally {
        running = null;
        if (again) { again = false; Y.now(); }
      }
    })();
    return running;
  };

  Y.connect = async token => {
    cfg = { token: token.trim() }; saveCfg(); await Y.now();
    if (Y.state === 'error') { const err = Y.error; cfg = {}; saveCfg(); Y.state = 'off'; Y.error = err; emit(); return false; }
    return true;
  };
  Y.disconnect = () => { cfg = {}; saveCfg(); set('off'); };
  Y.on = () => !!cfg.token;

  // push shortly after each save, so a burst of answers becomes one request
  let tm;
  Y.soon = () => { if (!cfg.token) return; clearTimeout(tm); tm = setTimeout(() => Y.now(), 2500); };
  Y.start = () => {
    if (!cfg.token) return;
    Y.now();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Y.now(); else if (tm) { clearTimeout(tm); Y.now(); } });
    window.addEventListener('online', () => Y.now());
  };
})(window.PB = window.PB || {});
