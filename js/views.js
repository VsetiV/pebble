/* Pebble: screens — home path, lesson player, sandbox, review, menu, about */
(function (PB) {
  const h = PB.h, esc = PB.esc, V = PB.views;
  const unitOf = l => PB.UNITS.find(u => u.n === l.unit);
  const unitDone = u => PB.LESSONS.filter(l => l.unit === u.n).every(l => PB.S.done[l.id]);
  const COLORS = ['coral', 'peach', 'sage', 'sand', 'chalk', 'ink'];
  const stoneSvg = (u, cls = 'stone') => `<svg class="${cls}" viewBox="0 0 64 52" aria-hidden="true">${PB.stone(4, 6, 56, 40, u.color || COLORS[(u.n - 1) % COLORS.length], { speck: u.color === 'chalk' })}</svg>`;

  // Player: run a list of {lesson, step, i} items; onDone(results)
  function player(main, items, { title, onClose, onStep, onDone }) {
    let k = 0; const results = [];
    const top = h(`<div class="lbar"><button class="round" type="button" aria-label="Закрыть">${PB.icon('close')}</button><div class="track" role="progressbar" aria-label="Прогресс" aria-valuemin="0" aria-valuemax="${items.length}"><i style="transform:scaleX(0)"></i></div></div>`);
    main.appendChild(top);
    if (title) main.appendChild(h(`<p class="label" style="margin:-6px 0 14px 4px">${esc(title)}</p>`));
    const host = h('<div></div>'), act = h('<div class="actions"><button class="btn primary wide" type="button"></button></div>');
    main.appendChild(host); main.appendChild(act);
    const btn = act.querySelector('button'); let handler = null;
    btn.addEventListener('click', () => handler && handler());
    top.querySelector('button').addEventListener('click', onClose);
    const bar = top.querySelector('.track i'), pb = top.querySelector('.track');
    function show() {
      bar.style.transform = `scaleX(${k / items.length})`; pb.setAttribute('aria-valuenow', k);
      if (k >= items.length) return onDone(results);
      host.innerHTML = ''; const card = h('<section class="step card"></section>'); host.appendChild(card);
      const it = items[k];
      const ctx = {
        btn: (label, fn, primary = true, disabled = false) => { btn.textContent = label; handler = fn; btn.disabled = !!disabled || !fn; btn.className = 'btn wide' + (primary ? ' primary' : ''); },
        complete: ok => { results.push({ it, ok }); onStep && onStep(it, ok); ctx.btn(k + 1 >= items.length ? 'Готово' : 'Дальше', () => { k++; show(); window.scrollTo({ top: 0 }); }, true); if (it.step.t !== 'learn') requestAnimationFrame(() => act.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); },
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
      main.appendChild(h(`<a class="card cont" href="#lesson/${next.id}"><span class="label">Блок ${u.n} · ${esc(u.title)}</span><h2 class="h2">${esc(next.title)}</h2><div class="meta"><span>${next.steps.length} заданий</span><span>≈ ${next.minutes || 10} мин</span></div><div class="track" aria-hidden="true"><i style="transform:scaleX(${doneN / total})"></i></div><div class="btn primary wide" style="margin-top:20px">${doneN ? 'Продолжить' : 'Начать первый урок'}</div></a>`));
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

  V.lesson = { title: 'Урок', render(main, id) {
    const l = PB.lesson(id); if (!l) return PB.go('#home');
    const u = unitOf(l);
    player(main, l.steps.map((step, i) => ({ lesson: l, step, i })), {
      title: `${u.n}. ${u.title} · ${l.title}`,
      onClose: () => PB.go('#home'),
      onStep: (it, ok) => { if (it.step.t === 'predict' || it.step.t === 'parsons') { PB.addReview(`${l.id}:${it.i}`); if (!ok) PB.S.review[`${l.id}:${it.i}`].due = Date.now() + 864e5; } },
      onDone: res => {
        const wasDone = !!PB.S.done[l.id];
        PB.S.done[l.id] = PB.S.done[l.id] || Date.now(); PB.markDay(); PB.save();
        const right = res.filter(r => r.ok).length, nx = PB.nextLesson();
        const fin = PB.UNITS.filter(unitDone).length;
        main.innerHTML = '';
        main.appendChild(h(`<div class="empty stack">${PB.stack(Math.max(1, fin + (wasDone ? 1 : 1))).replace('class="pebbles"', 'class="pebbles drop"')}<h1 class="h1"><b>Урок пройден</b></h1><p class="muted">${esc(l.title)} · с первого раза ${right} из ${res.length}</p>${l.recap ? `<div class="card txt" style="text-align:left"><p class="label" style="margin-bottom:6px">Главное</p>${l.recap.map(r => `<p>${PB.txt(r)}</p>`).join('')}</div>` : ''}<div class="stack">${nx ? `<a class="btn primary wide" href="#lesson/${nx.id}">Дальше: ${esc(nx.title)}</a>` : ''}<a class="btn wide" href="#home">На главную</a></div></div>`));
      },
    });
  } };

  V.review = { title: 'Повторение', render(main) {
    const keys = PB.dueKeys().slice(0, 12);
    if (!keys.length) {
      const all = Object.keys(PB.S.review).length;
      main.appendChild(h(`<div class="empty stack">${PB.stack(2)}<h1 class="h1"><b>Пока нечего</b><br>повторять</h1><p class="muted">${all ? 'Всё свежее. Задания вернутся через 1, 3, 7 и 16 дней, чтобы закрепиться в памяти.' : 'Пройди первый урок — задания из него вернутся сюда завтра.'}</p><a class="btn wide" href="#home">На главную</a></div>`));
      return;
    }
    player(main, keys.map(PB.findStep), {
      title: `Повторение · ${keys.length}`,
      onClose: () => PB.go('#home'),
      onStep: (it, ok) => PB.gradeReview(`${it.lesson.id}:${it.i}`, ok),
      onDone: res => { PB.markDay(); PB.save(); main.innerHTML = ''; main.appendChild(h(`<div class="empty stack">${PB.stack(3).replace('class="pebbles"', 'class="pebbles drop"')}<h1 class="h1"><b>Готово</b></h1><p class="muted">Верно ${res.filter(r => r.ok).length} из ${res.length}. Ошибки вернутся завтра.</p><a class="btn primary wide" href="#home">На главную</a></div>`)); },
    });
  } };

  V.sandbox = { title: 'Песочница', wide: true, render(main) {
    main.appendChild(h(`<div style="margin:6px 0 18px"><h1 class="h1"><b>Песочница</b></h1><p class="muted" style="margin-top:6px">Пиши любой код и запускай. Он сохраняется сам.</p></div>`));
    const sb = h('<div class="sb"></div>'), left = h('<div></div>'), right = h('<div></div>');
    sb.appendChild(left); sb.appendChild(right); main.appendChild(sb);
    const run = async () => { out.loading(); out.show(await PB.py.run(ed.get(), inp.get().split('\n').filter((x, i, a) => x !== '' || i < a.length - 1), { echo: true })); };
    const ed = PB.editor(left, { code: PB.S.sandbox, label: 'Код', rows: 10, onChange: v => { PB.S.sandbox = v; PB.save(); }, onRun: run });
    const row = h(`<div class="btnrow" style="margin-top:8px"><button class="btn primary" type="button" id="run">${PB.icon('play')}<span>Запустить</span></button><button class="btn" type="button" id="clr">${PB.icon('reset')}<span>Очистить</span></button></div>`);
    left.appendChild(row);
    right.appendChild(h('<div class="label" style="margin:0 0 6px 4px">Ввод — каждая строка отвечает на один input()</div>'));
    const inp = PB.editor(right, { code: PB.S.sandboxIn, label: 'Ввод для input()', rows: 2, keys: false, onChange: v => { PB.S.sandboxIn = v; PB.save(); } });
    inp.el.classList.add('inbox');
    const out = PB.outPanel(); right.appendChild(out);
    row.querySelector('#run').addEventListener('click', run);
    row.querySelector('#clr').addEventListener('click', () => { ed.set(''); PB.S.sandbox = ''; PB.save(); out.show({ out: '' }); ed.ta.focus(); });
  } };

  V.menu = { title: 'Меню', render(main) {
    main.appendChild(h(`<h1 class="h1" style="margin:6px 0 16px"><b>Меню</b></h1>`));
    main.appendChild(h(`<div class="card"><ul class="list">
      <li><a href="#home"><span class="ic">${PB.icon('home')}</span>Путь и уроки</a></li>
      <li><a href="#sandbox"><span class="ic">${PB.icon('code')}</span>Песочница</a></li>
      <li><a href="#review"><span class="ic">${PB.icon('review')}</span>Повторение</a></li>
      <li><a href="#about"><span class="ic">${PB.icon('info')}</span>Как это работает</a></li>
      <li><button type="button" id="reset"><span class="ic">${PB.icon('reset')}</span>Начать заново</button></li></ul></div>`));
    main.querySelector('#reset').addEventListener('click', e => {
      const b = e.currentTarget;
      if (b.dataset.armed) { localStorage.removeItem('pebble.v1'); location.hash = '#home'; location.reload(); return; }
      b.dataset.armed = '1'; b.lastChild.textContent = 'Нажми ещё раз: весь прогресс сотрётся';
    });
  } };

  V.about = { title: 'Как это работает', render(main) {
    main.appendChild(h(`<div class="stack"><h1 class="h1" style="margin-top:6px"><b>Как это</b><br>работает</h1>
      <div class="card txt"><p><b>Сначала читаешь код, потом пишешь.</b> Каждый урок идёт по шагам: разбор примера → угадай, что выведет → собери программу из строк → найди ошибку → напиши сам. Так учат новичков в школах Англии (метод PRIMM): угадывание заставляет думать, а не копировать.</p>
      <p><b>Собирать из строк</b> — это задачи Парсонса. Они учат не хуже письма с нуля, но в два раза быстрее, и их удобно решать на телефоне.</p>
      <p><b>Ошибки — это нормально.</b> Программисты видят их каждый день. Pebble переводит сообщение Python на русский и показывает строку.</p>
      <p><b>Повторение.</b> Задания возвращаются через 1, 3, 7 и 16 дней — так знания держатся дольше.</p>
      <p><b>Настоящий Python.</b> Код выполняется прямо на устройстве (Pyodide, Python 3.14). Для первого запуска нужен интернет, потом можно без него.</p></div>
      <a class="btn wide" href="#home">На главную</a></div>`));
  } };
})(window.PB = window.PB || {});
