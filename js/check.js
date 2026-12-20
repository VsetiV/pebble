/* Pebble: output comparison and test runner */
(function (PB) {
  const norm = s => String(s == null ? '' : s).replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
  PB.norm = norm;
  PB.sameOut = (a, b) => norm(a) === norm(b);
  PB.checkTests = async function (code, tests) {
    for (const t of tests) {
      const r = await PB.py.run(code, t.input || []);
      if (r.err || !PB.sameOut(r.out, t.out)) return { pass: false, failed: { input: t.input || [], expected: t.out, got: r.out, err: r.err } };
    }
    return { pass: true };
  };
})(window.PB = window.PB || {});
