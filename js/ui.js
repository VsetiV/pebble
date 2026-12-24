/* Pebble: screens and router, helpers, icons, code highlighting (the drawings are in art.js, the motion is in motion.js) */
(function (PB) {
  PB.base = PB.base || '';
  PB.views = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PB.esc = esc;
  PB.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  // inline `code` in Russian text; a short word («в», «и», «не», «это») never hangs at the end of a line, a dash never starts one
  const glue = t => t.replace(/(^|[\s(«])((?:(?:[а-яё]{1,2}|\d|это) )+)/gi, (m, a, b) => a + b.replace(/ /g, '\u00a0')).replace(/ — /g, '\u00a0— ');
  PB.txt = s => esc(s).split(/`([^`]+)`/).map((t, i) => i % 2 ? `<code>${t}</code>` : glue(t)).join('');

  const I = {
    knobs: '<path d="M3 8h9M18 8h3M3 16h3M12 16h9"/><circle cx="15" cy="8" r="2.6"/><circle cx="9" cy="16" r="2.6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A4 4 0 0 1 17.5 18z"/>',
    review: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/>',
    reset: '<path d="M4 4v6h6"/><path d="M5 15a8 8 0 1 0 1-8.5L4 10"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  };
  PB.icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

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
      else if (m[2]) out += `<span class="tok-str">${esc(m[2])}</span>`;
      else if (m[3]) out += `<span class="tok-num">${m[3]}</span>`;
      else if (KW.has(m[4])) out += `<span class="tok-kw">${m[4]}</span>`;
      else if (BI.has(m[4]) && line[re.lastIndex] === '(') out += `<span class="tok-fn">${m[4]}</span>`;
      else out += esc(m[4]);
    }
    return out + esc(line.slice(i));
  };
  PB.codeView = (code, errLine) => {
    const pre = document.createElement('pre'); pre.className = 'code'; pre.setAttribute('translate', 'no');
    pre.innerHTML = String(code).replace(/\n$/, '').split('\n').map((l, k) => `<span class="ln${errLine === k + 1 ? ' err' : ''}" style="--i:${l.match(/^ */)[0].length}ch">${PB.hlLine(l) || ' '}</span>`).join('');
    return pre;
  };

  // What the program printed: a sheet of paper that comes out from under the code; a free one is a card of its own. An error card stands below it
  PB.outPanel = free => {
    const el = PB.h('<div class="out' + (free ? ' free' : '') + '" aria-live="polite" data-own="1" hidden><div class="slot"><div class="paper"><div class="label">Вывод</div><pre class="mono" translate="no"></pre></div></div><div class="errbox" hidden></div></div>');
    const pre = el.querySelector('pre'), slot = el.querySelector('.slot'), paper = el.querySelector('.paper'), eb = el.querySelector('.errbox');
    let gone = -1e3; const wipe = () => { const c = eb.firstChild; if (c) { PB.motion.melt(c); c.remove(); gone = performance.now(); } eb.hidden = true; };
    const slide = () => { if (free) return PB.motion.enter(slot); const h = paper.offsetHeight; if (h) PB.motion.run(paper, [{ transform: `translateY(${-h}px)` }, { transform: 'none' }], 440); };
    el.show = r => {
      const was = !el.hidden && !slot.hidden; wipe(); el.classList.remove('wait'); el.hidden = false; pre.innerHTML = esc(r.out || '').replace(/\x02/g, '<i class="typed">').replace(/\x03/g, '</i>'); // typed in by input(), not printed
      slot.hidden = !!r.err && !r.out; if (r.err) { const c = PB.errCard(r.err); eb.hidden = false; eb.appendChild(c); PB.motion.enter(c, Math.max(0, 100 - performance.now() + gone)); }
      if (!was) slide();
    };
    el.loading = () => { const was = !el.hidden && !slot.hidden; wipe(); el.hidden = slot.hidden = false; el.classList.add('wait'); pre.textContent = PB.py.state === 'ready' ? '' : 'Загружаю Python. В первый раз это до полуминуты.'; if (!was) slide(); };
    return el;
  };
  // a button that was switched off or hidden loses the keyboard focus: give it back, unless the person has gone elsewhere
  PB.refocus = el => { const f = document.activeElement; if (!f || f === document.body || f.disabled) el.focus({ preventScroll: true }); };
  // run a slow action from a button: the button says what is happening and can't be pressed twice
  PB.busy = async (btn, fn) => {
    if (btn.disabled) return; const sp = btn.querySelector('span'), was = sp && sp.textContent, held = document.activeElement === btn;
    btn.disabled = true; btn.classList.add('wait'); if (sp && PB.py.state !== 'ready') sp.textContent = 'Загружаю…';
    try { await fn(); } finally { btn.disabled = false; btn.classList.remove('wait'); if (sp) sp.textContent = was; if (held) PB.refocus(btn); }
  };
  PB.errCard = err => {
    const e = PB.explain(err);
    return PB.h(`<div class="fb no"><b>${e.line ? `Строка\u00a0${e.line}. ` : ''}${esc(e.title)}</b><p>${PB.txt(e.text)}</p>${e.raw ? `<div class="raw" translate="no">${esc(e.raw)}</div>` : ''}</div>`);
  };

  // ---- Screens. The page itself never scrolls (bars stay put on the iPhone); every screen is a layer with a bar, a scroller and a dock
  const make = v => PB.h(`<div class="screen" data-v="${v}"><header class="bar"></header><main id="main" class="scroll" tabindex="-1"></main><footer class="dock" hidden></footer></div>`);
  const LEVEL = { home: 0, path: 1, menu: 1, sandbox: 1, unit: 2, about: 2, sync: 2, lesson: 9, review: 9 };
  let cur = null, dir = 1, silent = false; const places = {}; // scroll places by number in the history
  PB.route = () => { const [v, ...rest] = (location.hash.slice(1) || 'home').split('/'); return { v: PB.views[v] ? v : 'home', arg: rest.join('/') }; };
  // how one screen turns into another
  const kind = (a, b, old, neu) => {
    const [x, y] = [LEVEL[a.v], LEVEL[b.v]]; if (y === 9) return [x === 9 ? 'push' : 'rise']; if (x === 9) return ['drop'];
    const home = a.v === 'home' ? old : b.v === 'home' ? neu : null, unit = a.v === 'unit' ? a : b.v === 'unit' ? b : null;
    if (home && unit) { const k = home.querySelector(`.kb [href="#unit/${unit.arg}"]`), r = k && k.getBoundingClientRect(); if (r && r.width && r.top > 0 && r.bottom < innerHeight) return [y > x ? 'open' : 'close', r]; }
    return [y > x || y === x && dir > 0 ? 'push' : 'pop'];
  };
  PB.render = () => {
    const at = PB.route(), { v, arg } = at, view = PB.views[v], old = cur, key = v + '/' + arg, again = old && old.key === key, el = make(v), main = el.querySelector('main');
    const ui = { el, main, dock: el.querySelector('.dock'), first: !old, sc: main, seat: null,
      // back arrow and a small title that shows up when the big one has scrolled away
      bar: (html, title) => { el.querySelector('.bar').innerHTML = html + (title ? `<span class="bt">${esc(title)}</span>` : ''); },
      back: (label, title) => { ui.bar(`<button class="round" type="button" aria-label="Назад">${PB.icon('back')}</button>${label ? `<span class="label">${label}</span>` : ''}`, title); el.querySelector('.bar button').addEventListener('click', () => PB.back()); },
      fit: (sc = ui.sc) => { ui.sc = sc; sc.style.setProperty('--dock', ui.dock.hidden || ui.dock.matches('.seat.open') ? 'var(--safe)' : ui.dock.offsetHeight + 'px'); edge(); },
      // side by side the dock stands in the column of the work (host), otherwise at the bottom of the screen
      place: host => { const d = ui.dock, on = PB.motion.wide() && host; ui.seat = host; d.classList.toggle('seat', !!on); el.classList.toggle('seated', !!on); if (on ? host.lastElementChild !== d : d.parentNode !== el) (on || el).append(d); },
      watch: sc => { sc.addEventListener('scroll', edge, { passive: true }); if (window.ResizeObserver) { const ro = new ResizeObserver(edge); [sc, ...sc.children].forEach(x => ro.observe(x)); } } };
    // is there something of the page under the bar, under the dock
    const edge = () => {
      const sc = ui.sc, d = ui.dock; if (!sc.isConnected) return; el.classList.toggle('scrolled', sc.scrollTop > 2);
      el.classList.toggle('more', !d.hidden && (d.matches('.seat') ? d.parentNode.offsetTop + d.parentNode.offsetHeight > d.offsetTop + d.offsetHeight + 2 // offsets do not notice that it may be gliding just now
        : !!sc.lastElementChild && sc.lastElementChild.getBoundingClientRect().bottom > d.getBoundingClientRect().top + 2));
    };
    const top = old ? old.querySelector('main').scrollTop : 0;
    PB.onpulled = null; el.key = key; el.at = at; el.ui = ui; cur = el; app.prepend(el); view.render(main, arg, ui);
    if (cur !== el) return; // the view sent us elsewhere
    ui.fit(); main.scrollTop = again ? top : dir < 0 && places[pos] || 0;
    const h1 = main.querySelector('.h1'), seen = () => el.classList.toggle('past', !!h1 && h1.getBoundingClientRect().bottom < main.getBoundingClientRect().top + 6);
    main.addEventListener('scroll', seen, { passive: true }); seen(); if (ui.sc === main) ui.watch(main);
    if (old) { const [how, r] = again || silent ? [] : kind(old.at, at, old, el); PB.motion.screen(el, old, how, r); main.focus({ preventScroll: true }); }
    silent = false; document.title = (view.title ? view.title + ' · ' : '') + 'Pebble';
  };

  // ---- The way back. Every entry of the history knows its number, the list of addresses is kept for this tab
  const TRAIL = 'pebble.trail', here = () => location.hash || '#home'; let trail = [], pos = 0;
  const mark = i => { pos = i; trail.length = i; trail[i] = here(); try { history.replaceState({ i }, ''); sessionStorage.setItem(TRAIL, JSON.stringify(trail)); } catch (e) {} };
  const onhash = () => {
    if (cur) places[pos] = cur.querySelector('main').scrollTop;
    const i = history.state ? history.state.i : null; if (i == null) { mark(pos + 1); dir = 1; } else { dir = i < pos ? -1 : 1; pos = i; }
    PB.render();
  };
  // open an address; if we have come from there, go back instead of piling up the history
  PB.go = hash => {
    if (here() === hash) return PB.render();
    const j = pos ? trail.lastIndexOf(hash, pos - 1) : -1; if (j >= 0) history.go(j - pos); else location.hash = hash;
  };
  PB.back = () => { if (pos) history.back(); else PB.go('#home'); };
  // the next lesson takes the place of the finished one, so "back" leads out of the lessons
  PB.swap = hash => { history.replaceState(history.state, '', hash); trail[pos] = hash; mark(pos); PB.render(); };

  const app = PB.h('<div id="app"></div>');
  PB.boot = () => {
    document.body.innerHTML = PB.artDefs(); document.body.appendChild(app);
    try { history.scrollRestoration = 'manual'; trail = JSON.parse(sessionStorage.getItem(TRAIL)) || []; } catch (e) {}
    const i = history.state && history.state.i; if (i >= 0 && trail[i] === here()) pos = i; else mark(0);
    // after a swipe from the edge the phone has already shown the previous screen: no second animation
    addEventListener('popstate', e => { silent = !!e.hasUAVisualTransition; }); addEventListener('hashchange', onhash);
    // a double tap is one tap: its second half must not press what has come under the finger since. Only the typing keys repeat
    let hit = { t: -1e3 };
    document.addEventListener('click', e => {
      const on = e.detail && e.target.closest('a, button'); if (!on || on.matches('.key')) return;
      if (e.timeStamp - hit.t < 300 && Math.hypot(e.clientX - hit.x, e.clientY - hit.y) < 24) { e.preventDefault(); e.stopPropagation(); } else hit = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    }, true);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); const to = a.getAttribute('href'); if (/^#lesson/.test(to) && /^#lesson/.test(here()) && to !== here()) PB.swap(to); else PB.go(to);
    });
    // iPhone: when the keyboard closes the page can stay shifted
    document.addEventListener('focusout', () => setTimeout(() => { const f = document.activeElement; if (!f || !f.matches('textarea, input')) scrollTo(0, 0); }, 80));
    PB.motion.onwide(() => { const { ui } = cur; if (ui.seat) { ui.place(ui.seat); ui.fit(ui.sc); } }); // the phone was turned, the window was resized
    PB.render();
    // start loading Python soon after the first paint
    setTimeout(() => PB.py.ready(), 1200);
    // after another device's progress arrives, redraw screens that show progress (never mid-lesson)
    PB.sync.onpulled = () => { const v = PB.route().v; if (PB.onpulled) PB.onpulled(); if (v === 'home' || v === 'menu' || v === 'review' && !document.querySelector('.track')) PB.render(); };
    const reload = () => { if (PB.reload()) PB.sync.onpulled(); };
    window.addEventListener('storage', e => { if (e.key === null || e.key === 'pebble.v1' || e.key === 'pebble.reset') reload(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reload(); });
    PB.sync.start();
    // the app opens from the copy on the device (sw.js). A new version is shown while nobody is looking, or at once if nothing has been touched yet
    const sw = window.isSecureContext && navigator.serviceWorker; if (!sw) return;
    if (location.hostname === 'localhost' && !/\bsw\b/.test(location.search)) return sw.getRegistration().then(r => { if (r) r.unregister(); }); // preview while editing: always the fresh files
    let used = false, fresh = false; for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { used = true; }, { once: true, capture: true });
    const renew = () => { if (fresh && (document.hidden || !used) && PB.route().v === 'home') location.reload(); };
    // this page may be the new version already (the first worker of Pebble brought pages from the network): then there is nothing to renew.
    // Ask the new worker for its page: at this moment the old copy is still in the storage, so caches.has() would lie
    const mine = `data-v="${document.documentElement.dataset.v}"`;
    if (sw.controller) sw.addEventListener('controllerchange', async () => { fresh = !(await fetch('index.html').then(r => r.text()).catch(() => '')).includes(mine); renew(); });
    document.addEventListener('visibilitychange', renew); sw.register('sw.js').catch(() => {});
  };
})(window.PB = window.PB || {});
