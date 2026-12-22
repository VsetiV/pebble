/* Pebble: step renderers. PB.steps[t](host, step, ctx); ctx.btn(label, fn, primary) sets the main action, ctx.complete(ok) finishes the step */
(function (PB) {
  const h = PB.h, esc = PB.esc;
  const kind = { learn: 'Разбираемся', predict: 'Угадай вывод', parsons: 'Собери программу', fix: 'Найди ошибку', write: 'Напиши сам' };
  // tasks have no input field: say what input() will receive
  const given = tests => { const i = tests && tests[0] && tests[0].input || []; return i.length ? h(`<p class="muted given" style="margin:10px 0 14px">При запуске введём: ${i.map(x => `<code class="mono">${esc(x)}</code>`).join(', потом ')}</p>`) : null; };
  const head = (host, step) => host.appendChild(h(`<span class="kind">${kind[step.t]}</span>`));
  const text = (host, arr) => { const d = h('<div class="txt"></div>'); (Array.isArray(arr) ? arr : [arr]).forEach(p => d.appendChild(h(`<p>${PB.txt(p)}</p>`))); host.appendChild(d); return d; };
  const fb = (host, ok, title, body) => { host.querySelectorAll(':scope > .fb').forEach(x => x.remove()); const el = h(`<div class="fb ${ok ? 'ok' : 'no'}" role="status"><b>${esc(title)}</b>${body ? PB.txt(body) : ''}</div>`); host.appendChild(el); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return el; };
  const runBtn = (label = 'Запустить') => h(`<button class="btn" type="button">${PB.icon('play')}<span>${label}</span></button>`);
  PB.loadingNote = () => PB.py.state === 'ready' ? '' : 'Загружаю Python… (первый раз до полуминуты)';
  const S = PB.steps = {};

  S.learn = (host, step, ctx) => {
    head(host, step);
    if (step.title) host.appendChild(h(`<h2 class="q">${esc(step.title)}</h2>`));
    text(host, step.text);
    if (step.code) {
      const cv = PB.codeView(step.code); cv.style.marginTop = '16px'; host.appendChild(cv);
      const row = h('<div class="btnrow" style="margin-top:14px"></div>'), rb = runBtn(); rb.classList.add('primary'); row.appendChild(rb); host.appendChild(row);
      const out = PB.outPanel(); out.querySelector('pre').dataset.ph = 'Здесь появится результат'; host.appendChild(out);
      // first the run is the main action; after it, "Дальше" takes over
      rb.addEventListener('click', () => PB.busy(rb, async () => { out.loading(); out.show(await PB.py.run(step.code, step.input || [], { echo: true, files: step.files || {} }), step.code); rb.classList.remove('primary'); ctx.emph(); }));
    }
    if (step.after) text(host, step.after).style.marginTop = '16px';
    ctx.complete(true, { quiet: !!step.code });
  };

  S.predict = (host, step, ctx) => {
    head(host, step);
    host.appendChild(h(`<h2 class="q">${esc(step.q || 'Что выведет программа?')}</h2>`));
    host.appendChild(PB.codeView(step.view || step.code));
    if (step.note) host.appendChild(h(`<p class="muted" style="margin-top:10px">${PB.txt(step.note)}</p>`));
    if (step.input) host.appendChild(h(`<p class="muted" style="margin-top:10px">Ввод: <code class="mono">${esc(step.input.join(', '))}</code></p>`));
    const ch = h('<div class="choices" style="margin-top:18px"></div>'); host.appendChild(ch);
    // shuffle options once, remember which is right
    const opts = step.options.map((o, i) => ({ o, ok: i === (step.answer || 0) })).sort(() => Math.random() - .5);
    ctx.btn('Выбери ответ', null, true, true);
    opts.forEach(({ o, ok }) => {
      const b = h(`<button class="choice" type="button"></button>`); b.textContent = o; ch.appendChild(b);
      b.addEventListener('click', () => {
        if (ch.classList.contains('locked')) return;
        ch.classList.add('locked'); ch.querySelectorAll('.choice').forEach(c => { c.disabled = true; }); b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) ch.querySelectorAll('.choice').forEach((c, k) => { if (opts[k].ok) c.classList.add('right'); });
        fb(host, ok, ok ? 'Верно' : 'Не совсем', step.why || '');
        ctx.complete(ok);
      });
    });
  };

  S.parsons = (host, step, ctx) => {
    head(host, step);
    host.appendChild(h(`<h2 class="q">${PB.txt(step.task)}</h2>`));
    const inp = given(step.tests); if (inp) host.appendChild(inp);
    const target = h('<div class="pz-zone target well" aria-label="Твоя программа"></div>'), pool = h('<div class="pz-zone" aria-label="Строки"></div>');
    const tools = h('<div class="pz-tools" hidden><span class="muted">Нажми строку ещё раз — она вернётся вниз</span><button class="link" type="button">Сбросить</button></div>');
    const plabel = h('<div class="label" style="margin:0 0 4px 4px">Строки</div>');
    host.appendChild(target); host.appendChild(tools); host.appendChild(plabel); host.appendChild(pool);
    tools.querySelector('button').addEventListener('click', () => { [...target.children].forEach(b => pool.appendChild(b)); clearMarks(); upd(); });
    const clearMarks = () => { host.querySelectorAll(':scope > .fb').forEach(x => x.remove()); target.querySelectorAll('.pz-bad').forEach(b => b.classList.remove('pz-bad')); };
    const all = step.lines.concat(step.extra || []).map((l, i) => ({ l, i })).sort(() => Math.random() - .5);
    let first = true, fails = 0;
    const mk = it => { const b = h('<button class="pz-line" type="button"></button>'); b.textContent = it.l; b.dataset.i = it.i; b.style.setProperty('--i', it.l.match(/^ */)[0].length + 'ch');
      b.addEventListener('click', () => { (b.parentElement === pool ? target : pool).appendChild(b); clearMarks(); upd(); }); return b; };
    all.forEach(it => pool.appendChild(mk(it)));
    const assembled = () => [...target.children].map(b => b.textContent).join('\n') + '\n';
    const upd = () => {
      const n = target.children.length; pool.hidden = plabel.hidden = !pool.children.length; tools.hidden = n < 2 || target.querySelector('button[disabled]');
      ctx.btn('Проверить', check, true, !n);
    };
    async function check() {
      const code = assembled(), want = step.lines.join('\n') + '\n';
      let ok = code === want;
      if (!ok && !step.strict && target.children.length === step.lines.length && ![...target.children].some(b => +b.dataset.i >= step.lines.length)) {
        ctx.btn(PB.loadingNote() || 'Проверяю…', null, true, true);
        const tests = step.tests || [{ input: step.input || [] }];
        ok = true;
        for (const t of tests) { const [a, b] = await Promise.all([PB.py.run(code, t.input || [], { files: step.files || {} }), PB.py.run(want, t.input || [], { files: step.files || {} })]); if (a.err || !PB.sameOut(a.out, b.out)) { ok = false; break; } }
      }
      if (ok) { fb(host, true, 'Программа собрана', step.why || ''); target.querySelectorAll('button').forEach(b => b.disabled = true); pool.querySelectorAll('button').forEach(b => b.disabled = true); tools.hidden = true; ctx.complete(first); }
      else { first = false; fails++;
        if (fails >= 2) { const bad = [...target.children].find((b, i) => b.textContent !== step.lines[i]); if (bad) bad.classList.add('pz-bad'); } const extra = [...target.children].some(b => +b.dataset.i >= step.lines.length); fb(host, false, 'Не тот порядок', extra ? 'В программе есть лишняя строка. Не все строки нужны.' : target.children.length < step.lines.length ? 'Использованы не все нужные строки.' : fails >= 2 ? 'Первая строка не на своём месте обведена.' : 'Подумай, что должно случиться раньше. Нажми на строку, чтобы вернуть её вниз.'); upd(); }
    }
    upd();
  };

  const codeTask = (host, step, ctx, isFix) => {
    host.classList.add('split');
    const sl = h('<div class="sl"></div>'), sr = h('<div class="sr"></div>'); host.appendChild(sl); host.appendChild(sr);
    head(sl, step);
    sl.appendChild(h(`<h2 class="q">${PB.txt(step.task)}</h2>`));
    if (step.text) text(sl, step.text).classList.add('task');
    const inp = given(step.tests); if (inp) sl.appendChild(inp);
    const ed = PB.editor(sr, { code: isFix ? step.code : (step.starter || ''), label: 'Твой код', onRun: () => run() });
    const row = h('<div class="btnrow" style="margin-top:6px"></div>'), rb = runBtn('Запустить'); row.appendChild(rb);
    const hb = h(`<button class="btn" type="button">${PB.icon('bulb')}<span>Подсказка</span></button>`); const hints = [].concat(step.hint || []); let hn = 0; if (hints.length && !ctx.test) row.appendChild(hb);
    row.appendChild(h('<span class="kbd-hint">Ctrl + Enter — запустить</span>'));
    sr.appendChild(row);
    const out = PB.outPanel(); out.hidden = true; sr.appendChild(out);
    let fails = 0, first = true, errView = null, sb = null;
    const sampleIn = (step.tests[0] && step.tests[0].input) || [];
    const run = () => PB.busy(rb, async () => { out.hidden = false; out.loading(); const code = ed.get(); out.show(await PB.py.run(code, sampleIn, { echo: true, files: step.files || {} }), code); });
    rb.addEventListener('click', run);
    hb.addEventListener('click', () => {
      // first press: the idea; second press: the code
      const i = Math.min(hn++, hints.length - 1); fb(host, false, 'Подсказка', hints[i]).classList.replace('no', 'ok');
      if (hints.length > 1) hb.querySelector('span').textContent = hn < hints.length ? 'Ещё подсказка' : 'Подсказка';
    });
    async function check() {
      ctx.btn(PB.loadingNote() || 'Проверяю…', null, true, true);
      const code = ed.get(), r = await PB.checkTests(code, step);
      if (errView) { errView.remove(); errView = null; }
      if (r.pass) { out.hidden = true; fb(host, true, 'Работает!', step.why || 'Все проверки пройдены.'); ed.ta.readOnly = true; hb.remove(); ctx.complete(first); return; }
      first = false; fails++;
      const f = r.failed; out.hidden = true;
      const box = fb(host, false, f.err ? 'Программа упала с ошибкой' : f.note && !f.call ? 'Почти готово' : f.call ? 'Функция работает не так' : 'Вывод не тот', '');
      if (f.err) { const card = PB.errCard(f.err); box.replaceWith(card); if (f.err.line) { errView = PB.codeView(code, f.err.line); errView.classList.add('errview'); card.after(errView); } }
      else if (f.note && !f.call) box.insertAdjacentHTML('beforeend', PB.txt(f.note));
      else box.insertAdjacentHTML('beforeend', `${f.call ? `<div>Вызов: <code>${esc(f.call)}</code></div>` : ''}${f.input.length ? `<div>Ввод: <code>${esc(f.input.join(', '))}</code></div>` : ''}<div style="margin-top:8px">Нужно:</div><pre class="code well" style="margin-top:6px;padding:10px 14px">${esc(f.expected)}</pre><div style="margin-top:8px">Получилось:</div><pre class="code well" style="margin-top:6px;padding:10px 14px">${esc(f.got) || '(ничего)'}</pre>${f.note ? `<div style="margin-top:8px">${PB.txt(f.note)}</div>` : ''}`);
      if (fails >= 2 && step.solution && sb !== false) {
        if (!sb) { sb = h('<button class="link" type="button">Показать решение</button>'); sb.addEventListener('click', () => { ed.set(step.solution); sb.remove(); sb = false; }); }
        host.appendChild(sb);
      }
      ctx.btn('Проверить', check, true);
    }
    ctx.btn('Проверить', check, true);
  };
  S.fix = (host, step, ctx) => codeTask(host, step, ctx, true);
  S.write = (host, step, ctx) => codeTask(host, step, ctx, false);
})(window.PB = window.PB || {});
