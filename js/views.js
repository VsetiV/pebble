/* Pebble: screens — home path, lesson player, sandbox, review, menu, about */
(function (PB) {
  const h = PB.h, esc = PB.esc, V = PB.views;
  const unitOf = l => PB.UNITS.find(u => u.n === l.unit);
  const unitDone = u => PB.LESSONS.filter(l => l.unit === u.n).every(l => PB.S.done[l.id]);
  PB.plural = (n, one, few, many) => { const d = n % 10, h2 = n % 100; return `${n} ${d === 1 && h2 !== 11 ? one : d > 1 && d < 5 && (h2 < 12 || h2 > 14) ? few : many}`; };
  const COLORS = ['coral', 'peach', 'sage', 'sand', 'chalk', 'ink'];
  const stoneSvg = (u, cls = 'stone') => `<svg class="${cls}" viewBox="0 0 64 52" aria-hidden="true">${PB.stone(4, 6, 56, 40, u.color || COLORS[(u.n - 1) % COLORS.length], { speck: u.color === 'chalk' })}</svg>`;

  // Player: run a list of {lesson, step, i} items; onDone(results)
  function player(main, items, { title, onClose, onStep, onDone, exitQ }) {
    let k = 0; const results = [];
    const top = h(`<div class="lbar"><button class="round" type="button" aria-label="Закрыть">${PB.icon('close')}</button><div class="track" role="progressbar" aria-label="Прогресс" aria-valuemin="0" aria-valuemax="${items.length}"><i style="transform:scaleX(0)"></i></div></div>`);
    main.appendChild(top);
    if (title) main.appendChild(h(`<p class="label ltitle">${esc(title)}</p>`));
    const host = h('<div></div>'), act = h('<div class="actions"><button class="btn primary wide" type="button"></button></div>');
    main.appendChild(host); main.appendChild(act);
    const btn = act.querySelector('button'); let handler = null;
    btn.addEventListener('click', () => handler && handler());
    // leaving midway loses the lesson, so ask inline (no system dialog)
    const conf = h(`<div class="confirm" role="alertdialog" aria-label="Выйти?" hidden><p>${esc(exitQ || 'Выйти? Урок придётся начать сначала.')}</p><div class="btnrow"><button class="btn primary" type="button">Остаться</button><button class="btn" type="button">Выйти</button></div></div>`);
    top.after(conf);
    const [stay, leave] = conf.querySelectorAll('button');
    stay.addEventListener('click', () => { conf.hidden = true; });
    leave.addEventListener('click', onClose);
    top.querySelector('button').addEventListener('click', () => { if (k > 0 && k < items.length) { conf.hidden = false; stay.focus(); } else onClose(); });
    // Enter presses the main button when the cursor is not in the code editor
    const onKey = e => {
      if (!document.body.contains(act)) return document.removeEventListener('keydown', onKey);
      const t = e.target; if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.shiftKey || t.closest('textarea, input, button, a, summary')) return;
      if (!btn.disabled && handler) { e.preventDefault(); btn.click(); }
    };
    document.addEventListener('keydown', onKey);
    const bar = top.querySelector('.track i'), pb = top.querySelector('.track');
    function show() {
      bar.style.transform = `scaleX(${k / items.length})`; pb.setAttribute('aria-valuenow', k);
      if (k >= items.length) return onDone(results);
      host.innerHTML = ''; const card = h('<section class="step card"></section>'); host.appendChild(card);
      const it = items[k];
      const ctx = {
        test: !!it.lesson.test && !it.key,
        btn: (label, fn, primary = true, disabled = false) => { btn.textContent = label; handler = fn; btn.disabled = !!disabled || !fn; btn.className = 'btn wide' + (primary ? ' primary' : ''); },
        emph: () => btn.classList.add('primary'),
        complete: (ok, o = {}) => { results.push({ it, ok }); onStep && onStep(it, ok); ctx.btn(k + 1 >= items.length ? 'Готово' : 'Дальше', () => { k++; show(); window.scrollTo({ top: 0 }); }, !o.quiet); if (it.step.t !== 'learn') requestAnimationFrame(() => act.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); },
      };
      PB.steps[it.step.t](card, it.step, ctx);
    }
    show();
  }

  V.home = { title: '', render(main) {
    const next = PB.nextLesson(), doneN = Object.keys(PB.S.done).length, total = PB.LESSONS.length;
    const finishedUnits = PB.UNITS.filter(unitDone).length, due = PB.dueKeys().length;
    main.appendChild(h(`<div class="hero"><h1 class="h1">${doneN ? 'Продолжаем<br><b>Python</b>' : 'Python<br><b>с нуля</b>'}</h1>${PB.stack(Math.max(3, finishedUnits + 1))}</div>`));
    if (next) {
      const u = unitOf(next);
      main.appendChild(h(`<a class="card cont" href="#lesson/${next.id}"><span class="label">Блок ${u.n} · ${esc(u.title)}</span><h2 class="h2">${esc(next.title)}</h2><div class="meta"><span>${PB.plural(next.steps.length, 'шаг', 'шага', 'шагов')}</span><span>≈ ${next.minutes || 10} мин</span></div><div class="track" aria-hidden="true"><i style="transform:scaleX(${doneN / total})"></i></div><div class="btn primary wide" style="margin-top:20px">${doneN ? 'Продолжить' : 'Начать первый урок'}</div></a>`));
    } else main.appendChild(h(`<div class="card"><h2 class="h2">Все ${total} уроков пройдены</h2><p class="muted" style="margin-top:6px">Повторяй и пиши свои программы в песочнице.</p></div>`));
    main.appendChild(h(`<div class="tiles"><a class="tile" href="#sandbox"><span class="ic">${PB.icon('code')}</span><span>Песочница<small>свой код</small></span></a><a class="tile" href="#review"><span class="ic">${PB.icon('review')}</span><span>Повторение${due ? `<span class="badge">${due}</span>` : ''}<small>${due ? 'пора освежить' : 'пока нечего'}</small></span></a></div>`));
    main.appendChild(h(`<h2 class="h2" style="margin-bottom:6px">Путь</h2>`));
    const ul = h('<ul class="path"></ul>');
    PB.UNITS.forEach(u => {
      const ls = PB.LESSONS.filter(l => l.unit === u.n), d = ls.filter(l => PB.S.done[l.id]).length;
      const open = next && next.unit === u.n;
      const li = h(`<li class="unit"><details${open ? ' open' : ''}><summary>${stoneSvg(u)}<span><h3>${u.n}. ${esc(u.title)}</h3><span class="sub">${d} из ${ls.length}${u.sub ? ' · ' + esc(u.sub) : ''}</span></span>${PB.icon('chev').replace('<svg', '<svg class="chev"')}</summary><ul class="lessons">${ls.map(l => `<li class="${PB.S.done[l.id] ? 'done' : next && next.id === l.id ? 'now' : ''}"><a href="#lesson/${l.id}"><span class="dot"></span><span>${esc(l.title)}</span></a></li>`).join('')}</ul></details></li>`);
      ul.appendChild(li);
    });
    main.appendChild(ul);
  } };

  V.lesson = { title: 'Урок', wide: true, render(main, id) {
    const l = PB.lesson(id); if (!l) return PB.go('#home');
    const u = unitOf(l);
    player(main, l.steps.map((step, i) => ({ lesson: l, step, i })), {
      title: `${u.n}. ${u.title} · ${l.title}`,
      onClose: () => PB.go('#home'),
      onStep: (it, ok) => { if (PB.inReview(it.step)) PB.addReview(PB.stepKey(l, it.step, it.i)); },
      onDone: res => {
        const wasDone = !!PB.S.done[l.id];
        PB.S.done[l.id] = PB.S.done[l.id] || Date.now(); PB.markDay(); PB.save();
        const right = res.filter(r => r.ok).length, nx = PB.nextLesson();
        // after a test: which lessons to look at again
        const again = l.test ? [...new Set(res.filter(r => !r.ok).map(r => r.it.step.from))].map(PB.lesson).filter(Boolean) : [];
        const recap = !l.test ? '' : `<div class="card txt" style="text-align:left"><p class="label" style="margin-bottom:6px">${again.length ? 'Стоит повторить' : 'Всё с первого раза'}</p>${again.length ? again.map(x => `<p><a href="#lesson/${x.id}">${esc(x.title)}</a></p>`).join('') : '<p>Блок усвоен, можно идти дальше.</p>'}</div>`;
        const fin = PB.UNITS.filter(unitDone).length;
        main.innerHTML = '';
        main.appendChild(h(`<div class="empty stack">${PB.stack(Math.max(1, fin + (wasDone ? 1 : 1))).replace('class="pebbles"', 'class="pebbles drop"')}<h1 class="h1"><b>${l.test ? 'Контрольная сдана' : 'Урок пройден'}</b></h1><p class="done-n">Выполнено ${res.length} из ${res.length}</p><p class="muted">${esc(l.title)} · с первого раза ${right}</p>${recap}${l.recap ? `<div class="card txt" style="text-align:left"><p class="label" style="margin-bottom:6px">Главное</p>${l.recap.map(r => `<p>${PB.txt(r)}</p>`).join('')}</div>` : ''}<div class="stack">${nx ? `<a class="btn primary wide" href="#lesson/${nx.id}">Дальше: ${esc(nx.title)}</a>` : ''}<a class="btn wide" href="#home">На главную</a></div></div>`));
      },
    });
  } };

  V.review = { title: 'Повторение', wide: true, render(main) {
    // at most two writing tasks at a time: they take longer
    let codes = 0; const keys = PB.dueKeys().filter(k => PB.findStep(k).step.t !== 'write' || codes++ < 2).slice(0, 12);
    if (!keys.length) {
      const all = Object.keys(PB.S.review).length;
      main.appendChild(h(`<div class="empty stack">${PB.stack(2)}<h1 class="h1"><b>Пока нечего</b><br>повторять</h1><p class="muted">${all ? 'Всё свежее. Задания вернутся через 1, 3, 7 и 16 дней, чтобы закрепиться в памяти.' : 'Пройди первый урок — задания из него вернутся сюда завтра.'}</p><a class="btn wide" href="#home">На главную</a></div>`));
      return;
    }
    player(main, keys.map(PB.reviewItem), {
      title: `Повторение · ${keys.length}`,
      onClose: () => PB.go('#home'), exitQ: 'Закончить повторение? Остальные задания подождут.',
      onStep: (it, ok) => PB.gradeReview(it.key, ok),
      onDone: res => { PB.markDay(); PB.save(); main.innerHTML = ''; main.appendChild(h(`<div class="empty stack">${PB.stack(3).replace('class="pebbles"', 'class="pebbles drop"')}<h1 class="h1"><b>Готово</b></h1><p class="muted">Верно ${res.filter(r => r.ok).length} из ${res.length}. Ошибки вернутся завтра.</p><a class="btn primary wide" href="#home">На главную</a></div>`)); },
    });
  } };

  V.sandbox = { title: 'Песочница', wide: true, render(main) {
    main.appendChild(h(`<div style="margin:6px 0 18px"><h1 class="h1"><b>Песочница</b></h1><p class="muted" style="margin-top:6px">Пиши любой код и запускай. Он сохраняется сам.</p></div>`));
    const sb = h('<div class="sb"></div>'), left = h('<div></div>'), right = h('<div></div>');
    sb.appendChild(left); sb.appendChild(right); main.appendChild(sb);
    const run = () => PB.busy(row.querySelector('#run'), async () => { out.loading(); const code = ed.get(); out.show(await PB.py.run(code, inp.get().split('\n').filter((x, i, a) => x !== '' || i < a.length - 1), { echo: true }), code); });
    const ed = PB.editor(left, { code: PB.S.sandbox, label: 'Код', rows: 10, onChange: v => { PB.S.sandbox = v; PB.S.sbT = Date.now(); PB.save(); }, onRun: run });
    const row = h(`<div class="btnrow" style="margin-top:8px"><button class="btn primary" type="button" id="run">${PB.icon('play')}<span>Запустить</span></button><button class="btn" type="button" id="clr">${PB.icon('reset')}<span>Очистить</span></button></div>`);
    left.appendChild(row);
    right.appendChild(h('<div class="label" style="margin:0 0 6px 4px">Ввод — каждая строка отвечает на один input()</div>'));
    const inp = PB.editor(right, { code: PB.S.sandboxIn, label: 'Ввод для input()', rows: 2, keys: false, onChange: v => { PB.S.sandboxIn = v; PB.S.sbT = Date.now(); PB.save(); } });
    inp.el.classList.add('inbox');
    const out = PB.outPanel(); right.appendChild(out);
    row.querySelector('#run').addEventListener('click', run);
    row.querySelector('#clr').addEventListener('click', () => { ed.clear(); out.show({ out: '' }); });
    // two devices changed the program while they were apart: the newer one is open, the other one is a tap away
    const alt = h(`<p class="muted" style="margin:10px 4px 0" hidden>На другом устройстве была другая программа. <button class="link" type="button" id="swap">Открыть её</button> · <button class="link" type="button" id="noalt">Убрать</button></p>`); row.after(alt);
    const fill = () => {
      for (const [e, v] of [[ed, PB.S.sandbox], [inp, PB.S.sandboxIn]]) if (e.get() !== (v || '')) { const at = e.ta.selectionStart; e.set(v || ''); e.ta.selectionStart = e.ta.selectionEnd = at; }
      alt.hidden = !PB.S.sbAlt;
    };
    alt.querySelector('#swap').addEventListener('click', () => { const S = PB.S, o = S.sbAlt; S.sbAlt = { sandbox: S.sandbox, sandboxIn: S.sandboxIn }; S.sandbox = o.sandbox; S.sandboxIn = o.sandboxIn; S.sbT = Date.now(); PB.save(); fill(); out.show({ out: '' }); });
    alt.querySelector('#noalt').addEventListener('click', () => { PB.S.sbAlt = null; PB.S.sbT = Date.now(); PB.save(); fill(); });
    PB.onpulled = fill; fill();
  } };

  V.menu = { title: 'Меню', render(main) {
    main.appendChild(h(`<h1 class="h1" style="margin:6px 0 16px"><b>Меню</b></h1>`));
    main.appendChild(h(`<div class="card"><ul class="list">
      <li><a href="#home"><span class="ic">${PB.icon('home')}</span>Путь и уроки</a></li>
      <li><a href="#sandbox"><span class="ic">${PB.icon('code')}</span>Песочница</a></li>
      <li><a href="#review"><span class="ic">${PB.icon('review')}</span>Повторение</a></li>
      <li><a href="#sync"><span class="ic">${PB.icon('review')}</span>Синхронизация<small class="list-note">${PB.sync.on() ? 'включена' : 'выключена'}</small></a></li>
      <li><a href="#about"><span class="ic">${PB.icon('info')}</span>Как это работает</a></li></ul></div>`));
    main.appendChild(h(`<div class="danger"><button class="link" type="button" id="reset">Начать заново</button><p class="muted">Сотрёт все пройденные уроки и повторения${PB.sync.on() ? ' на всех устройствах' : ''}.</p></div>`));
    let tm;
    main.querySelector('#reset').addEventListener('click', e => {
      const b = e.currentTarget;
      if (b.dataset.armed) {
        const keep = { sandbox: PB.S.sandbox, sandboxIn: PB.S.sandboxIn, sbT: PB.S.sbT };
        // the epoch makes the other synced devices start over too; without sync only this device does
        localStorage.setItem('pebble.v1', JSON.stringify(PB.sync.on() ? { ...keep, epoch: Date.now() } : { ...keep, epoch: PB.S.epoch })); PB.markReset();
        if (PB.sync.on()) { location.reload(); return; }
        location.hash = '#home'; location.reload(); return;
      }
      b.dataset.armed = '1'; b.textContent = 'Удалить весь прогресс? Нажми ещё раз';
      clearTimeout(tm); tm = setTimeout(() => { delete b.dataset.armed; b.textContent = 'Начать заново'; }, 5000);
    });
  } };

  V.about = { title: 'Как это работает', render(main) {
    main.appendChild(h(`<div class="stack"><h1 class="h1" style="margin-top:6px"><b>Как это</b><br>работает</h1>
      <div class="card txt"><p><b>Сначала читаешь, потом пишешь.</b> В каждом уроке ты разбираешь пример, угадываешь, что он выведет, собираешь программу из готовых строк, чинишь чужую ошибку и только потом пишешь сам. В конце каждого блока контрольная без подсказок.</p>
      <p><b>Ошибки — это нормально.</b> Если программа сломалась, Pebble объяснит по-русски, что случилось, и покажет строку.</p>
      <p><b>Задания возвращаются.</b> То, что ты решил, вернётся через 1, 3, 7 и 16 дней, чтобы не забылось. Задания на написание кода вернутся с другими данными.</p>
      <p><b>Python настоящий.</b> Код работает прямо на телефоне или компьютере. Интернет нужен только при первом запуске.</p></div>
      <a class="btn wide" href="#home">На главную</a></div>`));
  } };
  V.sync = { title: 'Синхронизация', render(main) {
    const Y = PB.sync;
    const draw = () => {
      main.innerHTML = '';
      main.appendChild(h(`<h1 class="h1" style="margin:6px 0 16px"><b>Синхро</b>низация</h1>`));
      if (Y.on()) {
        const when = Y.last ? new Date(Y.last).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'ещё не было';
        const st = { busy: 'Синхронизирую…', offline: 'Нет связи с GitHub. Прогресс сохранён здесь и отправится, когда появится интернет.', error: Y.error === 'token' ? 'GitHub не принял ключ: он истёк или удалён. Отключи и подключи новый.' : 'У ключа нет права «gist». Сделай новый ключ по шагам ниже.' }[Y.state] || '';
        const c = h(`<div class="card stack"><p class="sync-on"><span class="dot-ok"></span><b>Включена.</b> Уроки, повторение и песочница сохраняются в твоём закрытом хранилище на GitHub.</p><p class="muted">Последний раз: ${esc(when)}</p>${st ? `<p class="${Y.state === 'error' ? 'fb no' : 'muted'}">${esc(st)}</p>` : ''}<div class="btnrow"><button class="btn primary" type="button" id="now">${PB.icon('review')}<span>Синхронизировать</span></button><button class="btn" type="button" id="off"><span>Отключить</span></button></div></div>`);
        main.appendChild(c);
        c.querySelector('#now').addEventListener('click', e => PB.busy(e.currentTarget, () => Y.now()));
        c.querySelector('#off').addEventListener('click', () => { Y.disconnect(); draw(); });
        main.appendChild(h(`<p class="muted" style="margin:16px 4px 0">Отключение ничего не удаляет: прогресс остаётся и здесь, и на GitHub.</p>`));
        return;
      }
      const c = h(`<div class="card txt stack"><p>Чтобы прогресс был одинаковым на компьютере и телефоне, Pebble хранит его в твоём <b>закрытом</b> хранилище на GitHub. Ключ нужен один раз на каждом устройстве.</p>
        <ol class="steps-ol">
          <li>Открой <a class="link" href="https://github.com/settings/tokens/new?scopes=gist&description=Pebble" target="_blank" rel="noopener">страницу нового ключа на GitHub</a> и войди, если попросит.</li>
          <li>В поле <b>Expiration</b> выбери <b>No expiration</b>. Галочка <b>gist</b> уже стоит, больше ничего не отмечай.</li>
          <li>Нажми зелёную кнопку <b>Generate token</b> внизу и скопируй ключ (начинается с <code>ghp_</code>).</li>
          <li>Вставь его сюда. На втором устройстве вставь тот же ключ, так что сохрани его в заметках.</li>
        </ol>
        <label class="label" for="tok">Ключ GitHub</label>
        <input id="tok" class="tok well" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ghp_…">
        <button class="btn primary wide" type="button" id="go"><span>Подключить</span></button>
        <p class="muted small">Ключ хранится только в этом браузере и даёт доступ лишь к заметкам-хранилищам (gist), не к остальному GitHub.</p></div>`);
      main.appendChild(c);
      if (Y.error) c.querySelector('#go').before(h(`<div class="fb no"><b>Не получилось</b>${Y.error === 'token' ? 'GitHub не узнал ключ. Проверь, что он скопирован целиком.' : Y.error === 'scope' ? 'У ключа нет галочки gist. Сделай новый ключ по ссылке выше.' : 'Нет связи с GitHub. Проверь интернет.'}</div>`));
      const go = c.querySelector('#go'), inp = c.querySelector('#tok');
      const connect = () => { const t = inp.value.trim(); if (!t) return inp.focus(); PB.busy(go, async () => { await Y.connect(t); draw(); }); };
      go.addEventListener('click', connect);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') connect(); });
    };
    Y.onchange = () => { if (PB.route().v === 'sync' && Y.state !== 'busy') draw(); };
    draw();
  } };
})(window.PB = window.PB || {});
