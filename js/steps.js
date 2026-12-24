/* Pebble: step renderers. PB.steps[t](host, step, ctx). Every step has two parts: .sl is what to read, .sr is what to work with
   (one under the other on a phone, side by side on a computer). ctx comes from the player in views.js:
   btn(label, fn, primary, disabled) sets the main button, side(el) puts a second one next to it, complete(ok) finishes the step,
   say(el, change, show) lets the verdict rise from below, flow(change, show) makes a change with everything gliding to its new place. */
(function (PB) {
  const h = PB.h, esc = PB.esc, M = PB.motion;
  // drawn without the player (in the tests): everything goes into the step itself
  const ready = (host, ctx) => ({ side: el => host.append(el), nobtn() {}, emph() {}, flow: f => f(), say: (el, f) => { host.append(el); if (f) f(); }, ...ctx });
  const parts = host => { const a = h('<div class="sl"></div>'), b = h('<div class="sr"></div>'); host.append(a, b); return [a, b]; };
  // one heading: what to do. The rest is plain text under it
  const head = (host, title, task) => { host.appendChild(h(`<h2 class="q">${PB.txt(title)}</h2>`)); if (task) host.appendChild(h(`<p class="task">${PB.txt(task)}</p>`)); };
  const text = (host, arr) => { const d = h('<div class="txt"></div>'); (Array.isArray(arr) ? arr : [arr]).forEach(p => d.appendChild(h(`<p>${PB.txt(p)}</p>`))); host.appendChild(d); return d; };
  // tasks have no input field: say what input() will receive
  const given = tests => { const i = tests && tests[0] && tests[0].input || []; return i.length ? h(`<p class="given">При запуске введём ${i.map(x => `<code class="mono">${esc(x)}</code>`).join(' ')}</p>`) : null; };
  const mark = ok => `<span class="mark">${PB.icon(ok ? 'check' : 'close')}</span>`;
  // the last word of a step: goes into the sheet at the bottom
  const verdict = (ok, title, body) => h(`<div class="fb ${ok ? 'ok' : 'no'}" role="status">${mark(ok)}<div><b>${esc(title)}</b>${body ? `<p>${PB.txt(body)}</p>` : ''}</div></div>`);
  // a word on the way: stays in the page, next to the work
  const note = (cls, title, body) => h(`<div class="fb ${cls}" role="status"><b>${esc(title)}</b>${body ? `<p>${PB.txt(body)}</p>` : ''}</div>`);
  const notes = host => host.querySelectorAll('.sl > .fb, .sr > .fb');
  const runBtn = () => h(`<button class="btn wide" type="button">${PB.icon('play')}<span>Запустить</span></button>`);
  const loading = () => PB.py.state === 'ready' ? '' : 'Загружаю Python…';
  const S = PB.steps = {};

  S.learn = (host, step, ctx) => {
    ctx = ready(host, ctx); const [sl, sr] = parts(host);
    head(sl, step.title); text(sl, step.text);
    if (step.code) {
      const rb = runBtn(), out = PB.outPanel(); rb.classList.add('primary'); sr.append(PB.codeView(step.code), out); ctx.side(rb);
      // first the run is the main action; after it, "Дальше" takes over
      rb.addEventListener('click', () => PB.busy(rb, async () => { ctx.flow(() => out.loading(), () => [out]); const r = await PB.py.run(step.code, step.input || [], { echo: true, files: step.files || {} }); ctx.flow(() => out.show(r), () => [out]); rb.classList.remove('primary'); ctx.emph(); }));
    } else host.classList.add('solo');
    if (step.after) text(sr, step.after).classList.add('after');
    ctx.complete(true, { quiet: !!step.code });
  };

  S.predict = (host, step, ctx) => {
    ctx = ready(host, ctx); const [sl, sr] = parts(host);
    head(sl, step.q || 'Что выведет программа?');
    sl.appendChild(PB.codeView(step.view || step.code));
    if (step.note) sl.appendChild(h(`<p class="given">${PB.txt(step.note)}</p>`));
    if (step.input) sl.appendChild(given([step]));
    const ch = h('<div class="choices"></div>'); sr.appendChild(ch); host.classList.add('low');
    // shuffle options once, remember which is right
    const opts = step.options.map((o, i) => ({ o, ok: i === (step.answer || 0) })).sort(() => Math.random() - .5); let done = false;
    ctx.btn('Дальше', null, true, true); ctx.nobtn(); // the answers are the buttons here
    opts.forEach(({ o, ok }) => {
      const b = h('<button class="choice" type="button" translate="no"><span></span></button>'); b.firstChild.textContent = o; ch.appendChild(b);
      b.addEventListener('click', () => {
        if (done) return; done = true;
        const all = [...ch.children], good = all.find((c, k) => opts[k].ok);
        ch.classList.add('locked'); all.forEach(c => { c.disabled = true; }); good.classList.add('right'); if (!ok) { b.classList.add('wrong'); M.shake(b); }
        all.forEach(c => { if (c === good || c === b) { c.insertAdjacentHTML('beforeend', mark(c === good)); M.pop(c.lastChild, c === b ? 0 : 160); } });
        ctx.say(verdict(ok, ok ? 'Верно' : 'Не совсем', step.why || ''), () => ctx.complete(ok), () => [sl.querySelector('.code'), ...(ok ? [b] : [b, good])]);
      });
    });
  };

  S.parsons = (host, step, ctx) => {
    ctx = ready(host, ctx); const [sl, sr] = parts(host);
    head(sl, 'Собери программу', step.task);
    const inp = given(step.tests); if (inp) sl.appendChild(inp);
    const target = h('<div class="pz-zone target" data-zone="1" role="group" aria-label="Твоя программа"><i class="tray"></i><p class="pz-ph" data-fly="1">Нажимай на строки ниже по порядку</p></div>'), pool = h('<div class="pz-zone" data-zone="1" role="group" aria-label="Строки"></div>');
    const bar = h('<div class="pz-bar"><span class="label">Строки</span><button class="link" type="button">Сбросить</button></div>'), reset = bar.querySelector('button'), tray = target.querySelector('.tray'), ph = target.querySelector('.pz-ph');
    sr.append(target, bar, pool);
    const all = step.lines.concat(step.extra || []).map((l, i) => ({ l, i }));
    do all.sort(() => Math.random() - .5); while (new Set(step.lines).size > 1 && step.lines.every((l, i) => all[i].l === l)); // never the ready answer
    const lines = () => [...target.querySelectorAll('.pz-line')]; let first = true, fails = 0, done = false;
    const clearMarks = () => { notes(host).forEach(x => x.remove()); target.querySelectorAll('.pz-bad').forEach(b => b.classList.remove('pz-bad')); };
    // the tray grows and shrinks together with the lines in it, from the height it is seen at now
    let grow = null; const cut = px => `inset(0px 0px ${px}px 0px round 24px)`, seen = () => tray.offsetHeight - ((getComputedStyle(tray).clipPath.match(/^inset\([\d.]+px [\d.]+px ([\d.]+)px/) || [])[1] || 0);
    const fit = f => { const h0 = seen(); f(); if (grow) grow.cancel(); const d = tray.offsetHeight - h0; grow = d ? M.run(tray, d > 0 ? [{ clipPath: cut(d) }, { clipPath: cut(0) }] : [{ bottom: d + 'px', clipPath: cut(0) }, { bottom: d + 'px', clipPath: cut(-d) }], 440) : null; };
    const move = (f, show) => fit(() => ctx.flow(() => { f(); upd(); }, show));
    const mk = it => {
      const b = h('<button class="pz-line" type="button" data-fly="1" translate="no"></button>'); b.textContent = it.l; b.dataset.i = it.i; b.style.setProperty('--i', it.l.match(/^ */)[0].length + 'ch');
      b.addEventListener('click', e => {
        if (done) return; const up = b.parentNode === pool, near = b.nextElementSibling || b.previousElementSibling; pool.querySelectorAll('.fly').forEach(x => x.classList.remove('fly')); lines().forEach(x => x.classList.remove('fly')); b.classList.add('fly');
        move(() => {
          clearMarks();
          // a line taken out of the middle leaves its place free, and the next one goes there
          if (up) { const gap = target.querySelector('.pz-gap'); if (gap) gap.replaceWith(b); else target.appendChild(b); }
          else { if (b.nextElementSibling) { const g = h('<div class="pz-gap" data-fly="1" data-own="1"></div>'); g.style.height = b.offsetHeight + 'px'; b.before(g); } pool.appendChild(b); while (target.lastElementChild.classList.contains('pz-gap')) target.lastElementChild.remove(); }
        });
        if (!e.detail) (up && near || b).focus({ preventScroll: true }); // from the keyboard: on to the next line
      });
      return b;
    };
    all.forEach(it => pool.appendChild(mk(it)));
    reset.addEventListener('click', () => move(() => { clearMarks(); target.querySelectorAll('.pz-gap').forEach(g => g.remove()); lines().forEach(b => pool.appendChild(b)); }));
    const assembled = () => lines().map(b => b.textContent).join('\n') + '\n';
    const upd = () => { const n = lines().length; ph.hidden = n > 0; bar.hidden = done || !n && !pool.children.length; reset.hidden = !n || done; bar.firstChild.hidden = !pool.children.length; pool.hidden = !pool.children.length; if (!done) ctx.btn('Проверить', check, true, !n); };
    async function check() {
      const got = lines(), code = assembled(), want = step.lines.join('\n') + '\n', extra = got.some(b => +b.dataset.i >= step.lines.length);
      let ok = code === want;
      if (!ok && !step.strict && got.length === step.lines.length && !extra) {
        ctx.btn(loading() || 'Проверяю…', null, true, 'wait');
        const tests = step.tests || [{ input: step.input || [] }];
        ok = true;
        for (const t of tests) { const [a, b] = await Promise.all([PB.py.run(code, t.input || [], { files: step.files || {} }), PB.py.run(want, t.input || [], { files: step.files || {} })]); if (a.err || !PB.sameOut(a.out, b.out)) { ok = false; break; } }
      }
      if (ok) {
        done = true;
        fit(() => ctx.say(verdict(true, 'Программа собрана', step.why || ''), () => {
          clearMarks(); target.classList.add('set'); target.querySelectorAll('.pz-gap').forEach(g => g.remove()); host.querySelectorAll('.pz-line').forEach(b => { b.disabled = true; }); pool.remove(); bar.remove(); upd(); ctx.complete(first);
          // the lines have closed up: now it is a program, and programs live on a dark screen
          const code = PB.codeView(step.lines.join('\n')); target.appendChild(code); M.run(code, ['100%', '-30px'].map(y => ({ clipPath: `inset(-4px -20px ${y} -20px)` })), 480, { delay: 230 });
        }, () => [target])); return;
      }
      first = false; fails++; let el;
      const bad = fails >= 2 && got.find((b, i) => b.textContent !== step.lines[i]), hint = bad ? ' Начни с обведённой строки.' : '';
      const [title, why] = extra ? ['Есть лишняя строка', 'Не все строки нужны. Нажми на лишнюю, и она вернётся вниз.' + hint] : got.length < step.lines.length ? ['Не хватает строк', 'Среди строк внизу есть нужные.' + hint]
        : ['Не тот порядок', bad ? 'Обведена первая строка не на своём месте. Нажми на неё, и её место освободится.' : 'Подумай, что должно случиться раньше. Нажми на строку, чтобы вернуть её вниз.'];
      ctx.flow(() => { clearMarks(); if (bad) bad.classList.add('pz-bad'); el = note('no', title, why); target.after(el); upd(); }, () => [target, bad, el]);
    }
    upd();
  };

  const codeTask = (host, step, ctx, isFix) => {
    ctx = ready(host, ctx); const [sl, sr] = parts(host); host.classList.add('split');
    head(sl, isFix ? 'Найди ошибку' : 'Напиши сам', step.task);
    if (step.text) text(sl, step.text);
    const inp = given(step.tests); if (inp) sl.appendChild(inp);
    const ed = PB.editor(sr, { code: isFix ? step.code : (step.starter || ''), label: 'Твой код', flow: ctx.flow, onRun: () => run(), onChange: () => { if (sb) sb.disabled = false; } });
    const rb = runBtn(), out = PB.outPanel(); const kh = h('<p class="kbd-hint">Ctrl + Enter запускает программу</p>'); sr.append(out, kh); ctx.side(rb);
    let fails = 0, first = true, sb = null;
    const sampleIn = (step.tests[0] && step.tests[0].input) || [], clear = () => { sr.querySelectorAll(':scope > .fb').forEach(x => x.remove()); };
    const task = () => sl.querySelectorAll('.q, .task'), seen = (...x) => [...task(), ed.bad(), ...x]; // what should be in sight together: the task, the line with the mistake, what is said about it
    const run = () => PB.busy(rb, async () => { ctx.flow(() => { ed.done(); kh.remove(); clear(); out.loading(); }, () => [out]); const r = await PB.py.run(ed.get(), sampleIn, { echo: true, files: step.files || {} }); ed.mark(r.err && r.err.line); ctx.flow(() => out.show(r), () => seen(out)); });
    rb.addEventListener('click', run);
    // first press: the idea; second press: the code
    const hints = [].concat(step.hint || []), hb = h(`<button class="btn small" type="button">${PB.icon('bulb')}<span>Подсказка</span></button>`); let hn = 0, tip = null;
    if (hints.length && !ctx.test) sl.appendChild(hb);
    hb.addEventListener('click', () => {
      const i = Math.min(hn++, hints.length - 1);
      ctx.flow(() => { if (tip) tip.remove(); tip = note('tip', 'Подсказка', hints[i]); hb.before(tip); if (hn >= hints.length) hb.remove(); else hb.querySelector('span').textContent = 'Ещё подсказка'; }, () => [tip]);
    });
    async function check() {
      ctx.flow(() => ed.done()); ctx.btn(loading() || 'Проверяю…', null, true, 'wait');
      const r = await PB.checkTests(ed.get(), step);
      if (r.pass) {
        ed.ta.readOnly = true; ed.mark();
        ctx.say(verdict(true, 'Работает!', step.why || 'Все проверки пройдены.'), () => { clear(); out.hidden = true; [tip, hb, sb, kh].forEach(x => x && x.remove()); sb = false; ctx.complete(first); }, () => [ed.el]); return;
      }
      first = false; fails++;
      const f = r.failed, box = f.err ? PB.errCard(f.err) : note('no', f.note && !f.call ? 'Почти готово' : f.call ? 'Функция работает не так' : 'Вывод не тот', f.note || '');
      if (!f.err && !(f.note && !f.call)) box.querySelector('b').insertAdjacentHTML('afterend', `${f.call || f.input.length ? `<p>${f.call ? `Вызов <code>${esc(f.call)}</code> ` : ''}${f.input.length ? `Ввод ${f.input.map(x => `<code>${esc(x)}</code>`).join(' ')}` : ''}</p>` : ''}<div class="cmp" translate="no"><div><span>Нужно</span><pre>${esc(f.expected)}</pre></div><div><span>Получилось</span><pre>${esc(f.got) || '<i>ничего</i>'}</pre></div></div>`);
      ed.mark(f.err && f.err.line);
      ctx.flow(() => {
        clear(); out.hidden = true; out.before(box);
        if (fails >= 2 && step.solution && sb === null) { sb = h('<button class="link" type="button">Показать решение</button>'); sb.addEventListener('click', () => { ctx.flow(() => { ed.set(step.solution); ed.mark(); clear(); sb.remove(); sb = false; }, () => [ed.el]); }); }
        if (sb) box.appendChild(sb);
      }, () => seen(box));
      ctx.btn('Проверить', check, true);
    }
    ctx.btn('Проверить', check, true);
  };
  S.fix = (host, step, ctx) => codeTask(host, step, ctx, true);
  S.write = (host, step, ctx) => codeTask(host, step, ctx, false);
})(window.PB = window.PB || {});
