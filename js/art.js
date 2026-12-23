/* Pebble: the pocket computer and its parts. Everything is drawn with the colours from css/app.css:
   white parts stay neutral, the accent marks the one thing that matters now. */
(function (PB) {
  const KEYS = { 1: '" "', 2: 'x =', 3: '1+2', 4: 'if', 5: 'while', 6: 'for', 7: '[ ]', 8: 'abc', 9: 'def', 10: '{ }', 11: '( )', 12: '.py', 13: 'enter' };
  PB.keyText = n => KEYS[n] || String(n);
  // One key of the home keyboard. state: done | on | part | ''
  PB.key = (n, state, label, href, extra = '') => `<a class="k ${state} ${extra}" href="${href}" aria-label="${PB.esc(label)}">${state ? `<span aria-hidden="true">${PB.esc(PB.keyText(n))}</span>` : '<i></i>'}</a>`;
  PB.bigKey = (n, on) => `<div class="bigkey"><div class="k ${on ? 'on' : 'done'}" aria-hidden="true"><span>${PB.esc(PB.keyText(n))}</span></div></div>`;

  // Shared gradients and shadows live once in the page, the pictures refer to them
  PB.artDefs = () => `<svg class="defs" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="pbB" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--b1)"/><stop offset="1" stop-color="var(--b2)"/></linearGradient>
    <linearGradient id="pbE" x1="0" y1="0" x2="0" y2="1"><stop offset=".85" stop-color="#D9D4CB"/><stop offset="1" stop-color="#B3ADA2"/></linearGradient>
    <linearGradient id="pbL" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>
    <linearGradient id="pbG" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#141517"/><stop offset=".12" stop-color="var(--sc2)"/><stop offset="1" stop-color="var(--sc)"/></linearGradient>
    <linearGradient id="pbKs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E3DFD7"/><stop offset=".75" stop-color="var(--ks)"/><stop offset="1" stop-color="#ABA59A"/></linearGradient>
    <linearGradient id="pbAs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#CF5330"/><stop offset=".75" stop-color="var(--acs)"/><stop offset="1" stop-color="#8A2F14"/></linearGradient>
    <linearGradient id="pbDr" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#B9B3A8"/><stop offset=".34" stop-color="#FCFBF8"/><stop offset=".62" stop-color="#FFFEFC"/><stop offset="1" stop-color="#BDB7AC"/></linearGradient>
    <linearGradient id="pbDa" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#94341A"/><stop offset=".34" stop-color="var(--ac)"/><stop offset=".62" stop-color="var(--ac2)"/><stop offset="1" stop-color="#9A381C"/></linearGradient>
    <linearGradient id="pbK" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--k2)"/><stop offset="1" stop-color="var(--k1)"/></linearGradient>
    <linearGradient id="pbA" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--ac)"/><stop offset="1" stop-color="var(--ac2)"/></linearGradient>
    <radialGradient id="pbO" cx=".38" cy=".28" r=".85"><stop stop-color="#F8A083"/><stop offset=".45" stop-color="var(--ac)"/><stop offset="1" stop-color="var(--acs)"/></radialGradient>
    <radialGradient id="pbW" cx=".38" cy=".26" r=".9"><stop stop-color="#fff"/><stop offset=".6" stop-color="var(--k2)"/><stop offset="1" stop-color="var(--ks)"/></radialGradient>
    <filter id="pbD" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#463A2C" flood-opacity=".4"/><feDropShadow dx="0" dy="22" stdDeviation="15" flood-color="#463A2C" flood-opacity=".46"/></filter>
    <filter id="pbS" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation=".8" flood-color="#463A2C" flood-opacity=".4"/><feDropShadow dx="0" dy="6" stdDeviation="4.5" flood-color="#463A2C" flood-opacity=".5"/></filter>
    <filter id="pbI" filterUnits="userSpaceOnUse" x="0" y="0" width="346" height="330"><feComponentTransfer in="SourceAlpha"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer><feGaussianBlur stdDeviation="5"/><feOffset dy="6" result="o"/><feFlood flood-color="#463A2C" flood-opacity=".55"/><feComposite in2="o" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="i"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="i"/></feMerge></filter>
  </defs></svg>`;

  // Every picture is the same body (270 x 208) with the same margin of 22, so the 13 parts read as one device
  const WELL = '#CBC5BB', G = '#pb';
  const body = () => `<g filter="url(${G}D)"><rect x="38" y="66" width="270" height="208" rx="52" fill="url(${G}E)"/><rect x="38" y="54" width="270" height="208" rx="52" fill="url(${G}B)"/><rect x="39.2" y="55.2" width="267.6" height="205.6" rx="51" fill="none" stroke="url(${G}L)" stroke-width="2.4"/></g>`;
  const well = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${WELL}" filter="url(${G}I)"/><rect x="${x}" y="${y + .5}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#fff" stroke-opacity=".6"/>`;
  const screen = (x, y, w, h, r = 28) => `<rect x="${x}" y="${y + 1.5}" width="${w}" height="${h}" rx="${r}" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(${G}G)"/><path d="M${x + r} ${y + 3}h${w * .5}L${x + w * .28} ${y + h - 3}H${x + r}a${r - 3} ${r - 3} 0 0 1-${r - 3}-${r - 3}V${y + r}a${r - 3} ${r - 3} 0 0 1 ${r - 3}-${r - 3}z" fill="#fff" fill-opacity=".045"/>`;
  const word = (x, y, s, size = 14, fill = 'var(--kt)', a = 'middle', o = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="var(--mono)" font-size="${size}" fill="${fill}" ${o}>${PB.esc(s)}</text>`;
  const small = (x, y, s) => word(x, y, s, 15, 'var(--muted)');
  const face = on => on ? ['A', 'As'] : ['K', 'Ks'];
  const cap = (x, y, w, s, on, h = w, size = w * .28) => { const r = Math.min(w, h) * .27, [f, d] = face(on);
    return `<g filter="url(${G}S)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(${G}${d})"/><rect x="${x + 5}" y="${y + 1.5}" width="${w - 10}" height="${h - 13}" rx="${r - 3}" fill="url(${G}${f})"/><rect x="${x + 5.6}" y="${y + 2.1}" width="${w - 11.2}" height="${h - 14.2}" rx="${r - 3.6}" fill="none" stroke="#fff" stroke-opacity="${on ? .38 : .9}" stroke-width="1.2"/></g>${word(x + w / 2, y + (h - 10) / 2 + size * .36, s, size, on ? '#fff' : 'var(--kt)')}`; };
  const ball = (x, y, r, on = true) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(${G}${on ? 'O' : 'W'})" filter="url(${G}S)"/><ellipse cx="${x - r * .28}" cy="${y - r * .48}" rx="${r * .34}" ry="${r * .2}" fill="#fff" fill-opacity="${on ? .6 : .95}" transform="rotate(-24 ${x - r * .28} ${y - r * .48})"/>`;
  const line = (d, w) => `<path d="${d}" fill="none" stroke="${WELL}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(${G}I)"/>`;
  const glow = d => `<path d="${d}" fill="none" stroke="var(--ac)" stroke-width="7" stroke-linecap="round"/>`;
  const cursor = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="var(--ac)"/>`;
  // a number wheel: the middle value is chosen, its neighbours turn away
  const wheel = (x, [a, b, c], on) => well(x, 76, 66, 164, 24) + `<rect x="${x + 5}" y="81" width="56" height="154" rx="19" fill="url(${G}${on ? 'Da' : 'Dr'})"/>` + word(x + 33, 112, a, 22, on ? '#fff' : 'var(--kt)', 'middle', 'opacity=".45"') + word(x + 33, 170, b, 34, on ? '#fff' : 'var(--kt)') + word(x + 33, 222, c, 22, on ? '#fff' : 'var(--kt)', 'middle', 'opacity=".45"') + `<path d="M${x + 5} 130h56M${x + 5} 186h56" stroke="#46382A" stroke-opacity=".16"/>`;
  const card = (x, y, s, on) => `<g filter="url(${G}S)"><rect x="${x}" y="${y}" width="62" height="112" rx="15" fill="url(${G}${on ? 'A' : 'K'})"/><rect x="${x + .7}" y="${y + .7}" width="60.6" height="111" rx="14.3" fill="none" stroke="#fff" stroke-opacity="${on ? .38 : .9}" stroke-width="1.2"/></g>` + word(x + 31, y + 31, s, 15, on ? '#fff' : 'var(--kt)');
  const pipe = d => `<path d="${d}" stroke="var(--edge)" stroke-width="20" transform="translate(0 4)"/><path d="${d}" stroke="var(--b2)" stroke-width="16"/><path d="${d}" stroke="#fff" stroke-width="3" transform="translate(0 -5)"/>`;

  // One picture per unit: a part of the same device that does what the unit is about
  const ART = {
    1: () => body() + screen(60, 76, 226, 108) + word(84, 124, 'Привет', 26, 'var(--st)', 'start') + cursor(84, 140, 13, 25) + well(60, 203, 162, 36, 18) + ball(262, 221, 18),
    2: () => body() + well(60, 76, 138, 164, 34) + cap(71, 94, 116, '19', true, 126, 32) + word(243, 167, 'age', 25),
    3: () => body() + wheel(60, ['6', '7', '8']) + wheel(140, ['−', '+', '*'], true) + wheel(220, ['4', '5', '6']),
    4: () => body() + line('M173 223v-32c0-42-62-34-62-76v-19M173 191c0-42 62-34 62-76v-19', 36) + ball(111, 98, 16) + small(92, 176, 'True') + small(256, 176, 'False'),
    5: () => body() + line('M116 104h114a54 54 0 0 1 0 108H116a54 54 0 0 1 0-108z', 28) + glow('M116 104h114a54 54 0 0 1 49 31') + `<g filter="url(${G}S)"><rect x="98" y="128" width="150" height="60" rx="30" fill="url(${G}K)"/></g>` + ball(282, 145, 16) + word(173, 164, 'while', 21),
    6: () => body() + `<circle cx="173" cy="146" r="75" fill="${WELL}" filter="url(${G}I)"/>` + glow('M173 80a66 66 0 0 1 57 99') + `<g filter="url(${G}S)"><circle cx="173" cy="150" r="53" fill="url(${G}Ks)"/><circle cx="173" cy="144" r="52" fill="url(${G}K)"/><circle cx="173" cy="144" r="51.3" fill="none" stroke="#fff" stroke-width="1.4"/></g><circle cx="205" cy="163" r="5" fill="var(--ac)"/>` + word(173, 155, '3', 31) + small(173, 247, 'range'),
    7: () => body() + well(60, 92, 226, 94, 32) + ['пн', 'вт', 'ср'].map((s, i) => cap(68 + i * 72, 100, 66, s, i === 0, 78, 21) + small(101 + i * 72, 220, String(i))).join(''),
    8: () => body() + well(60, 108, 226, 100, 32) + [...'слово'].map((s, i) => cap(67 + i * 42.8, 116, 41, s, i === 0, 84, 22)).join(''),
    9: () => `<g fill="none">${pipe('M-300 158H60M286 158h400')}</g>` + body() + screen(60, 76, 226, 112) + word(173, 141, 'x * 2', 26, 'var(--st)') + small(173, 226, 'double') + ball(20, 154, 17, false) + ball(326, 154, 17) + word(20, 160, '4', 16) + word(326, 160, '8', 16, '#fff'),
    10: () => body() + [['Аня', '5', true], ['Олег', '4'], ['Юля', '5']].map(([a, b, on], i) => well(60, 76 + i * 57, 226, 50, 20) + word(80, 107 + i * 57, a, 18, 'var(--kt)', 'start') + cap(229, 79 + i * 57, 52, b, on, 44, 18)).join(''),
    11: () => body() + well(60, 92, 134, 94, 32) + cap(68, 100, 57, '4', false, 78, 20) + cap(129, 100, 57, '7', false, 78, 20) + `<circle cx="244" cy="139" r="42" fill="${WELL}" filter="url(${G}I)"/>` + ball(230, 125, 14, false) + ball(261, 132, 14) + ball(240, 156, 14, false) + small(127, 220, '( )') + small(244, 220, '{ }'),
    12: () => body() + well(60, 138, 226, 44, 20) + card(70, 90, 'math') + card(142, 70, '.csv', true) + card(214, 90, 'json') + `<g filter="url(${G}S)"><path d="M60 166h226v18a22 22 0 0 1-22 22H82a22 22 0 0 1-22-22z" fill="url(${G}B)"/></g><path d="M61 167h224" stroke="#fff" stroke-width="2"/>` + small(173, 232, 'import'),
    13: () => body() + screen(60, 76, 226, 86) + word(84, 126, 'df.head()', 21, 'var(--st)', 'start') + cursor(205, 109, 11, 22) + cap(60, 180, 66, 'esc', false, 62, 15) + cap(134, 180, 152, 'enter', true, 62, 18),
  };
  PB.unitArt = n => `<div class="stage"><svg viewBox="0 0 346 330" aria-hidden="true">${(ART[n] || ART[1])()}</svg></div>`;
})(window.PB = window.PB || {});
