/* Pebble: the pocket computer and its parts. Everything is drawn with the colours from css/app.css:
   white parts stay neutral, the accent marks the one thing that matters now. */
(function (PB) {
  const KEYS = { 1: '" "', 2: 'x =', 3: '1+2', 4: 'if', 5: 'while', 6: 'for', 7: '[ ]', 8: 'abc', 9: 'def', 10: '{ }', 11: '( )', 12: '.py', 13: 'enter' };
  PB.keyText = n => KEYS[n] || String(n);
  const legend = n => `<span aria-hidden="true"${n === 1 ? ' class="quo"' : ''}>${PB.esc(PB.keyText(n))}</span>`;
  // One key of the home keyboard; without a state it is an empty socket with the same legend. state: done | on | part | ''
  PB.key = (n, state, label, href, extra = '') => `<a class="k ${state} ${extra}" href="${href}" aria-label="${PB.esc(label)}">${legend(n)}</a>`;
  PB.bigKey = (n, on) => `<div class="bigkey"><div class="k ${on ? 'on' : 'done'}" aria-hidden="true">${legend(n)}</div></div>`;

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
    <linearGradient id="pbA" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--on1)"/><stop offset="1" stop-color="var(--on2)"/></linearGradient>
    <radialGradient id="pbO" cx=".38" cy=".28" r=".85"><stop stop-color="#F8A083"/><stop offset=".45" stop-color="var(--ac)"/><stop offset="1" stop-color="var(--acs)"/></radialGradient>
    <radialGradient id="pbW" cx=".38" cy=".26" r=".9"><stop stop-color="#fff"/><stop offset=".6" stop-color="var(--k2)"/><stop offset="1" stop-color="var(--ks)"/></radialGradient>
    <filter id="pbD" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#463A2C" flood-opacity=".4"/><feDropShadow dx="0" dy="22" stdDeviation="15" flood-color="#463A2C" flood-opacity=".46"/></filter>
    <filter id="pbS" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation=".8" flood-color="#463A2C" flood-opacity=".4"/><feDropShadow dx="0" dy="6" stdDeviation="4.5" flood-color="#463A2C" flood-opacity=".5"/></filter>
    <filter id="pbI" filterUnits="userSpaceOnUse" x="0" y="0" width="346" height="330"><feComponentTransfer in="SourceAlpha"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer><feGaussianBlur stdDeviation="5"/><feOffset dy="6" result="o"/><feFlood flood-color="#463A2C" flood-opacity=".55"/><feComposite in2="o" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="i"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="i"/></feMerge></filter>
  </defs></svg>`;

  // Every picture is the same body (270 x 208) with the same margin of 22, so the 13 parts read as one device
  const WELL = '#CBC5BB', G = '#pb', W = 346, H = 330, GLIDE = 'cubic-bezier(.32,.72,0,1)';
  const body = () => `<g filter="url(${G}D)"><rect x="38" y="66" width="270" height="208" rx="52" fill="url(${G}E)"/><rect x="38" y="54" width="270" height="208" rx="52" fill="url(${G}B)"/><rect x="39.2" y="55.2" width="267.6" height="205.6" rx="51" fill="none" stroke="url(${G}L)" stroke-width="2.4"/></g>`;
  // the corner of a tray = the corner of the key in it + the gap between them
  const well = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${WELL}" filter="url(${G}I)"/><rect x="${x}" y="${y + .5}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#fff" stroke-opacity=".6"/>`;
  const screen = (x, y, w, h, r = 28) => `<rect x="${x}" y="${y + 1.5}" width="${w}" height="${h}" rx="${r}" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(${G}G)"/><path d="M${x + r} ${y + 3}h${w * .5}L${x + w * .28} ${y + h - 3}H${x + r}a${r - 3} ${r - 3} 0 0 1-${r - 3}-${r - 3}V${y + r}a${r - 3} ${r - 3} 0 0 1 ${r - 3}-${r - 3}z" fill="#fff" fill-opacity=".045"/>`;
  const word = (x, y, s, size = 14, fill = 'var(--kt)', a = 'middle', o = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="var(--mono)" font-size="${size}" fill="${fill}" ${o}>${PB.esc(s)}</text>`;
  const small = (x, y, s) => word(x, y, s, 15, 'var(--muted)');
  const face = on => on ? ['A', 'As'] : ['K', 'Ks'];
  const cap = (x, y, w, s, on, h = w, size = w * .28) => { const r = Math.min(w, h) * .27, [f, d] = face(on);
    return `<g filter="url(${G}S)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(${G}${d})"/><rect x="${x + 5}" y="${y + 1.5}" width="${w - 10}" height="${h - 13}" rx="${r - 3}" fill="url(${G}${f})"/><rect x="${x + 5.6}" y="${y + 2.1}" width="${w - 11.2}" height="${h - 14.2}" rx="${r - 3.6}" fill="none" stroke="#fff" stroke-opacity="${on ? .38 : .9}" stroke-width="1.2"/></g>${word(x + w / 2, y + (h - 10) / 2 + size * .36, s, size, on ? '#fff' : 'var(--kt)')}`; };
  const ball = (x, y, r, on = true, hi = .48) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(${G}${on ? 'O' : 'W'})" filter="url(${G}S)"/><ellipse cx="${x - r * .28}" cy="${y - r * hi}" rx="${r * .34 * .48 / hi}" ry="${r * .2 * .48 / hi}" fill="#fff" fill-opacity="${on ? .6 : .95}" transform="rotate(-24 ${x - r * .28} ${y - r * hi})"/>`;
  const line = (d, w) => `<path d="${d}" fill="none" stroke="${WELL}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(${G}I)"/>`;
  const glow = d => `<path d="${d}" fill="none" stroke="var(--ac)" stroke-width="7" stroke-linecap="round"/>`;
  const cursor = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="var(--ac)"/>`;
  // a number wheel: the middle value is chosen, its neighbours turn away
  const wheelBox = (x, on) => well(x, 76, 66, 164, 24) + `<rect x="${x + 5}" y="81" width="56" height="154" rx="19" fill="url(${G}${on ? 'Da' : 'Dr'})"/>`;
  const wheelText = (x, [a, b, c], on) => { const f = on ? '#fff' : 'var(--kt)', side = 'opacity=".45"'; return word(x + 33, 54, b, 22, f, 'middle', side) + word(x + 33, 112, a, 22, f, 'middle', side) + word(x + 33, 170, b, 34, f) + word(x + 33, 222, c, 22, f, 'middle', side) + word(x + 33, 280, a, 22, f, 'middle', side); };
  const wheelEdge = x => `<path d="M${x + 5} 130h56M${x + 5} 186h56" stroke="#46382A" stroke-opacity=".16"/>`;
  const card = (x, y, s, on) => `<g filter="url(${G}S)"><rect x="${x}" y="${y}" width="62" height="112" rx="15" fill="url(${G}${on ? 'A' : 'K'})"/><rect x="${x + .7}" y="${y + .7}" width="60.6" height="111" rx="14.3" fill="none" stroke="#fff" stroke-opacity="${on ? .38 : .9}" stroke-width="1.2"/></g>` + word(x + 31, y + 31, s, 15, on ? '#fff' : 'var(--kt)');
  const pipe = d => `<path d="${d}" stroke="var(--edge)" stroke-width="20" transform="translate(0 4)"/><path d="${d}" stroke="var(--b2)" stroke-width="16"/><path d="${d}" stroke="#fff" stroke-width="3" transform="translate(0 -5)"/>`;

  // One picture per unit: a part of the same device that does what the unit is about. A picture is a stack of layers:
  // a string stays still, an object { s, ... } moves once when the picture opens and again on a tap. Moving layers are separate
  // <svg> elements, so the phone moves ready images instead of redrawing shadows. Distances are in units of the picture.
  const px = (x, y) => `translate(${(x / W * 100).toFixed(3)}%, ${(y / H * 100).toFixed(3)}%)`, IO = 'cubic-bezier(.65,0,.35,1)', FALL = 'cubic-bezier(.5,0,.9,.6)', OUT = 'cubic-bezier(.23,1,.32,1)';
  const drop = (dy, at = 0) => ({ at, ms: 760, k: [{ transform: px(0, -dy), opacity: 0, easing: FALL }, { transform: px(0, -dy * .7), opacity: 1, offset: .16, easing: FALL }, { transform: px(0, 3), offset: .52, easing: OUT }, { transform: px(0, -1.5), offset: .76, easing: IO }, { transform: 'none', opacity: 1 }] });
  const push = (at = 0, dy = 5) => ({ at, ms: 460, k: [{ transform: 'none', easing: OUT }, { transform: px(0, dy), offset: .32, easing: IO }, { transform: 'none' }] });
  const from = (x, y, at = 0, ms = 620) => ({ at, ms, ease: GLIDE, k: [{ transform: px(x, y), opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }] });
  const show = (at = 0, ms = 160) => ({ at, ms, ease: 'linear', k: [{ opacity: 0 }, { opacity: 1 }] });
  // text appears letter by letter: the layer is uncovered in steps
  const type = (x0, x1, n, at = 0) => ({ at, ms: n * 70, ease: `steps(${n})`, k: [{ clipPath: `inset(0 ${(100 - x0 / W * 100).toFixed(2)}% 0 0)` }, { clipPath: `inset(0 ${(100 - x1 / W * 100).toFixed(2)}% 0 0)` }] });
  // a ball that rolls along a path: pts are the points it passes, the last one is where it stays
  const roll = (pts, at, ms) => { const [ex, ey] = pts[pts.length - 1]; let len = [0]; pts.forEach((p, i) => { if (i) len.push(len[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])); });
    const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), total = len[len.length - 1], N = 28;
    return { at, ms, ease: 'linear', k: Array.from({ length: N + 1 }, (x, i) => { const d = ease(i / N) * total; let j = 1; while (j < len.length - 1 && len[j] < d) j++; const q = (d - len[j - 1]) / (len[j] - len[j - 1] || 1), a = pts[j - 1], b = pts[j]; return { transform: px(a[0] + (b[0] - a[0]) * q - ex, a[1] + (b[1] - a[1]) * q - ey) }; }) }; };
  const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (x, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const curve = (p0, p1, p2, p3, n = 8) => Array.from({ length: n + 1 }, (x, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]); });

  const ART = {
    // the button is pressed, the word is printed
    1: () => [body() + screen(60, 76, 226, 108) + well(60, 203, 162, 36, 18), { s: ball(262, 221, 18), ...push(0, 4) }, { s: word(84, 124, 'Привет', 26, 'var(--st)', 'start'), ...type(82, 180, 6, 260) }, { s: cursor(84, 140, 13, 25), ...show(700) }],
    // a value is put into a box with a name
    2: () => [body() + well(60, 76, 138, 164, 40) + word(243, 167, 'age', 25), { s: cap(71, 94, 116, '19', true, 126, 32), ...drop(88) }],
    // the wheels turn to the numbers
    3: () => [body() + wheelBox(60) + wheelBox(140, true) + wheelBox(220), ...[[60, ['6', '7', '8'], 0, 116], [140, ['−', '+', '*'], 1, -58], [220, ['4', '5', '6'], 0, 58]].map(([x, v, on, dy], i) => ({ s: wheelText(x, v, on), clip: [x + 5, 81, 56, 154], at: 90 * i, ms: 900, ease: GLIDE, k: [{ transform: px(0, dy) }, { transform: 'none' }] })), wheelEdge(60) + wheelEdge(140) + wheelEdge(220)],
    // the ball comes to the fork and goes one way
    4: () => [body() + line('M173 223v-32c0-42-62-34-62-76v-19M173 191c0-42 62-34 62-76v-19', 36) + small(92, 176, 'True') + small(256, 176, 'False'), { s: ball(111, 98, 16), ...roll([[173, 222], [173, 191], ...curve([173, 191], [173, 149], [111, 157], [111, 115]), [111, 98]], 0, 900) }],
    // round and round until the condition says stop
    5: () => [body() + line('M138 98h70a60 60 0 0 1 0 120h-70a60 60 0 0 1 0-120z', 36) + glow('M138 98h70a60 60 0 0 1 54.4 34.6') + `<g filter="url(${G}S)"><rect x="110" y="130" width="126" height="56" rx="28" fill="url(${G}K)"/></g>` + word(173, 164.5, 'while', 21), { s: ball(266.2, 143.5, 15), ...roll([...arc(208, 158, 60, -14, 90, 12), [138, 218], ...arc(138, 158, 60, 90, 270, 18), [208, 98], ...arc(208, 158, 60, -90, -14, 10)], 0, 1300) }],
    // three clicks of the dial: 1, 2, 3
    6: () => [body() + `<circle cx="173" cy="146" r="75" fill="${WELL}" filter="url(${G}I)"/>` + `<g filter="url(${G}S)"><circle cx="173" cy="150" r="53" fill="url(${G}Ks)"/><circle cx="173" cy="144" r="52" fill="url(${G}K)"/><circle cx="173" cy="144" r="51.3" fill="none" stroke="#fff" stroke-width="1.4"/></g>` + small(173, 247, 'range'),
      ...['M173 80A66 66 0 0 1 215.4 95.4', 'M215.4 95.4A66 66 0 0 1 238 134.5', 'M238 134.5A66 66 0 0 1 230.2 179'].map((d, i) => ({ s: glow(d), ...show([60, 470, 880][i], 180) })),
      { s: '<circle cx="205" cy="163" r="5" fill="var(--ac)"/>', origin: '50% 43.636%', at: 0, ms: 1200, ease: 'linear', k: [{ transform: 'rotate(-119deg)', easing: OUT }, { transform: 'rotate(-80deg)', offset: .3 }, { transform: 'rotate(-80deg)', offset: .34, easing: OUT }, { transform: 'rotate(-40deg)', offset: .64 }, { transform: 'rotate(-40deg)', offset: .68, easing: OUT }, { transform: 'none' }] },
      ...['1', '2', '3'].map((n, i) => ({ s: word(173, 155, n, 31), gone: i < 2, at: 0, ms: 1200, ease: 'linear', k: [0, 1, 2, 3].flatMap(j => j < 3 ? [{ opacity: +(i === j), offset: [0, .37, .71][j] }, { opacity: +(i === j), offset: [.36, .7, 1][j] }] : []) }))],
    // a list goes through its places one by one
    7: () => [body() + well(60, 92, 226, 94, 26) + [0, 1, 2].map(i => small(101 + i * 72, 220, String(i))).join(''), ...['пн', 'вт', 'ср'].map((s, i) => ({ s: cap(68 + i * 72, 100, 66, s, i === 0, 78, 21), ...push(130 * i) }))],
    // a word is a row of letters
    8: () => [body() + well(60, 108, 226, 100, 19), ...[...'слово'].map((s, i) => ({ s: cap(67 + i * 42.8, 116, 41, s, i === 0, 84, 22), ...push([0, 80, 150, 210, 260][i]) }))],
    // 4 goes in, 8 comes out
    9: () => [`<g fill="none">${pipe('M-300 158H60M286 158h400')}</g>`, { s: ball(20, 154, 17, false, .74) + word(20, 160, '4', 16), at: 0, ms: 560, ease: GLIDE, k: [{ transform: px(-90, 0) }, { transform: 'none' }] }, { s: ball(326, 154, 17, true, .74) + word(326, 160, '8', 16, '#fff'), at: 520, ms: 620, ease: GLIDE, k: [{ transform: px(-78, 0) }, { transform: 'none' }] }, body() + screen(60, 76, 226, 112) + word(173, 141, 'x * 2', 26, 'var(--st)') + small(173, 226, 'double')],
    // every name gets its value
    10: () => { const rows = [['Аня', '5', true], ['Олег', '4'], ['Юля', '5']]; return [body() + rows.map(([a], i) => well(60, 76 + i * 57, 226, 50, 17) + word(80, 102.5 + i * 57, a, 18, 'var(--kt)', 'start')).join(''), ...rows.map(([, b, on], i) => ({ s: cap(229, 79 + i * 57, 52, b, on, 44, 18), ...from(-56, 0, [0, 110, 200][i]) }))]; },
    11: () => [body() + well(60, 92, 134, 94, 24) + cap(68, 100, 57, '4', false, 78, 20) + cap(129, 100, 57, '7', false, 78, 20) + `<circle cx="244" cy="139" r="42" fill="${WELL}" filter="url(${G}I)"/>` + small(127, 220, '( )') + small(244, 220, '{ }'), ...[[230, 125, false, 0], [240, 156, false, 90], [261, 132, true, 190]].map(([x, y, on, at]) => ({ s: ball(x, y, 14, on), ...drop(70, at) }))],
    // the file you need comes up from the drawer
    12: () => [body() + well(60, 138, 226, 44, 20) + card(70, 90, 'math') + card(214, 90, 'json'), { s: card(142, 70, '.csv', true), at: 0, ms: 700, ease: GLIDE, k: [{ transform: px(0, 64) }, { transform: 'none' }] }, `<g filter="url(${G}S)"><path d="M60 166h226v18a22 22 0 0 1-22 22H82a22 22 0 0 1-22-22z" fill="url(${G}B)"/></g><path d="M61 167h224" stroke="#fff" stroke-width="2"/>` + small(173, 232, 'import')],
    13: () => [body() + screen(60, 76, 226, 86) + cap(60, 180, 66, 'esc', false, 62, 15), { s: cap(134, 180, 152, 'enter', true, 62, 18), ...push(0, 6) }, { s: word(84, 126, 'df.head()', 21, 'var(--st)', 'start'), ...type(82, 200, 9, 240) }, { s: cursor(205, 109, 11, 22), ...show(880) }],
  };
  const layers = n => (ART[n] || ART[1])();
  const svg = (s, cls = '', st = '') => `<svg class="${cls}" viewBox="0 0 ${W} ${H}"${st ? ` style="${st}"` : ''}>${s}</svg>`;
  PB.unitArt = n => `<button class="stage" type="button" aria-label="Показать картинку ещё раз"><span class="pic" aria-hidden="true">${layers(n).map(l => typeof l === 'string' ? svg(l) : l.clip ? `<span class="cut" style="clip-path:inset(${[l.clip[1] / H, 1 - (l.clip[0] + l.clip[2]) / W, 1 - (l.clip[1] + l.clip[3]) / H, l.clip[0] / W].map(x => (x * 100).toFixed(2) + '%').join(' ')} round 5% / 5%)">${svg(l.s, 'mv')}</span>` : svg(l.s, 'mv', (l.origin ? `transform-origin:${l.origin};` : '') + (l.gone ? 'opacity:0' : ''))).join('')}</span><span class="again" aria-hidden="true">${PB.icon('review')}</span></button>`;
  // play the picture: once after the screen has opened, then on every tap
  PB.playArt = (stage, n, delay = 0) => {
    const moving = layers(n).filter(l => typeof l !== 'string'), els = [...stage.querySelectorAll('.mv')];
    const play = wait => { if (PB.motion.calm()) return; els.forEach((el, i) => { const l = moving[i]; el.getAnimations().forEach(a => a.cancel()); el.animate(l.k, { duration: l.ms, delay: wait + (l.at || 0), easing: l.ease || 'linear', fill: 'backwards' }); }); };
    play(delay); stage.addEventListener('click', () => play(0));
  };
})(window.PB = window.PB || {});
