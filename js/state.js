/* Pebble: saved state in localStorage 'pebble.v1' and spaced review (Leitner 1/3/7/16 days) */
(function (PB) {
  const KEY = 'pebble.v1';
  const fresh = () => ({ v: 1, done: {}, best: {}, review: {}, sandbox: 'name = input("Как тебя зовут? ")\nprint("Привет,", name)\n', sandboxIn: 'Аня', days: {} });
  try { PB.S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { PB.S = fresh(); }
  PB.saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(PB.S)); } catch (e) {} };
  PB.save = () => { PB.saveLocal(); if (PB.sync) PB.sync.soon(); };
  const DAY = 864e5, BOXES = [1, 3, 7, 16];
  PB.BOXES = BOXES;
  PB.today = () => new Date().toISOString().slice(0, 10);
  PB.markDay = () => { const d = PB.today(); PB.S.days[d] = (PB.S.days[d] || 0) + 1; };
  // Put an item in review (first success in a lesson) — due tomorrow
  PB.addReview = (key, now = Date.now()) => { if (!PB.S.review[key]) PB.S.review[key] = { box: 0, due: now + BOXES[0] * DAY, t: now }; };
  // Grade a review answer
  PB.gradeReview = (key, ok, now = Date.now()) => {
    const r = PB.S.review[key] || { box: 0, due: now };
    r.box = ok ? Math.min(r.box + 1, BOXES.length - 1) : 0;
    r.due = now + BOXES[r.box] * DAY; r.t = now;
    PB.S.review[key] = r; PB.save(); return r;
  };
  PB.dueKeys = (now = Date.now()) => Object.keys(PB.S.review).filter(k => PB.S.review[k].due <= now && PB.findStep(k)).sort((a, b) => PB.S.review[a].due - PB.S.review[b].due);
  PB.findStep = key => { const [id, i] = key.split(':'); const l = PB.lesson(id); return l && l.steps[+i] ? { lesson: l, step: l.steps[+i], i: +i } : null; };
  PB.lesson = id => (PB.LESSONS || []).find(l => l.id === id);
  PB.nextLesson = () => (PB.LESSONS || []).find(l => !PB.S.done[l.id]) || null;
})(window.PB = window.PB || {});
