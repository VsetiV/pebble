/* Pebble: output comparison and task checker */
(function (PB) {
  const norm = s => String(s == null ? '' : s).replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
  PB.norm = norm;
  PB.sameOut = (a, b) => norm(a) === norm(b);
  const MARK = '\x01';
  /* PB.checkTests(code, step) → {pass, failed?: {input, expected, got, err, call, note}}
     step.need:  [{re, msg, raw}] — the code must match re (comments are ignored unless raw)
     step.tests: [{input, out}]   — what the program prints; input() prompts don't count
     step.probe: [{call, out, prints}] — call the user's function: compare the returned value (repr) or, with prints, the printed text */
  PB.checkTests = async function (code, step) {
    const files = step.files || {}, opt = { quiet: true, files }, bare = code.replace(/#.*$/gm, '');
    const fail = f => ({ pass: false, failed: { input: [], expected: '', got: '', err: null, ...f } });
    for (const t of step.tests) {
      const r = await PB.py.run(code, t.input || [], opt);
      if (r.err || !PB.sameOut(r.out, t.out)) return fail({ input: t.input || [], expected: t.out, got: r.out, err: r.err });
    }
    for (const n of step.need || []) if (!new RegExp(n.re, 'm').test(n.raw ? code : bare)) return fail({ note: n.msg });
    for (const p of step.probe || []) {
      const tail = p.prints ? `print("\\x01", end="")\n${p.call}` : `print("\\x01" + repr(${p.call}))`;
      const r = await PB.py.run(`${code}\n${tail}\n`, step.tests[0].input || [], opt), fn = (p.call.match(/^\w+/) || [''])[0];
      const got = r.out.includes(MARK) ? r.out.split(MARK).pop() : '';
      if (r.err && r.err.type === 'NameError' && r.err.msg.includes(`'${fn}'`)) return fail({ note: `Нужна функция ${fn}(...). Сейчас её в программе нет.` });
      if (r.err) return fail({ call: p.call, expected: p.out, err: { ...r.err, line: r.err.line > code.split('\n').length ? null : r.err.line } });
      if (!PB.sameOut(got, p.out)) return fail({ call: p.call, expected: p.out, got: norm(got), note: !p.prints && /(^|\n)None$/.test(norm(got)) ? 'Функция ничего не вернула. Нужен return, а не print внутри функции.' : '' });
    }
    return { pass: true };
  };
})(window.PB = window.PB || {});
