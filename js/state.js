/* Pebble: saved state in localStorage 'pebble.v1' and spaced review (Leitner 1/3/7/16 days) */
(function (PB) {
  const KEY = 'pebble.v1';
  const fresh = () => ({ v: 1, done: {}, best: {}, review: {}, sandbox: 'name = input("Как тебя зовут? ")\nprint("Привет,", name)\n', sandboxIn: 'Аня', days: {} });
  try { PB.S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { PB.S = fresh(); }
  PB.saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(PB.S)); } catch (e) {} };
  // Another tab (or a window woken up after a while) may have saved newer progress: take it in before the next save here.
  // "Start over" writes the RESET mark, then the saved state is taken as it is, without merging the old progress back.
  const RESET = 'pebble.reset', read = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  let seenReset = read(RESET);
  PB.markReset = () => { try { localStorage.setItem(RESET, String(Date.now())); } catch (e) {} };
  // returns true when something has changed
  PB.reload = () => {
    let saved = {}; try { saved = JSON.parse(read(KEY) || '{}'); } catch (e) {}
    const before = JSON.stringify(PB.S), r = read(RESET);
    PB.S = r !== seenReset ? Object.assign(fresh(), saved) : PB.mergeState(PB.S, Object.assign({}, PB.S, saved)); seenReset = r;
    return JSON.stringify(PB.S) !== before;
  };
  PB.save = () => { PB.saveLocal(); if (PB.sync) PB.sync.soon(); };
  const BOXES = [1, 3, 7, 16];
  PB.BOXES = BOXES;
  // midnight at the start of the local day n days after now: a lesson done at 21:00 comes back the next morning
  const dayStart = (now, n) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); };
  PB.today = (now = Date.now()) => { const d = new Date(now), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  PB.markDay = () => { const d = PB.today(); PB.S.days[d] = (PB.S.days[d] || 0) + 1; };
  // Put an item in review (first success in a lesson) — due tomorrow
  PB.addReview = (key, now = Date.now()) => { if (!PB.S.review[key]) PB.S.review[key] = { box: 0, due: dayStart(now, BOXES[0]), t: now }; };
  // Grade a review answer
  PB.gradeReview = (key, ok, now = Date.now()) => {
    const r = PB.S.review[key] || { box: 0, due: now };
    r.box = ok ? Math.min(r.box + 1, BOXES.length - 1) : 0;
    r.due = dayStart(now, BOXES[r.box]); r.t = now;
    PB.S.review[key] = r; PB.save(); return r;
  };
  PB.dueKeys = (now = Date.now()) => Object.keys(PB.S.review).filter(k => PB.S.review[k].due <= now && PB.findStep(k)).sort((a, b) => PB.S.review[a].due - PB.S.review[b].due);
  // A step's review key is "<lesson id>:<k>". k is written in the lesson data and never changes, so steps can be added,
  // reordered or moved to another lesson (then k is the full old key) without losing the user's reviews.
  PB.stepKey = (l, s, i) => { const k = s.k == null ? i : s.k; return String(k).includes(':') ? k : `${l.id}:${k}`; };
  PB.inReview = s => s.t === 'predict' || s.t === 'parsons' || !!s.rev;
  let index = null;
  PB.findStep = key => {
    if (!index) { index = {}; (PB.LESSONS || []).forEach(l => l.steps.forEach((step, i) => { index[PB.stepKey(l, step, i)] = { lesson: l, step, i }; })); }
    return index[key] || null;
  };
  // In review a writing task comes with other data (step.rev), so the answer can't be recalled by heart
  PB.reviewItem = key => { const f = PB.findStep(key); return f && { ...f, key, step: f.step.rev ? { ...f.step, ...f.step.rev } : f.step }; };
  // Lessons finished before writing tasks joined the review: add those tasks, two a day
  PB.seedReview = (now = Date.now()) => {
    let n = 0;
    (PB.LESSONS || []).forEach(l => { if (PB.S.done[l.id]) l.steps.forEach((s, i) => { const key = PB.stepKey(l, s, i); if (s.rev && !PB.S.review[key]) { PB.S.review[key] = { box: 0, due: dayStart(now, 1 + Math.floor(n / 2)), t: now }; n++; } }); });
    if (n) PB.save();
  };
  PB.lesson = id => (PB.LESSONS || []).find(l => l.id === id);
  // First unfinished lesson; lessons added later (l.added) before the furthest finished one don't pull the user back
  PB.nextLesson = () => {
    const ls = PB.LESSONS || [], far = ls.reduce((m, l, i) => PB.S.done[l.id] ? i : m, -1);
    return ls.find((l, i) => !PB.S.done[l.id] && !(l.added && i < far)) || ls.find(l => !PB.S.done[l.id]) || null;
  };
})(window.PB = window.PB || {});
