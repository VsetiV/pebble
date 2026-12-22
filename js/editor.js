/* Pebble: code editor — textarea with auto-indent, 4-space Tab, smart-quote fix and a key row for phones */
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
  PB.editor = (host, opts = {}) => {
    const el = PB.h(`<div class="ed"><textarea aria-label="${PB.esc(opts.label || 'Код')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" wrap="off" translate="no"></textarea>${opts.keys === false ? '' : '<div class="keys" role="toolbar" aria-label="Быстрые клавиши"></div>'}</div>`);
    const ta = el.querySelector('textarea'); ta.value = opts.code || '';
    const rows = () => { ta.style.minHeight = ''; const n = ta.value.split('\n').length; ta.rows = Math.max(opts.rows || 6, n + 1); };
    // replace the selection the way typing does, so that Ctrl+Z can take it back
    const insert = (text, back = 0) => {
      ta.focus();
      const s = ta.selectionStart, e = ta.selectionEnd; if (!text && s === e) return;
      let done = false; try { done = document.execCommand(text ? 'insertText' : 'delete', false, text); } catch (err) {}
      if (!done) { ta.setRangeText(text, s, e, 'end'); ta.dispatchEvent(new Event('input')); }
      if (back) ta.selectionStart = ta.selectionEnd = ta.selectionEnd - back;
    };
    ta.addEventListener('keydown', ev => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { if (opts.onRun) { ev.preventDefault(); opts.onRun(); } }
      else if (ev.key === 'Tab' && !ev.shiftKey) { ev.preventDefault(); insert('    '); }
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
      rows(); opts.onChange && opts.onChange(ta.value);
    });
    const kr = el.querySelector('.keys');
    if (kr) KEYS.forEach(([lab, txt, back]) => { const b = PB.h(`<button class="key" type="button">${PB.esc(lab)}</button>`); b.addEventListener('pointerdown', e => e.preventDefault()); b.addEventListener('click', () => insert(txt, back)); kr.appendChild(b); });
    host.appendChild(el); rows();
    return { el, ta, get: () => ta.value, set: v => { ta.value = v; rows(); }, clear: () => { ta.select(); insert(''); } };
  };
})(window.PB = window.PB || {});
