/* Pebble: motion. Everything that moves goes through here.
   Transform and opacity change (clip-path only where a sheet comes out from under an edge), so the phone draws the frames by itself even while Python is loading.
   Curves stay between 0 and 1: iPhones on iOS 26 run springs and overshoot on the busy main thread, so a bounce is written out in keyframes.
   Any move can be interrupted: the next one starts from where the last one has got to. */
(function (PB) {
  const GLIDE = 'cubic-bezier(.32,.72,0,1)', OUT = 'cubic-bezier(.23,1,.32,1)', SWING = 'cubic-bezier(.65,0,.35,1)';
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), big = matchMedia('(min-width: 900px)');
  const wide = matchMedia('(min-width: 900px), (orientation: landscape) and (max-height: 500px) and (min-width: 560px)'); // two columns, the same condition is in css/app.css
  const M = PB.motion = { calm: () => calm.matches, big: () => big.matches, wide: () => wide.matches, onwide: f => wide.addEventListener('change', f) };
  const look = el => { const s = getComputedStyle(el); return { transform: s.transform, opacity: s.opacity }; };
  const moves = new WeakMap();
  // one animation per element; with "reduce motion" only the fade is left of it
  const run = M.run = (el, frames, ms, o = {}) => {
    if (calm.matches) { frames = frames.map(f => ({ opacity: f.opacity == null ? 1 : f.opacity })); if (frames.every(f => f.opacity === 1)) return; ms = Math.min(ms, 180); o = { easing: 'linear' }; }
    const a = el.animate(frames, { duration: ms, easing: GLIDE, fill: 'backwards', ...o });
    moves.set(el, a); return a;
  };
  M.enter = (el, delay = 0, y = 12) => run(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], 380, { easing: OUT, delay });
  const off = el => { el.inert = true; el.classList.add('ghost'); el.removeAttribute('id'); el.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); };

  // ---- Screens. The layer below steps back, the layer above slides; a lesson rises like a sheet, a unit opens out of its key
  let ghost = null, timer = 0;
  const RIGHT = 'translateX(calc(100% + 50px))', DOWN = 'translateY(calc(100% + 50px))'; // out of sight together with the shadow
  const MOVES = { push: [RIGHT, 'translateX(-28%)'], pop: ['translateX(-28%)', RIGHT, 1], rise: [DOWN, 'scale(.94)'], drop: ['scale(.94)', DOWN, 1], open: ['', 'scale(1.06)'], close: ['scale(1.06)', '', 1] };
  M.screen = (neu, old, kind, key) => {
    const was = ghost && ghost.key === neu.key ? look(ghost) : null, from = look(old);
    clearTimeout(timer); if (ghost) ghost.remove(); ghost = old; off(old); old.classList.remove('over');
    const done = ms => { timer = setTimeout(() => { old.remove(); if (ghost === old) ghost = null; neu.classList.remove('over'); }, ms); };
    if (!kind || document.hidden) return done(0);
    if (calm.matches || big.matches) {
      const shift = calm.matches ? 'none' : { push: 'translateX(28px)', open: 'translateX(28px)', pop: 'translateX(-28px)', close: 'translateX(-28px)', rise: 'translateY(28px)', drop: 'none' }[kind];
      neu.classList.add('over'); // the old screen fades away first, so the two texts never lie on each other
      old.animate({ opacity: [from.opacity, 0] }, { duration: 90, easing: 'linear', fill: 'forwards' });
      neu.animate({ opacity: [0, 1], transform: [shift, 'none'] }, { duration: 360, easing: OUT, delay: 80, fill: 'backwards' });
      return done(100);
    }
    let [a, b, back] = MOVES[kind]; const top = back ? old : neu;
    if (key) { // the screen shrunk to the size and place of the key
      const s = neu.getBoundingClientRect(), z = `translate(${key.left + key.width / 2 - s.width / 2}px, ${key.top + key.height / 2 - s.height / 2}px) scale(${key.width / s.width})`;
      a = a || z; b = b || z;
    }
    (back ? neu : old).classList.remove('lead'); top.classList.add('lead'); if (kind === 'rise' || kind === 'drop') (back ? neu : old).classList.add('back');
    // the lower layer dims; the upper one is see-through only next to its key. A move and its fade are one animation: split in two, they run apart on a busy phone
    const ms = 470, t = { duration: ms, easing: GLIDE, fill: 'both' }, start = was || { transform: a, opacity: back ? .4 : key ? 0 : 1 }, full = from.opacity;
    neu.animate([start, ...(key && !back ? [{ opacity: 1, offset: .3 }] : []), { transform: 'none', opacity: 1 }], { ...t, fill: 'backwards' });
    old.animate([from, ...(key && back ? [{ opacity: full, offset: .9 }, { opacity: 0, offset: .985 }] : []), { transform: b, opacity: !back ? .4 : key ? 0 : full }], t);
    // almost there: the corners close. The old screen goes last, a busy phone shows the frames later than the clock says
    timer = setTimeout(() => { if (!back) neu.classList.add('over'); neu.classList.remove('lead', 'back'); done(ms * .2 + 130); }, ms * .8);
  };
  // ---- Steps of a lesson follow each other like pages: side by side, never one over the other
  M.pane = (neu, old) => {
    neu.parentNode.querySelectorAll(':scope > .ghost').forEach(x => x.remove()); off(old);
    const kill = ms => setTimeout(() => old.remove(), ms);
    if (document.hidden) return kill(0);
    if (calm.matches || big.matches) {
      old.animate({ opacity: [1, 0] }, { duration: 90, easing: 'linear', fill: 'forwards' }); kill(90);
      neu.animate({ opacity: [0, 1], transform: [calm.matches ? 'none' : 'translateX(24px)', 'none'] }, { duration: 320, easing: OUT, delay: 80, fill: 'backwards' }); return;
    }
    const x = new DOMMatrix(getComputedStyle(old).transform).m41, w = old.offsetWidth, t = { duration: 320, easing: GLIDE, fill: 'both' };
    old.animate({ transform: [`translateX(${x}px)`, `translateX(${-w}px)`] }, t);
    neu.animate({ transform: [`translateX(${x + w}px)`, 'none'] }, { ...t, fill: 'backwards' }); kill(380);
  };

  // ---- Inside a page. Make the change, then let every block that moved glide from its old place; `show` ends up in the visible part.
  // The list goes from the least needed to the most needed: what does not fit is left out from its start. The line with the mistake is never left out: then the page stands so that it is at the top
  M.keep = els => {
    els = [].concat(els).filter(e => e && e.isConnected && e.offsetHeight); const sc = els[0] && els[0].closest('.scroll'); if (!sc) return;
    const box = sc.getBoundingClientRect(), dock = parseFloat(getComputedStyle(sc).getPropertyValue('--dock')) || 0; let rs = els.map(e => e.getBoundingClientRect());
    const span = () => [Math.min(...rs.map(r => r.top)), Math.max(...rs.map(r => r.bottom))]; let [a, b] = span();
    while (rs.length > 1 && b - a > box.height - dock - 28 && !els[els.length - rs.length].matches('.err, .pz-bad')) { rs.shift(); [a, b] = span(); }
    const top = a - box.top - 14, low = b - box.bottom + dock + 14;
    if (low > 0) sc.scrollTop += Math.min(low, top); else if (top < 0) sc.scrollTop += top;
  };
  // what is taken away melts where it stood: a picture of it, nobody can press it or hear it read out
  M.melt = (el, r = el.getBoundingClientRect(), sc = el.closest('.scroll')) => {
    if (document.hidden || !sc || r.bottom < 0 || r.top > innerHeight) return; const g = el.cloneNode(true); off(g); g.hidden = false;
    const texts = el.querySelectorAll('textarea'); g.querySelectorAll('textarea').forEach((t, i) => { t.value = texts[i].value; });
    g.style.cssText += `;position:fixed;margin:0;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;clip-path:inset(${Math.max(-14, sc.getBoundingClientRect().top - r.top)}px -20px -30px)`;
    sc.after(g); run(g, [{ opacity: 1 }, { opacity: 0 }], 90, { easing: 'linear', fill: 'both' }).onfinish = () => g.remove();
  };
  M.flow = (list, change, show) => {
    const was = new Map(list().map(el => [el, el.getBoundingClientRect()])), sc = was.size && [...was.keys()][0].closest('.scroll');
    change(); const els = list(); els.forEach(el => { const a = moves.get(el); if (a && !el.dataset.stay) a.cancel(); }); // before the places are measured: a block that is still gliding is not where it will be
    if (show) M.keep(show());
    was.forEach((r, el) => { if (r.height && !el.matches('.pz-gap') && !(el.isConnected && el.offsetHeight)) M.melt(el, r, sc); });
    els.map(el => [el, was.get(el), el.getBoundingClientRect()]).forEach(([el, b, r]) => {
      if (!r.height) return;
      if (!b || !b.height) { if (!el.dataset.own) M.enter(el, 110); return; } // it shows up where the others have already made room
      const mid = el.dataset.fly ? .5 : 0, dx = b.left - r.left, dy = b.top - r.top + (b.height - r.height) * mid; // a line of code is led by its middle: there is its text
      if (Math.abs(dx) + Math.abs(dy) > .5 && (r.top < innerHeight || b.top < innerHeight)) run(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], 440);
    });
  };

  // ---- Small moments
  // a key comes down on its socket: falls, sinks, comes back up; whatever it lands on gives way a little
  M.land = (key, base, delay = 0) => {
    const a = run(key, [
      { transform: 'translateY(-74px) scale(1.22) rotate(-5deg)', opacity: 0, easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: 'translateY(-34px) scale(1.1) rotate(-2deg)', opacity: 1, offset: .3, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: 'translateY(4px)', offset: .56, easing: OUT }, { transform: 'translateY(-2px)', offset: .78, easing: SWING }, { transform: 'none', opacity: 1 }], 820, { delay, easing: 'linear' });
    if (a && key.offsetParent && key.parentNode.matches('.kb')) { // its empty socket is seen until then
      const hole = PB.h(`<div class="k hole" aria-hidden="true">${key.innerHTML}</div>`); if (key.matches('.w3')) hole.classList.add('w3'); hole.style.cssText = `left:${key.offsetLeft}px;top:${key.offsetTop}px;width:${key.offsetWidth}px;height:${key.offsetHeight}px`; key.parentNode.append(hole); a.onfinish = () => hole.remove();
    }
    if (base) run(base, [{ transform: 'none', easing: 'cubic-bezier(.2,0,.4,1)' }, { transform: 'translateY(4px)', offset: .22, easing: OUT }, { transform: 'none' }], 460, { delay: delay + 455, easing: 'linear' });
  };
  M.shake = el => run(el, [0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)`, easing: 'cubic-bezier(.4,0,.6,1)' })), 380, { easing: 'linear' });
  M.pop = (el, delay = 0) => run(el, [{ transform: 'scale(.5)', opacity: 0, easing: OUT }, { transform: 'scale(1.12)', opacity: 1, offset: .5, easing: SWING }, { transform: 'none', opacity: 1 }], 420, { delay, easing: 'linear' });

  // ---- Press: a key goes down the moment the finger lands and stays down long enough to be seen, then comes up softly
  const KEYS = '.btn, .round, .k, .choice, .pz-line, .key, .stage'; let held = null, since = 0, x0 = 0, y0 = 0;
  const up = () => { if (!held) return; const el = held; held = null; setTimeout(() => { if (held !== el) el.classList.remove('down'); }, Math.max(0, 100 - (performance.now() - since))); };
  document.addEventListener('pointerdown', e => {
    up(); const el = e.button ? null : e.target.closest(KEYS); if (!el || el.disabled) return;
    held = el; since = performance.now(); x0 = e.clientX; y0 = e.clientY; el.classList.add('down');
  }, { passive: true });
  document.addEventListener('pointermove', e => { if (held && Math.hypot(e.clientX - x0, e.clientY - y0) > 14) up(); }, { passive: true });
  ['pointerup', 'pointercancel', 'dragstart'].forEach(t => document.addEventListener(t, up, { passive: true })); addEventListener('blur', up);
  document.addEventListener('touchstart', () => {}, { passive: true }); // lets :active work on the iPhone
})(window.PB = window.PB || {});
