/* Pebble: code editor — textarea with auto-indent, 4-space Tab, smart-quote fix and a key row for phones.
   The textarea is see-through; the same text in colours lies right under it (.hl) and gives the box its size. */
(function (PB) {
  const KEYS = [['Tab', '    '], [':', ':'], ['( )', '()', 1], ['" "', '""', 1], ['=', ' = '], ['[ ]', '[]', 1], ['==', ' == '], ['#', '# '], ['<', ' < '], ['>', ' > '], ['+', ' + ']];
  // iPhone "smart punctuation" and texts from the web bring curly quotes; Python needs straight ones.
  // Quotes around a string are replaced, quotes inside a string or a comment are part of the text and stay.
  // open = the text ends inside an unfinished string
  const CLOSE = { '“': '”“"', '”': '”“"', '„': '”“"', '«': '»', '‘': "’‘'", '’': "’‘'" };
  PB.fixQuotes = src => {
    let out = '', i = 0, open = false;
    while (i < src.length) {
      const c = src[i], nl = src.indexOf('\n', i), eol = nl < 0 ? src.length : nl;
      if (c === '#') { out += src.slice(i, eol); i = eol; continue; }
      if (c === '"' || c === "'") {
        if (src.startsWith(c + c + c, i)) { const e = src.indexOf(c + c + c, i + 3), to = e < 0 ? src.length : e + 3; open = e < 0; out += src.slice(i, to); i = to; continue; }
        let e = i + 1; while (e < eol && src[e] !== c) e += src[e] === '\\' ? 2 : 1;
        if (e < eol) { out += src.slice(i, e + 1); i = e + 1; continue; }
        // no straight pair: a curly quote of the same kind closes the string
        const m = src.slice(i + 1, eol).search(c === '"' ? /[“”„]/ : /[‘’]/);
        if (m >= 0) { out += src.slice(i, i + 1 + m) + c; i += m + 2; continue; }
        open = eol === src.length; out += src.slice(i, eol); i = eol; continue;
      }
      if (CLOSE[c]) {
        const q = c === '‘' || c === '’' ? "'" : '"'; let e = i + 1; while (e < eol && !CLOSE[c].includes(src[e])) e++;
        if (e < eol) { out += q + src.slice(i + 1, e) + q; i = e + 1; continue; }
        open = eol === src.length; out += q + src.slice(i + 1, eol); i = eol; continue;
      }
      out += c === '»' ? '"' : c; i++;
    }
    return { text: out, open };
  };
  // iPhones add 3 px on both sides inside a textarea: measure it once, so the colours lie exactly under the letters
  let nudge = null;
  const inner = like => {
    if (nudge != null) return nudge; const s = getComputedStyle(like), t = document.createElement('textarea'), m = document.createElement('span'), css = 'position:absolute;visibility:hidden;left:0;top:0;margin:0;padding:0;border:0;white-space:pre;';
    t.wrap = 'off'; t.value = m.textContent = 'm'.repeat(40); t.style.cssText = css + 'width:20px;height:20px;overflow:hidden'; m.style.cssText = css;
    for (const x of [t, m]) { x.style.fontFamily = s.fontFamily; x.style.fontSize = s.fontSize; x.style.fontWeight = s.fontWeight; x.style.fontFeatureSettings = s.fontFeatureSettings; document.body.appendChild(x); }
    const d = t.scrollWidth - m.getBoundingClientRect().width; t.remove(); m.remove(); return nudge = d > 1.5 && d < 9 ? 3 : 0;
  };
  PB.editor = (host, opts = {}) => {
    const plain = opts.keys === false, el = PB.h(`<div class="ed"><div class="box"><div class="in">${plain ? '' : '<pre class="hl" aria-hidden="true" translate="no"></pre>'}<textarea ${opts.id ? `id="${opts.id}" ` : ''}aria-label="${PB.esc(opts.label || 'Код')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" wrap="off" translate="no"${plain ? '' : ' placeholder="Пиши код здесь" aria-description="Tab ставит отступ. Чтобы выйти из кода, нажми Esc, потом Tab"'}></textarea></div></div>${plain ? '' : `<div class="keys" role="toolbar" aria-label="Быстрые клавиши"><div class="strip"></div>${opts.onRun ? `<button class="key go" type="button" aria-label="Запустить">${PB.icon('play')}</button>` : ''}</div>`}</div>`);
    const ta = el.querySelector('textarea'), hl = el.querySelector('.hl'); ta.value = opts.code || ''; let bad = 0;
    // colours and height follow the text
    const rows = () => {
      const ls = ta.value.split('\n'); ta.rows = Math.max(opts.rows || 3, ls.length + (hl ? 0 : 1)); if (!hl) return;
      hl.innerHTML = ls.map((l, i) => `<span class="ln${bad === i + 1 ? ' err' : ''}">${PB.hlLine(l) || ' '}</span>`).join(''); hl.style.setProperty('--min', (opts.rows || 3) * 26 + 32 + 'px');
    };
    // the line where the program broke; it stops glowing as soon as the text is changed
    const mark = n => { if (bad === (n || 0)) return; bad = n || 0; rows(); };
    // replace the selection the way typing does, so that Ctrl+Z can take it back
    const insert = (text, back = 0) => {
      ta.focus();
      const s = ta.selectionStart, e = ta.selectionEnd; if (!text && s === e) return;
      let done = false; try { done = document.execCommand(text ? 'insertText' : 'delete', false, text); } catch (err) {}
      if (!done) { ta.setRangeText(text, s, e, 'end'); ta.dispatchEvent(new Event('input')); }
      if (back) ta.selectionStart = ta.selectionEnd = ta.selectionEnd - back;
    };
    // Tab puts four spaces; selected lines move as a whole, with Shift back to the left. false = there is nothing to move
    const tab = left => {
      const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd; if (!left && s === e) return insert('    ');
      const a = v.lastIndexOf('\n', s - 1) + 1, z = v.indexOf('\n', Math.max(s, e - 1)), b = z < 0 ? v.length : z, old = v.slice(a, b), neu = left ? old.replace(/^ {1,4}/gm, '') : old.replace(/^(?=.)/gm, '    ');
      if (neu === old) return false; const by = neu.match(/^ */)[0].length - old.match(/^ */)[0].length;
      ta.setSelectionRange(a, b); insert(neu); ta.setSelectionRange(Math.max(a, s + by), s === e ? Math.max(a, s + by) : a + neu.length);
    };
    let free = false; // after Esc the next Tab leaves the editor
    ta.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { free = true; return; } const out = free; if (ev.key !== 'Shift') free = false;
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { if (opts.onRun) { ev.preventDefault(); opts.onRun(); } }
      else if (ev.key === 'Tab') { if (!plain && !out && tab(ev.shiftKey) !== false) ev.preventDefault(); }
      else if (ev.key === 'Enter' && !ev.isComposing) {
        const s = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', s - 1) + 1, s);
        let ind = line.match(/^ */)[0];
        if (/:\s*(#.*)?$/.test(line)) ind += '    ';
        ev.preventDefault(); insert('\n' + ind);
      } else if (ev.key === 'Backspace' && ta.selectionStart === ta.selectionEnd) {
        const s = ta.selectionStart, before = ta.value.slice(ta.value.lastIndexOf('\n', s - 1) + 1, s);
        if (before.length && /^ +$/.test(before)) { ev.preventDefault(); const k = before.length % 4 || 4; ta.setSelectionRange(s - k, s); insert(''); }
      }
    });
    // a quote typed on the iPhone keyboard: put the straight one in at once (« inside a string is a normal letter)
    ta.addEventListener('beforeinput', ev => {
      const c = ev.data; if (ev.inputType !== 'insertText' || !c || c.length !== 1 || !/[“”„‘’«»]/.test(c)) return;
      if (/[«»]/.test(c)) { const b = ta.value.slice(0, ta.selectionStart); if (PB.fixQuotes(b).open && (c === '«' || /«[^»\n]*$/.test(b))) return; }
      ev.preventDefault(); insert(/[‘’]/.test(c) ? "'" : '"');
    });
    ta.addEventListener('input', ev => {
      // pasted text; while typing the text is not touched
      if (!(/^(insertLineBreak|delete|history)/.test(ev.inputType || '') || ev.inputType === 'insertText' && ev.data && ev.data.length === 1) && /[“”„«»‘’]/.test(ta.value)) {
        const v = PB.fixQuotes(ta.value).text; if (v !== ta.value) { const s = ta.selectionStart; ta.value = v; ta.selectionStart = ta.selectionEnd = s; }
      }
      bad = 0; rows(); opts.onChange && opts.onChange(ta.value);
    });
    // the key row belongs to the phone keyboard: it comes and goes with it, and the code moves up to stay in sight
    const sc = () => el.closest('.scroll'), touch = matchMedia('(pointer: coarse)');
    ta.addEventListener('focus', () => { if (plain || !touch.matches) return; el.classList.add('typing'); const s = sc(); if (s) { s.classList.add('typing'); requestAnimationFrame(() => { s.scrollTop += el.getBoundingClientRect().top - s.getBoundingClientRect().top - 12; }); } });
    // the row leaves only after the tap that closed the keyboard, or the button under the finger would move away from it
    const drop = () => { const s = sc(); el.classList.remove('typing'); if (s) s.classList.remove('typing'); };
    const away = () => { if (document.activeElement === ta || !el.classList.contains('typing')) return; (opts.flow || (f => f()))(drop); };
    ta.addEventListener('blur', () => { document.addEventListener('pointerup', () => setTimeout(away, 80), { once: true }); setTimeout(away, 400); });
    const kr = el.querySelector('.strip'), go = el.querySelector('.go');
    if (kr) KEYS.forEach(([lab, txt, back]) => { const b = PB.h(`<button class="key" type="button">${PB.esc(lab)}</button>`); b.addEventListener('pointerdown', e => e.preventDefault()); b.addEventListener('click', () => lab === 'Tab' ? (ta.focus(), tab()) : insert(txt, back)); kr.appendChild(b); });
    if (go) go.addEventListener('click', () => opts.onRun());
    host.appendChild(el); rows(); if (hl && el.isConnected) el.style.setProperty('--nudge', inner(ta) + 'px');
    return { el, ta, mark, get: () => ta.value, set: v => { ta.value = v; bad = 0; rows(); }, put: v => { ta.select(); insert(v); }, clear: () => { ta.select(); insert(''); },
      // the work is handed over: let the phone keyboard go. Its key row goes at once, inside the same change that shows the result:
      // a row that left later took 62 px away after the place of the result had been counted, and its start slipped under the bar
      done: () => { if (touch.matches && document.activeElement === ta) ta.blur(); drop(); }, bad: () => el.querySelector('.hl .err') };
  };
})(window.PB = window.PB || {});
