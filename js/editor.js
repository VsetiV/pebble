/* Pebble: code editor — textarea with auto-indent, 4-space Tab, smart-quote fix and a key row for phones */
(function (PB) {
  const KEYS = [['Tab', '    '], [':', ':'], ['( )', '()', 1], ['" "', '""', 1], ['=', ' = '], ['[ ]', '[]', 1], ['==', ' == '], ['#', '# '], ['<', ' < '], ['>', ' > '], ['+', ' + ']];
  PB.editor = (host, opts = {}) => {
    const el = PB.h(`<div class="ed"><textarea aria-label="${PB.esc(opts.label || 'Код')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" wrap="off" translate="no"></textarea>${opts.keys === false ? '' : '<div class="keys" role="toolbar" aria-label="Быстрые клавиши"></div>'}</div>`);
    const ta = el.querySelector('textarea'); ta.value = opts.code || '';
    const rows = () => { ta.style.minHeight = ''; const n = ta.value.split('\n').length; ta.rows = Math.max(opts.rows || 6, n + 1); };
    const insert = (text, back = 0) => {
      const s = ta.selectionStart, e = ta.selectionEnd;
      ta.setRangeText(text, s, e, 'end'); if (back) ta.selectionStart = ta.selectionEnd = ta.selectionEnd - back;
      ta.dispatchEvent(new Event('input')); ta.focus();
    };
    ta.addEventListener('keydown', ev => {
      if (ev.key === 'Tab' && !ev.shiftKey) { ev.preventDefault(); insert('    '); }
      else if (ev.key === 'Enter' && !ev.isComposing) {
        const s = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', s - 1) + 1, s);
        let ind = line.match(/^ */)[0];
        if (/:\s*(#.*)?$/.test(line)) ind += '    ';
        ev.preventDefault(); insert('\n' + ind);
      } else if (ev.key === 'Backspace' && ta.selectionStart === ta.selectionEnd) {
        const s = ta.selectionStart, before = ta.value.slice(ta.value.lastIndexOf('\n', s - 1) + 1, s);
        if (before.length && /^ +$/.test(before)) { ev.preventDefault(); const k = before.length % 4 || 4; ta.setRangeText('', s - k, s, 'end'); ta.dispatchEvent(new Event('input')); }
      } else if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && opts.onRun) { ev.preventDefault(); opts.onRun(); }
    });
    ta.addEventListener('input', () => {
      // iPhone "smart punctuation" inserts curly quotes; Python needs straight ones
      if (/[“”„«»‘’]/.test(ta.value)) { const s = ta.selectionStart; ta.value = ta.value.replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'"); ta.selectionStart = ta.selectionEnd = s; }
      rows(); opts.onChange && opts.onChange(ta.value);
    });
    const kr = el.querySelector('.keys');
    if (kr) KEYS.forEach(([lab, txt, back]) => { const b = PB.h(`<button class="key" type="button">${PB.esc(lab)}</button>`); b.addEventListener('pointerdown', e => e.preventDefault()); b.addEventListener('click', () => insert(txt, back)); kr.appendChild(b); });
    host.appendChild(el); rows();
    return { el, ta, get: () => ta.value, set: v => { ta.value = v; rows(); } };
  };
})(window.PB = window.PB || {});
