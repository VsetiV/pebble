/* Pebble: shell, router, helpers, icons, pebble art, code highlighting */
(function (PB) {
  PB.base = PB.base || '';
  PB.views = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PB.esc = esc;
  PB.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  // inline `code` in Russian text
  PB.txt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

  const I = {
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>', code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
    review: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', home: '<path d="M4 11l8-7 8 7v9H4z"/>',
    reset: '<path d="M4 4v6h6"/><path d="M5 15a8 8 0 1 0 1-8.5L4 10"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  };
  PB.icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  // Authored pebble: smooth asymmetric stone with soft light and a ground shadow
  let gid = 0;
  const STONE = { coral: ['#F49A84', '#E8735A', '#C9553D'], peach: ['#F8DCC8', '#F2C4A8', '#D9A283'], sage: ['#B5C8BC', '#8FA89A', '#6E8A7B'], chalk: ['#FFFFFF', '#F1EEE9', '#D3CCC2'], ink: ['#5A5651', '#3A3733', '#22201E'], sand: ['#F0E6D8', '#E3D5C1', '#C4B298'] };
  PB.stone = (x, y, w, h, color, opts = {}) => {
    const [l, m, d] = STONE[color] || STONE.chalk, id = 'pg' + (++gid);
    const p = `M${x},${y + h * .56} C${x},${y + h * .16} ${x + w * .26},${y} ${x + w * .53},${y} C${x + w * .84},${y} ${x + w},${y + h * .22} ${x + w},${y + h * .54} C${x + w},${y + h * .86} ${x + w * .76},${y + h} ${x + w * .47},${y + h} C${x + w * .18},${y + h} ${x},${y + h * .88} ${x},${y + h * .56}Z`;
    const speck = opts.speck ? [[.3, .35], [.55, .3], [.68, .5], [.42, .58], [.25, .62], [.6, .7]].map(([a, b]) => `<circle cx="${x + w * a}" cy="${y + h * b}" r="${(w * .03).toFixed(2)}" fill="#5A5048" opacity=".55"/>`).join('') : '';
    return `<defs><radialGradient id="${id}" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="${l}"/><stop offset=".55" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs>`
      + `<ellipse cx="${x + w * .5}" cy="${y + h * .98}" rx="${w * .44}" ry="${h * .1}" fill="rgba(110,95,80,.22)"/>`
      + `<path d="${p}" fill="url(#${id})"/>` + speck
      + `<ellipse cx="${x + w * .36}" cy="${y + h * .24}" rx="${w * .16}" ry="${h * .08}" fill="#fff" opacity=".38"/>`;
  };
  // A stack of pebbles: one stone per finished unit (min 1)
  PB.stack = (n = 4, cls = 'pebbles') => {
    const cols = ['sage', 'peach', 'coral', 'chalk', 'sand', 'ink', 'sage', 'peach', 'coral'];
    const H = 120, W = 96; let y = H - 4, out = '';
    const k = Math.max(1, Math.min(n, 5));
    for (let i = 0; i < k; i++) { const w = 86 - i * 12, h = 30 - i * 2.5; y -= h - 3; out += PB.stone((W - w) / 2 + (i % 2 ? 2 : -2), y, w, h, cols[i], { speck: cols[i] === 'chalk' }); }
    return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${out}</svg>`;
  };
  PB.logo = () => `<svg viewBox="0 0 40 40" aria-hidden="true">${PB.stone(4, 22, 32, 14, 'sage')}${PB.stone(8, 11, 24, 12, 'coral')}${PB.stone(12, 3, 16, 9, 'chalk', { speck: true })}</svg>`;

  // Python highlighting (line by line)
  const KW = new Set('False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
  const BI = new Set('print input len range int str float list dict set tuple sum min max abs round type sorted open enumerate zip bool'.split(' '));
  PB.hlLine = line => {
    let out = '', i = 0;
    const re = /(#.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z_0-9]*)/g;
    let m;
    while ((m = re.exec(line))) {
      out += esc(line.slice(i, m.index)); i = re.lastIndex;
      if (m[1]) out += `<span class="tok-com">${esc(m[1])}</span>`;
      else if (m[2]) { const pre = /[fF]$/.test(line.slice(0, m.index)) ? '' : ''; out += pre + `<span class="tok-str">${esc(m[2])}</span>`; }
      else if (m[3]) out += `<span class="tok-num">${m[3]}</span>`;
      else if (KW.has(m[4])) out += `<span class="tok-kw">${m[4]}</span>`;
      else if (BI.has(m[4]) && line[re.lastIndex] === '(') out += `<span class="tok-fn">${m[4]}</span>`;
      else out += esc(m[4]);
    }
    return out + esc(line.slice(i));
  };
  PB.codeView = (code, errLine) => {
    const pre = document.createElement('pre'); pre.className = 'code well'; pre.setAttribute('translate', 'no');
    pre.innerHTML = String(code).replace(/\n$/, '').split('\n').map((l, k) => `<span class="ln${errLine === k + 1 ? ' err' : ''}" style="--i:${l.match(/^ */)[0].length}ch">${PB.hlLine(l) || ' '}</span>`).join('');
    return pre;
  };

  // Output panel with Russian error card
  PB.outPanel = () => {
    const el = PB.h('<div class="out" aria-live="polite"><div class="label">Вывод</div><pre class="well mono"></pre><div class="errbox"></div></div>');
    el.show = (r, code) => {
      delete el.querySelector('pre').dataset.ph; el.querySelector('pre').textContent = r.out || '';
      const eb = el.querySelector('.errbox'); eb.innerHTML = '';
      if (r.err) { eb.appendChild(PB.errCard(r.err)); if (code && r.err.line) { const cv = PB.codeView(code, r.err.line); cv.classList.add('errview'); eb.appendChild(cv); } }
    };
    el.loading = () => { delete el.querySelector('pre').dataset.ph; el.querySelector('pre').textContent = PB.py.state === 'ready' ? 'Выполняю…' : 'Загружаю Python… (первый раз до полуминуты)'; el.querySelector('.errbox').innerHTML = ''; };
    return el;
  };
  // run a slow action from a button: the button says what is happening and can't be pressed twice
  PB.busy = async (btn, fn) => {
    if (btn.disabled) return; const sp = btn.querySelector('span'), was = sp && sp.textContent;
    btn.disabled = true; if (sp) sp.textContent = PB.py.state === 'ready' ? 'Запускаю…' : 'Загружаю…';
    try { await fn(); } finally { btn.disabled = false; if (sp) sp.textContent = was; }
  };
  PB.errCard = err => {
    const e = PB.explain(err);
    return PB.h(`<div class="fb no"><b>${esc(e.title)}${e.line ? ` · строка ${e.line}` : ''}</b>${esc(e.text)}${e.raw ? `<div class="raw">${esc(e.raw)}</div>` : ''}</div>`);
  };

  // Shell + router
  function shell() {
    document.body.innerHTML = `<header class="top"><a class="brand" href="#home" aria-label="Pebble, на главную">${PB.logo()}<span>Pebble</span></a><span class="sp"></span><span class="pystate" hidden></span><a class="round" href="#menu" aria-label="Меню">${PB.icon('menu')}</a></header><main id="main"></main>`;
    const ps = document.querySelector('.pystate');
    // the pill only matters where code runs; elsewhere Python loads silently
    PB.pyPill = () => { const s = PB.py.state, codeRoute = ['lesson', 'sandbox', 'review'].includes(PB.route().v);
      ps.hidden = !codeRoute || s === 'ready' || s === 'idle'; ps.textContent = s === 'failed' ? 'Python не загрузился' : 'Загружаю Python · один раз'; ps.title = 'Нужен только при первом запуске, дальше работает без интернета'; };
    PB.py.onstate = PB.pyPill;
  }
  PB.route = () => { const [v, ...rest] = (location.hash.slice(1) || 'home').split('/'); return { v: PB.views[v] ? v : 'home', arg: rest.join('/') }; };
  PB.render = () => {
    const { v, arg } = PB.route(), main = document.getElementById('main');
    main.className = 'view-in' + (PB.views[v].wide ? ' wide' : ''); main.innerHTML = ''; PB.onpulled = null;
    void main.offsetWidth; // restart entrance animation
    PB.views[v].render(main, arg); window.scrollTo(0, 0);
    PB.pyPill && PB.pyPill();
    document.title = (PB.views[v].title ? PB.views[v].title + ' · ' : '') + 'Pebble';
  };
  PB.go = hash => { if (location.hash === hash) PB.render(); else location.hash = hash; };
  PB.boot = () => {
    shell(); window.addEventListener('hashchange', PB.render); PB.render();
    // start loading Python soon after the first paint
    setTimeout(() => PB.py.ready(), 1200);
    // after another device's progress arrives, redraw screens that show progress (never mid-lesson)
    PB.sync.onpulled = () => { const v = PB.route().v; if (PB.onpulled) PB.onpulled(); if (v === 'home' || v === 'menu' || v === 'review' && !document.querySelector('.track')) PB.render(); };
    const reload = () => { if (PB.reload()) PB.sync.onpulled(); };
    window.addEventListener('storage', e => { if (e.key === null || e.key === 'pebble.v1' || e.key === 'pebble.reset') reload(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reload(); });
    PB.sync.start();
    if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
  };
})(window.PB = window.PB || {});
