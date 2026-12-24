/* Pebble: screens — home, units, lesson player, sandbox, review, settings. A view gets (main, arg, ui): ui.bar / ui.back fill the top bar, ui.dock is the bottom one */
(function (PB) {
  const h = PB.h, esc = PB.esc, V = PB.views;
  const unitOf = l => PB.UNITS.find(u => u.n === l.unit);
  const unitDone = u => PB.LESSONS.filter(l => l.unit === u.n).every(l => PB.S.done[l.id]);
  PB.plural = (n, one, few, many) => { const d = n % 10, h2 = n % 100; return `${n} ${d === 1 && h2 !== 11 ? one : d > 1 && d < 5 && (h2 < 12 || h2 > 14) ? few : many}`; };
  const inUnit = u => { const ls = PB.LESSONS.filter(l => l.unit === u.n); return { ls, d: ls.filter(l => PB.S.done[l.id]).length }; };
  const chev = PB.icon('chev').replace('<svg', '<svg class="chev"');
  const row = (href, text, note = '', cls = '', pre = '') => `<li class="${cls}"><a href="${href}">${pre}<span>${text}</span>${note ? `<em>${note}</em>` : ''}${chev}</a></li>`;
  // a unit in a list: its key looks the same as on the home keyboard
  const stateOf = (u, next) => { const { ls, d } = inUnit(u); return next && next.unit === u.n ? 'on' : d === ls.length ? 'done' : d ? 'part' : ''; };
  const unitRows = next => `<ul class="rows keysrows">${PB.UNITS.map(u => { const { ls, d } = inUnit(u), st = stateOf(u, next); return row('#unit/' + u.n, esc(u.title), st === 'on' ? '<b>сейчас</b>' : st === 'part' ? `${d} из ${ls.length}` : '', st, `<i class="mk ${st}${u.n === 1 ? ' quo' : ''}" aria-hidden="true">${esc(PB.keyText(u.n))}</i>`); }).join('')}</ul>`;
  const NEWKEY = 'pebble.newkey'; // the unit just finished: its key drops into place on the next visit home

  // The place in an unfinished lesson: kept on this device by step key, so new steps in a lesson don't shift it
  const POS = 'pebble.pos', stepKey = it => PB.stepKey ? PB.stepKey(it.lesson, it.step, it.i) : `${it.lesson.id}:${it.i}`;
  const readPos = () => { try { return JSON.parse(localStorage.getItem(POS)) || {}; } catch (e) { return {}; } };
  const setPos = (id, v) => { const p = readPos(); if (v) p[id] = v; else delete p[id]; try { localStorage.setItem(POS, JSON.stringify(p)); } catch (e) {} };
  // index of the first step not done yet (0 = nothing saved)
  const posOf = l => { const p = readPos()[l.id]; if (!p) return 0; const i = l.steps.findIndex((step, i) => stepKey({ lesson: l, step, i }) === p.last); return i < 0 || i + 1 >= l.steps.length ? 0 : i + 1; };

  const mainBtn = (href, text) => `<div class="dockrow"><a class="btn primary wide" href="${href}">${text}</a></div>`;
  const setDock = (ui, html) => { ui.dock.innerHTML = html; ui.dock.hidden = false; };

  // A question over the screen with two answers: a sheet from below on a phone, a window in the middle on a computer. bad = the answer that can't be taken back
  PB.ask = (ui, { text, stay, leave, bad }, go) => {
    const was = document.activeElement, el = h(`<div class="ask"><i class="veil"></i><div class="asksheet" role="alertdialog" aria-modal="true" aria-label="${esc(text)}"><p>${esc(text)}</p><div class="dockrow two"><button class="btn${bad ? ' bad' : ''}" type="button">${leave}</button><button class="btn primary" type="button">${stay}</button></div></div></div>`);
    const [no, yes] = el.querySelectorAll('button'), sheet = el.querySelector('.asksheet'), veil = el.querySelector('.veil'), under = [...ui.el.children], away = PB.motion.big() ? { transform: 'translateY(12px)', opacity: 0 } : { transform: 'translateY(100%)', opacity: PB.motion.calm() ? 0 : 1 };
    const close = () => { el.classList.add('ghost'); under.forEach(x => { x.inert = false; }); PB.motion.run(veil, [{ opacity: 1 }, { opacity: 0 }], 240, { fill: 'forwards' }); const a = PB.motion.run(sheet, [{ transform: 'none', opacity: 1 }, away], 260, { fill: 'forwards' }); if (a) a.onfinish = () => el.remove(); else el.remove(); if (was && was.isConnected) was.focus({ preventScroll: true }); };
    under.forEach(x => { x.inert = true; }); ui.el.appendChild(el);
    PB.motion.run(veil, [{ opacity: 0 }, { opacity: 1 }], 300); PB.motion.run(sheet, [away, { transform: 'none', opacity: 1 }], PB.motion.big() ? 260 : 440);
    yes.addEventListener('click', close); veil.addEventListener('click', close); no.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === yes ? no : yes).focus(); } }); yes.focus({ preventScroll: true });
  };

  // Player: run a list of {lesson, step, i} items; onDone(results, end) finishes with end(page, dock)
  function player(ui, items, { title, onStep, onDone, exitQ, saveAs }) {
    const M = PB.motion, { main, dock } = ui; let k = 0, pane = null; const results = [];
    const saved = saveAs && posOf(saveAs) ? readPos()[saveAs.id] : null;
    if (saved) { k = posOf(saveAs); for (let j = 0; j < k; j++) results.push({ it: items[j], ok: !(saved.miss || []).includes(stepKey(items[j])) }); }
    main.className = 'pager'; const start = k;
    ui.bar(`<button class="round" type="button" aria-label="Закрыть">${PB.icon('close')}</button><i class="mk on" aria-hidden="true"></i><div class="track" role="progressbar" aria-label="Прогресс" aria-valuemin="0" aria-valuemax="${items.length}">${items.map((x, i) => `<span><i style="transform:scaleX(${i < k ? 1 : 0})"></i></span>`).join('')}</div>`);
    const pb = ui.el.querySelector('.track'), segs = pb.querySelectorAll('i'), key = ui.el.querySelector('.bar .mk');
    dock.innerHTML = '<i class="sheet"></i><div class="say"></div><div class="dockrow"><div class="side"></div><div class="actions"><button class="btn primary wide" type="button"><span></span></button></div></div>';
    const say = dock.querySelector('.say'), side = dock.querySelector('.side'), row = dock.querySelector('.dockrow'), act = dock.querySelector('.actions'), btn = act.querySelector('button'), lab = btn.querySelector('span'); let handler = null, late = 0, held = false;
    const beside = (...el) => { side.replaceChildren(...el); row.classList.toggle('two', el.length > 0); }; // the second button, next to the main one
    btn.addEventListener('click', () => handler && handler());
    // a lesson keeps its place, so it closes at once; a review is lost midway, so ask first (no system dialog)
    ui.el.querySelector('.bar button').addEventListener('click', () => { if (!saveAs && k > 0 && k < items.length) PB.ask(ui, { text: exitQ, stay: 'Остаться', leave: 'Выйти' }, PB.back); else PB.back(); });
    // Enter presses the main button when the cursor is not in the code editor; a key held down is one press
    const onKey = e => {
      if (!act.isConnected) return document.removeEventListener('keydown', onKey);
      const t = e.target; if (e.key !== 'Enter' || t.closest('textarea, input')) return; if (e.repeat) return e.preventDefault();
      if (e.ctrlKey || e.metaKey || e.shiftKey || t.closest('button, a, summary, .ask')) return;
      if (!dock.hidden && !btn.disabled && handler) { e.preventDefault(); btn.click(); }
    };
    document.addEventListener('keydown', onKey);
    if (window.ResizeObserver) new ResizeObserver(() => pane && ui.fit(pane)).observe(dock);

    // the dock as it was slides away, the new one is already under it; side by side it stays in its column and leaves together with the page
    const leaveDock = () => {
      if (dock.hidden) return; const inside = dock.matches('.seat'); if (!inside && !dock.matches('.open')) return; const g = dock.cloneNode(true); g.classList.add('ghost'); g.inert = true; g.querySelectorAll('.actions, .fb').forEach(x => { x.classList.remove('actions'); x.classList.replace('fb', 'was'); }); dock.after(g); if (inside) return;
      const a = M.run(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(108%)', opacity: M.calm() ? 0 : 1 }], 320, { fill: 'forwards' }); if (a) a.onfinish = () => g.remove(); else g.remove();
    };
    const newPane = () => { const old = pane; pane = h('<div class="scroll pane" tabindex="-1"></div>'); const p = pane; main.prepend(p); return old; };
    const turn = old => { ui.fit(pane); ui.watch(pane); if (old) { M.pane(pane, old); pane.focus({ preventScroll: true }); } };

    function show() {
      pb.setAttribute('aria-valuenow', k); if (k) segs[k - 1].style.transform = 'none'; segs.forEach((s, i) => s.parentNode.classList.toggle('now', i === k));
      if (k >= items.length) return onDone(results, end);
      const old = newPane(), it = items[k], card = h('<section class="step"></section>'); key.textContent = PB.keyText(it.lesson.unit); key.classList.toggle('quo', it.lesson.unit === 1);
      if (old) leaveDock(); const was = dock.hidden ? '' : side.textContent + lab.textContent;
      dock.classList.remove('open'); say.textContent = ''; beside(); dock.hidden = false; btn.classList.remove('wait');
      if (title) pane.appendChild(h(`<h1 class="${!saveAs && !k ? 'resume' : 'vh'}">${esc(title)}</h1>`)); // a lesson has its name on the way in, a review says it on the first task
      if (saved && k === start) {
        const n = h('<p class="resume">Продолжаем с места, где ты остановился. <button class="link" type="button">Начать сначала</button></p>');
        n.querySelector('button').addEventListener('click', () => { setPos(saveAs.id); PB.render(); }); pane.appendChild(n);
      }
      pane.appendChild(card);
      const list = () => [...card.querySelectorAll('[data-fly], .sl > :not([data-zone]), .sr > :not([data-zone])')];
      const ctx = {
        test: !!it.lesson.test && !it.key, card,
        // the main button. disabled = 'wait': it is busy; what it does is written on it only if that takes a while
        btn: (label, fn, primary = true, disabled = false) => {
          clearTimeout(late); const put = () => { if (lab.textContent === label) return; const first = !lab.textContent; lab.textContent = label; if (!first) M.run(lab, [{ opacity: 0 }, { opacity: 1 }], 220, { easing: 'linear' }); };
          handler = fn; held = held || document.activeElement === btn; btn.disabled = !!disabled || !fn; if (held && !btn.disabled) { held = false; PB.refocus(btn); } btn.classList.toggle('wait', disabled === 'wait'); btn.classList.toggle('primary', primary); if (disabled === 'wait' && PB.py.state === 'ready') late = setTimeout(put, 350); else put();
        },
        emph: () => btn.classList.add('primary'),
        side: beside,
        nobtn: () => { dock.hidden = true; },
        flow: (change, to) => M.flow(list, () => { change(); ui.fit(pane); }, to),
        // the verdict rises from below behind the main button, the page moves up with it
        say: (el, change, to) => ctx.flow(() => {
          const h0 = dock.hidden, here = card.contains(document.activeElement); dock.hidden = false; say.replaceChildren(el); dock.classList.add('open'); if (change) change(); if (here) PB.refocus(btn);
          if (dock.matches('.seat')) { if (!h0) M.enter(say, 60); const mk = el.querySelector('.mark'); if (mk) M.pop(mk, 170); return; }
          const y = dock.offsetHeight, up = [{ transform: `translateY(${y}px)`, opacity: M.calm() ? 0 : 1 }, { transform: 'none', opacity: 1 }];
          M.run(dock.querySelector('.sheet'), up, 440); M.run(say, up, 440); if (h0) M.run(row, up, 440); const mk = el.querySelector('.mark'); if (mk) M.pop(mk, 170);
        }, () => [...to(), ...(dock.matches('.seat') ? [dock] : [])]),
        complete: (ok, o = {}) => {
          results.push({ it, ok }); onStep && onStep(it, ok);
          const keep = () => { if (saveAs) setPos(saveAs.id, k + 1 >= items.length ? null : { last: stepKey(it), miss: results.filter(r => !r.ok).map(r => stepKey(r.it)) }); };
          if (it.step.t !== 'learn') keep(); // a page to read is done when it is turned, not when it opens
          if (!o.quiet) beside(); ctx.btn(k + 1 >= items.length ? 'Готово' : 'Дальше', () => { keep(); k++; show(); }, !o.quiet);
        },
      };
      PB.steps[it.step.t](card, it.step, ctx); ui.place(card.querySelector('.sr'));
      if (old && !dock.hidden && was !== side.textContent + lab.textContent) M.run(row, [{ opacity: 0 }, { opacity: 1 }], 260, { easing: 'linear' });
      turn(old);
    }
    function end(page, html) {
      const old = newPane(); if (old) leaveDock();
      dock.classList.remove('open'); setDock(ui, html); page.classList.add('empty'); pane.appendChild(page); ui.place(page); turn(old); return pane;
    }
    show();
  }

  const lessonRows = (ls, now) => ls.map(l => { const done = PB.S.done[l.id], on = !done && l === now; return row('#lesson/' + l.id, esc(l.title), '', done ? 'done' : on ? 'now' : '', `<span class="dot">${done ? PB.icon('check') + '<span class="vh">Пройден: </span>' : ''}</span>`); }).join('');

  V.home = { title: '', render(main, arg, ui) {
    const next = PB.nextLesson(), doneN = Object.keys(PB.S.done).length, total = PB.LESSONS.length, last = PB.UNITS.length, mine = next ? PB.LESSONS.filter(l => l.unit === next.unit) : [];
    const due = PB.dueKeys().length, at = next ? posOf(next) : 0, u = next && unitOf(next);
    let fresh = 0; try { fresh = +sessionStorage.getItem(NEWKEY); sessionStorage.removeItem(NEWKEY); } catch (e) {}
    const info = !next ? 'можно повторять и писать своё' : at ? `шаг ${at + 1} из ${next.steps.length}` : `${PB.plural(next.steps.length, 'шаг', 'шага', 'шагов')}, ${PB.plural(next.minutes || 10, 'минута', 'минуты', 'минут')}`;
    const keys = PB.UNITS.map(x => { const { ls, d } = inUnit(x), st = stateOf(x, next); return PB.key(x.n, st, `Блок ${x.n}. ${x.title}: ${st === 'on' ? 'сейчас, ' : ''}${d} из ${ls.length}`, '#unit/' + x.n, (x.n === last ? 'w3' : '') + (fresh === x.n ? ' land' : '')); }).join('');
    ui.bar(`<span class="brand">Pebble</span><span class="sp"></span><a class="round" href="#menu" aria-label="Настройки">${PB.icon('knobs')}</a>`);
    main.appendChild(h(`<div class="home"><div class="dev"><div class="scr"><small>${next ? `Блок ${u.n}. ${esc(u.title)}` : 'Весь курс'}</small><h1>${next ? esc(next.title) : `Все ${total}&nbsp;уроков пройдены`}</h1><div class="c">${info}</div>${next ? `<div class="track" role="progressbar" aria-label="Уроки блока" aria-valuemin="0" aria-valuemax="${mine.length}" aria-valuenow="${mine.filter(l => PB.S.done[l.id]).length}">${mine.map(l => `<span${l === next ? ' class="now"' : ''}><i style="transform:scaleX(${PB.S.done[l.id] ? 1 : 0})"></i></span>`).join('')}</div>` : ''}</div><nav class="kb" aria-label="Блоки курса">${keys}</nav></div>
      <a class="btn primary wide" href="${next ? '#lesson/' + next.id : '#sandbox'}">${!next ? 'Открыть песочницу' : at ? 'Продолжить урок' : doneN ? 'Начать урок' : 'Начать первый урок'}</a>
      <div class="side"><ul class="rows">${row('#sandbox', 'Песочница', 'свой код')}${row('#review', 'Повторение', due ? `<b>${PB.plural(due, 'задание', 'задания', 'заданий')}</b>` : 'пока нечего')}${row('#path', 'Весь путь', `${doneN} из ${total}`, 'topath')}</ul>${next ? `<section class="path"><h2 class="h2">Уроки блока</h2><ul class="rows">${lessonRows(mine, next)}</ul></section>` : ''}</div></div>`));
    const M = PB.motion, land = main.querySelector('.land'), scr = main.querySelector('.scr');
    if (land) M.land(land, main.querySelector('.dev'), 380);
    // the first look at the app: the screen of the device lights up
    else if (ui.first) { [...scr.children].forEach((x, i) => M.enter(x, 40 + [0, 45, 80, 105][i], 10)); }
  } };

  V.path = { title: 'Весь путь', render(main, arg, ui) {
    ui.back('', 'Весь путь');
    main.appendChild(h(`<div><h1 class="h1">Весь путь</h1><p class="muted lead-p">Пройдено ${Object.keys(PB.S.done).length} из ${PB.LESSONS.length} уроков</p>${unitRows(PB.nextLesson())}</div>`));
  } };

  V.unit = { title: 'Блок', render(main, n, ui) {
    const u = PB.UNITS.find(x => x.n === +n); if (!u) return PB.go('#home');
    const { ls, d } = inUnit(u), next = PB.nextLesson(), go = (next && next.unit === u.n ? next : ls.find(l => !PB.S.done[l.id])) || ls[0], at = posOf(go);
    ui.back(`Блок ${u.n} из ${PB.UNITS.length}`, u.title);
    main.appendChild(h(`<div class="unit">${PB.unitArt(u.n)}<div class="side"><h1 class="h1">${esc(u.title)}</h1><ul class="rows">${lessonRows(ls, go)}</ul></div></div>`));
    setDock(ui, mainBtn('#lesson/' + go.id, d === ls.length ? 'Пройти ещё раз' : at ? 'Продолжить урок' : 'Начать урок'));
    ui.place(main.querySelector('.unit > .side')); PB.playArt(main.querySelector('.stage'), u.n, 340);
  } };

  const againRows = ls => `<h2 class="h3">Стоит повторить</h2><ul class="rows">${ls.map(x => row('#lesson/' + x.id, esc(x.title))).join('')}</ul>`;
  V.lesson = { title: 'Урок', render(main, id, ui) {
    const l = PB.lesson(id); if (!l) return PB.go('#home');
    const u = unitOf(l);
    player(ui, l.steps.map((step, i) => ({ lesson: l, step, i })), {
      title: `Блок ${u.n}. ${l.title}`, saveAs: l,
      onStep: (it, ok) => { if (PB.inReview(it.step)) { PB.addReview(PB.stepKey(l, it.step, it.i)); PB.save(); } },
      onDone: (res, end) => {
        const wasDone = !!PB.S.done[l.id];
        PB.S.done[l.id] = PB.S.done[l.id] || Date.now(); PB.markDay(); PB.save();
        const tasks = res.filter(r => r.it.step.t !== 'learn'), right = tasks.filter(r => r.ok).length, nx = PB.nextLesson();
        // after a test: which lessons to look at again
        const again = l.test ? [...new Set(res.filter(r => !r.ok).map(r => r.it.step.from))].map(PB.lesson).filter(Boolean) : [];
        const recap = !l.test ? '' : again.length ? againRows(again) : '<p class="muted">Всё с первого раза, блок усвоен.</p>';
        const full = unitDone(u) && !wasDone, left = PB.UNITS.filter(x => !unitDone(x)).length;
        if (full) try { sessionStorage.setItem(NEWKEY, u.n); } catch (e) {}
        const pane = end(h(`<div>${PB.bigKey(u.n, !full)}<h1 class="h1">${full ? 'Новая клавиша' : l.test ? 'Контрольная сдана' : 'Урок пройден'}</h1>${full ? `<p class="muted">Блок «${esc(u.title)}» пройден${l.test ? ', контрольная сдана' : ''}. ${left ? `Осталось ${PB.plural(left, 'клавиша', 'клавиши', 'клавиш')}.` : 'Клавиатура собрана.'}</p>` : ''}<p class="done-n">Верно с первого раза: ${right} из ${tasks.length}</p>${recap}${l.recap ? `<h2 class="h3">Главное</h2><div class="card txt">${l.recap.map(r => `<p>${PB.txt(r)}</p>`).join('')}</div>` : ''}</div>`),
          nx ? `<div class="dockrow two"><div class="side"><a class="btn wide" href="#home">На главную</a></div><div class="main"><a class="btn primary wide" href="#lesson/${nx.id}">Следующий урок</a></div></div>` : mainBtn('#home', 'На главную'));
        PB.motion.land(pane.querySelector('.bigkey .k'), null, 240);
      },
    });
  } };

  V.review = { title: 'Повторение', render(main, arg, ui) {
    // at most two writing tasks at a time: they take longer
    let codes = 0; const keys = PB.dueKeys().filter(k => PB.findStep(k).step.t !== 'write' || codes++ < 2).slice(0, 12);
    if (!keys.length) {
      const soon = Object.keys(PB.S.review).filter(PB.findStep).sort((a, b) => PB.S.review[a].due - PB.S.review[b].due)[0], next = PB.nextLesson(), unit = soon ? PB.findStep(soon).lesson.unit : next ? next.unit : 1;
      ui.bar(`<button class="round" type="button" aria-label="Закрыть">${PB.icon('close')}</button>`, 'Повторение'); ui.el.classList.add('named'); ui.el.querySelector('.bar button').addEventListener('click', () => PB.back());
      const page = h(`<div class="empty">${PB.bigKey(unit)}<h1 class="h1">Пока нечего повторять</h1><p class="muted">${soon ? 'Задания вернутся через 1, 3, 7 и 16 дней, чтобы закрепиться в памяти.' : 'Пройди первый урок, и завтра задания из него вернутся сюда.'}</p></div>`); main.appendChild(page);
      setDock(ui, next ? mainBtn('#lesson/' + next.id, posOf(next) ? 'Продолжить урок' : 'Начать урок') : mainBtn('#home', 'На главную')); ui.place(page); return;
    }
    player(ui, keys.map(PB.reviewItem), {
      title: `Повторение, ${PB.plural(keys.length, 'задание', 'задания', 'заданий')}`, exitQ: 'Закончить повторение? Остальные задания подождут.',
      onStep: (it, ok) => PB.gradeReview(it.key, ok),
      onDone: (res, end) => { PB.markDay(); PB.save(); const r = res.filter(x => x.ok).length, again = [...new Set(res.filter(x => !x.ok).map(x => x.it.lesson))];
        // the key of the unit most of the tasks came from
        const n = {}; res.forEach(x => { const u = x.it.lesson.unit; n[u] = (n[u] || 0) + 1; }); const unit = +Object.keys(n).sort((a, b) => n[b] - n[a])[0];
        const pane = end(h(`<div>${PB.bigKey(unit)}<h1 class="h1">Готово</h1><p class="muted">Верно ${r} из ${res.length}.${r < res.length ? ' Ошибки вернутся завтра.' : ''}</p>${again.length ? againRows(again) : ''}</div>`), mainBtn('#home', 'На главную')); PB.motion.land(pane.querySelector('.bigkey .k'), null, 240); },
    });
  } };

  V.sandbox = { title: 'Песочница', render(main, arg, ui) {
    ui.back('', 'Песочница'); ui.el.classList.add('named');
    const sb = h('<div class="sb"><h1 class="vh">Песочница</h1><div class="sl"></div><div class="sr"></div></div>'), [left, right] = sb.querySelectorAll('.sl, .sr'); main.appendChild(sb);
    setDock(ui, `<div class="dockrow two"><div class="side"><button class="btn wide" type="button" id="clr">${PB.icon('reset')}<span>Очистить</span></button></div><div class="main"><button class="btn primary wide" type="button" id="run">${PB.icon('play')}<span>Запустить</span></button></div></div>`);
    const runB = ui.dock.querySelector('#run'), clr = ui.dock.querySelector('#clr'), M = PB.motion, flow = (f, to) => M.flow(() => [...sb.querySelectorAll('.sl > *, .sr > *')], f, to);
    const run = () => PB.busy(runB, async () => { flow(() => { ed.done(); out.loading(); }, () => [out]); const r = await PB.py.run(ed.get(), inp.get().split('\n').filter((x, i, a) => x !== '' || i < a.length - 1), { echo: true }); ed.mark(r.err && r.err.line); flow(() => out.show(r), () => [ed.bad(), out]); });
    const ed = PB.editor(left, { code: PB.S.sandbox, label: 'Код', rows: 9, flow, onChange: v => { if (v) undo(null); PB.S.sandbox = v; PB.S.sbT = Date.now(); PB.save(); asks(); }, onRun: run });
    // input() reads from this field; it is here only while the program asks for something
    const field = h('<div class="field"><label class="label" for="sbin">Что ввести, по строке на ответ</label></div>'); right.appendChild(field);
    const inp = PB.editor(field, { code: PB.S.sandboxIn, label: 'Ответы для input()', rows: 2, keys: false, id: 'sbin', onChange: v => { PB.S.sandboxIn = v; PB.S.sbT = Date.now(); PB.save(); } });
    inp.el.classList.add('inbox');
    const asks = () => { const no = !/\binput\s*\(/.test(ed.get().replace(/#.*$/gm, '')); if (field.hidden !== no) flow(() => { field.hidden = no; }); };
    const out = PB.outPanel(true); right.appendChild(out);
    // "clear" can be taken back until something new is typed
    let old = null; const undo = v => { old = v; clr.querySelector('span').textContent = v ? 'Вернуть' : 'Очистить'; clr.querySelector('svg').outerHTML = PB.icon(v ? 'undo' : 'reset'); };
    runB.addEventListener('click', run);
    clr.addEventListener('click', () => { const v = old; if (v) { undo(null); ed.put(v); return; } const was = ed.get(); ed.clear(); flow(() => { out.hidden = true; }); if (was.trim()) undo(was); });
    // two devices changed the program while they were apart: the newer one is open, the other one is a tap away
    const alt = h('<p class="muted alt" hidden>На другом устройстве была другая программа. <button class="link" type="button" id="swap">Открыть её</button> <button class="link" type="button" id="noalt">Убрать</button></p>'); left.appendChild(alt);
    const fill = () => {
      for (const [e, v] of [[ed, PB.S.sandbox], [inp, PB.S.sandboxIn]]) if (e.get() !== (v || '')) { const at = e.ta.selectionStart; e.set(v || ''); e.ta.selectionStart = e.ta.selectionEnd = at; }
      alt.hidden = !PB.S.sbAlt; asks();
    };
    alt.querySelector('#swap').addEventListener('click', () => { const S = PB.S, o = S.sbAlt; S.sbAlt = { sandbox: S.sandbox, sandboxIn: S.sandboxIn }; S.sandbox = o.sandbox; S.sandboxIn = o.sandboxIn; S.sbT = Date.now(); PB.save(); fill(); out.hidden = true; });
    alt.querySelector('#noalt').addEventListener('click', () => { PB.S.sbAlt = null; PB.S.sbT = Date.now(); PB.save(); fill(); });
    PB.onpulled = fill; fill(); ui.place(left);
  } };

  V.menu = { title: 'Настройки', render(main, arg, ui) {
    ui.back('', 'Настройки');
    main.appendChild(h(`<div><h1 class="h1">Настройки</h1><ul class="rows">
      <li><a href="#sync"><span class="ic">${PB.icon('cloud')}</span><span>Синхронизация</span><em>${!PB.sync.on() ? 'выкл.' : PB.sync.state === 'error' ? 'не работает' : 'вкл.'}</em>${chev}</a></li>
      <li><a href="#about"><span class="ic">${PB.icon('info')}</span><span>Как это работает</span>${chev}</a></li></ul>
      <div class="danger"><button class="link" type="button" id="reset">Начать заново</button><p class="muted">Сотрёт все пройденные уроки и повторения${PB.sync.on() ? ' на всех устройствах' : ''}.</p></div></div>`));
    main.querySelector('#reset').addEventListener('click', () => PB.ask(ui, { text: `Стереть все уроки и повторения${PB.sync.on() ? ' на всех устройствах' : ''}? Вернуть их не получится.`, stay: 'Оставить', leave: 'Стереть', bad: true }, () => {
      const keep = { sandbox: PB.S.sandbox, sandboxIn: PB.S.sandboxIn, sbT: PB.S.sbT };
      // the epoch makes the other synced devices start over too; without sync only this device does
      localStorage.setItem('pebble.v1', JSON.stringify(PB.sync.on() ? { ...keep, epoch: Date.now() } : { ...keep, epoch: PB.S.epoch })); PB.markReset(); localStorage.removeItem(POS);
      if (!PB.sync.on()) location.hash = '#home'; location.reload();
    }));
  } };

  V.about = { title: 'Как это работает', render(main, arg, ui) {
    ui.back('', 'Как это работает');
    main.appendChild(h(`<div><h1 class="h1">Как это работает</h1><ul class="rows facts">
      <li><b>Сначала читаешь, потом пишешь</b><p>Разбираешь пример, угадываешь вывод, собираешь программу из строк, чинишь ошибку и только потом пишешь сам. В конце блока контрольная.</p></li>
      <li><b>Ошибки объясняются</b><p>Если программа сломалась, Pebble покажет строку и скажет по-русски, что не так.</p></li>
      <li><b>Задания возвращаются</b><p>Через 1, 3, 7 и 16 дней, чтобы не забылось.</p></li>
      <li><b>Python настоящий</b><p>Код работает прямо на твоём устройстве. Интернет нужен только при первом запуске.</p></li></ul></div>`));
  } };
  V.sync = { title: 'Синхронизация', render(main, arg, ui) {
    const Y = PB.sync; let typed = ''; ui.back('', 'Синхронизация'); if (!Y.on()) Y.error = ''; // a key that didn't work stays in the field until the screen is left
    const draw = () => {
      main.innerHTML = '';
      const box = h('<div><h1 class="h1">Синхронизация</h1></div>'); main.appendChild(box);
      if (Y.on()) {
        const when = Y.last ? new Date(Y.last).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'ещё не было';
        const st = { busy: 'Синхронизирую…', offline: 'Нет связи с GitHub. Прогресс сохранён здесь и отправится, когда появится интернет.', error: Y.error === 'token' ? 'GitHub не принял ключ: он истёк или удалён. Прогресс сохранён на этом устройстве.' : 'У ключа нет права «gist». Прогресс сохранён на этом устройстве.' }[Y.state] || '';
        const broken = Y.state === 'error';
        const c = h(`<div class="card stack"><p class="sync-on"><span class="dot-ok${broken ? ' off' : ''}"></span><b>${broken ? 'Не работает.</b>' : 'Включена.</b> Уроки, повторение и песочница одинаковые на всех твоих устройствах.'}</p><p class="muted">Последний раз: ${esc(when)}</p>${st ? `<p class="${broken ? 'fb no' : 'muted'}">${esc(st)}</p>` : ''}${broken ? '<button class="btn primary wide" type="button" id="renew"><span>Подключить новый ключ</span></button>' : `<button class="btn primary wide" type="button" id="now">${PB.icon('review')}<span>Синхронизировать</span></button>`}</div>`);
        box.appendChild(c); box.appendChild(h('<div class="danger"><button class="link" type="button" id="off">Отключить</button><p class="muted">Прогресс останется и здесь, и на GitHub.</p></div>'));
        if (broken) c.querySelector('#renew').addEventListener('click', () => { Y.disconnect(); draw(); main.scrollTop = 0; });
        else c.querySelector('#now').addEventListener('click', e => PB.busy(e.currentTarget, () => Y.now()));
        box.querySelector('#off').addEventListener('click', () => { Y.disconnect(); draw(); });
        return;
      }
      const c = h(`<div class="stack"><p class="muted lead-p">Прогресс будет одинаковым на телефоне и компьютере. Он хранится в твоём закрытом хранилище на GitHub.</p>
        <ol class="rows facts steps-ol">
          <li><p>Открой <a class="link" href="https://github.com/settings/tokens/new?scopes=gist&description=Pebble" target="_blank" rel="noopener">страницу нового ключа</a> и войди в GitHub.</p></li>
          <li><p>В поле <b translate="no">Expiration</b> выбери <b translate="no">No expiration</b>. Галочка <b translate="no">gist</b> уже стоит.</p></li>
          <li><p>Нажми <b translate="no">Generate token</b> внизу и скопируй ключ. Он начинается с <code>ghp_</code>.</p></li>
          <li><p>Вставь его сюда. На втором устройстве нужен тот же ключ, поэтому сохрани его в заметках.</p></li>
        </ol>
        <div class="field"><label class="label" for="tok">Ключ GitHub</label><input id="tok" name="github-key" class="tok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ghp_…"></div>
        <button class="btn primary wide" type="button" id="go"><span>Подключить</span></button>
        <p class="muted small">Ключ остаётся в этом браузере и открывает только gist, а не весь GitHub.</p></div>`);
      box.appendChild(c);
      if (Y.error) c.querySelector('#go').before(h(`<div class="fb no" id="tokerr" role="alert"><b>Не получилось</b><p>${Y.error === 'token' ? 'GitHub не узнал ключ. Проверь, что он скопирован целиком.' : Y.error === 'scope' ? 'У ключа нет галочки gist. Сделай новый ключ по ссылке выше.' : 'Нет связи с GitHub. Проверь интернет.'}</p></div>`));
      const go = c.querySelector('#go'), inp = c.querySelector('#tok'); inp.value = typed;
      if (Y.error) { inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'tokerr'); }
      const connect = () => { const t = typed = inp.value.trim(); if (!t) return inp.focus(); PB.busy(go, async () => { await Y.connect(t); draw(); if (Y.on()) return; if (matchMedia('(pointer: fine)').matches) main.querySelector('#tok').focus({ preventScroll: true }); main.querySelector('#go').scrollIntoView({ block: 'nearest' }); }); };
      go.addEventListener('click', connect);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') connect(); });
    };
    Y.onchange = () => { if (PB.route().v === 'sync' && Y.state !== 'busy') draw(); };
    draw();
  } };
})(window.PB = window.PB || {});
