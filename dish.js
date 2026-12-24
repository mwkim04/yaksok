// 식탁 가운데 음식 그림. 메뉴 150개마다 "그릇:색 가운데* 둘레 재료 ~뿌리는 재료"를 적어 두고 위에서 본 모습으로 조립한다.
const INK = '#2b1220';
const at = (x, y, r, s, h) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s})">${h}</g>`;
const ring = (n, R, a0, f) => Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return f(R * Math.cos(a), R * Math.sin(a), a0 + i * 360 / n, i); }).join('');
const C = (r, f, s = '', x = 0, y = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s}/>`;
const P = (d, f, s = '') => `<path d="${d}" fill="${f}" ${s}/>`;
const L = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const R = (w, h, rx, f, s = '') => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${s}/>`;
const line = `stroke="${INK}" stroke-width="2.5"`, thin = `stroke="${INK}" stroke-width="1.6"`;
const blob = (r, n, k) => { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, b = (i - .5) / n * Math.PI * 2, p = [r * Math.cos(a), r * Math.sin(a)], q = [(r + k) * Math.cos(b), (r + k) * Math.sin(b)]; d += i ? `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}` : `M${p[0]} ${p[1]}`; } return d + 'Z'; };

// ---- 그릇
const V = {
  pot: c => R(124, 22, 9, INK) + C(51, INK) + C(42, c) + C(42, 'none', 'stroke="#fff" stroke-opacity=".28" stroke-width="3"'),
  ttuk: c => C(55, '#3b2620', line) + C(49, 'none', 'stroke="#6b4a3c" stroke-width="3"') + C(43, c) + C(43, 'none', 'stroke="#0003" stroke-width="3"'),
  bowl: c => C(56, '#fff', line) + C(51, 'none', 'stroke="#3f6fb0" stroke-width="2.5"') + C(45, c, 'stroke="#0002" stroke-width="3"'),
  black: c => C(56, '#33272f', line) + C(51, 'none', 'stroke="#c8402f" stroke-width="2.5"') + C(45, c, 'stroke="#0003" stroke-width="3"'),
  brass: c => C(56, '#d9a53a', line) + C(51, 'none', 'stroke="#f5d98a" stroke-width="3"') + C(45, c, 'stroke="#0002" stroke-width="3"'),
  plate: c => C(59, '#fff', line) + C(46, c || '#f6f1ea', 'stroke="#2b122018" stroke-width="2"'),
  blue: c => C(59, '#3f6fb0', line) + C(52, 'none', 'stroke="#fff" stroke-opacity=".6" stroke-width="2"') + C(46, c || '#eef3f9'),
  grill: () => C(59, '#4a3a42', line) + C(51, '#1f1519') + ring(9, 30, 10, (x, y, a, i) => C(9 + i % 3 * 2, i % 2 ? '#ff7a1a' : '#e8492f', 'opacity=".85"', x, y)) + C(13, '#ff9f1c', 'opacity=".9"') + [-40, -30, -20, -10, 0, 10, 20, 30, 40].map(x => { const h = Math.sqrt(50 * 50 - x * x); return L(`M${x} ${-h.toFixed(1)}V${h.toFixed(1)}`, '#a89aa0', 2.6); }).join('') + C(51, 'none', 'stroke="#a89aa0" stroke-width="3"'),
  iron: c => R(136, 20, 9, '#33272f', line) + C(55, '#33272f', line) + C(47, c || '#4a3a42'),
  board: () => R(126, 84, 14, '#c98a4b', line) + L('M-52-26H40M-46-8H52M-54 12H30M-40 29H50', '#a86d34', 2) + C(4, '#8a5426', '', 53, -31),
  steam: () => C(59, '#c98a4b', line) + C(52, '#e9c078', 'stroke="#8a5426" stroke-width="2"') + [-36, -24, -12, 0, 12, 24, 36].map(x => { const h = Math.sqrt(49 * 49 - x * x); return L(`M${x} ${-h.toFixed(1)}V${h.toFixed(1)}`, '#cf9b52', 3); }).join(''),
  basket: () => R(122, 92, 26, '#b5652c', line) + R(108, 78, 20, '#fff3df') + L('M-46-30l14 10M-10-36l12 10M30-34l14 12M-48 18l12 12M36 20l12 8', '#e8492f', 3),
};
// ---- 재료 (대략 반지름 12 안)
const strips = (c, n = 3) => Array.from({ length: n }, (_, i) => L(`M-10 ${(i - (n - 1) / 2) * 6}q5-3 10 0t10 0`, c, 4)).join('');
const slice = (f, e, m) => P('M-14-6q14-6 28 0q3 6 0 12q-14 6-28 0q-3-6 0-12z', f, thin) + L('M-11-3q11-4 22 0', e, 3) + (m ? L('M-7-6l-3 12M1-7l-3 13M9-6l-3 12', m, 2) : L('M-10 4q10-3 20 0', e, 2));
const I = {
  egg: () => `<ellipse rx="12" ry="10" fill="#fff" stroke="#2b122030" stroke-width="1.5"/>` + C(5.5, '#ff9f1c'),
  fried: () => P(blob(14, 7, 5), '#fff', 'stroke="#2b122030" stroke-width="1.5"') + C(6.5, '#ffb01f') + C(2, '#fff', 'opacity=".8"', -2, -2),
  yolk: () => C(9, '#ff9f1c', 'stroke="#d97a08" stroke-width="1.5"') + C(2.5, '#fff', 'opacity=".8"', -3, -3),
  scal: () => C(3.4, 'none', 'stroke="#4d9a49" stroke-width="2.6"'), chili: () => C(3.4, '#ffd9a0', 'stroke="#d3311c" stroke-width="2.6"'), sesame: () => `<ellipse rx="2.6" ry="1.5" fill="#fff3cf" stroke="#c98a4b" stroke-width=".7"/>`, crumb: () => C(2.4, '#d98a2b'), seaweed: () => R(9, 2.6, 1, '#1f3d2b'), pepper: () => C(1.3, INK), herb: () => P('M0-6q6 4 0 12q-6-8 0-12z', '#4d9a49'), ice: () => R(12, 12, 3, '#e6f6ff', 'stroke="#8fc4e0" stroke-width="1.6" opacity=".95"') + L('M-3-3l4 0', '#fff', 2), bean: () => `<ellipse rx="4" ry="3" fill="#8a2f2a"/>`, corn: () => C(2.8, '#ffc62b', 'stroke="#d9971a" stroke-width=".8"'), pine: () => `<ellipse rx="3.6" ry="2" fill="#f7e3b0" stroke="#c9a35a" stroke-width=".8"/>`,
  shroom: () => P('M-13 1a13 11 0 0 1 26 0z', '#8a5a3c', thin) + P('M-5 1h10v9q-5 4-10 0z', '#fff3cf', thin), shii: () => C(12, '#7a4a2e', thin) + L('M-7 0H7M0-7V7M-5-5l10 10M5-5l-10 10', '#f0dcb8', 2.4),
  tofu: () => R(18, 15, 3, '#fff8e6', 'stroke="#d9c08a" stroke-width="2"'), beef: () => P('M-15-5q7-8 15-2t15-1l1 10q-8 6-16 1t-15 1z', '#c8402f') + L('M-12 0q7-5 13 0t13 0', '#ffd9c9', 3), raw: () => slice('#e0574a', '#ffe1d8'), cooked: () => slice('#9a5a3a', '#c98a5e'), chashu: () => C(14, '#e6b48c', thin) + C(10, 'none', 'stroke="#b9744a" stroke-width="3" stroke-dasharray="14 5"') + C(4, '#f6dcc0'),
  pork: () => R(38, 14, 4, '#f29a86', thin) + L('M-17-3H17', '#fff1ea', 4) + L('M-17 4H17', '#fff1ea', 2) + L('M-9-7l-4 14M2-7l-4 14M13-7l-4 14', '#8a4326', 2), galbi: () => R(34, 18, 5, '#a8522a', thin) + R(9, 22, 4, '#fff1dc', thin + ' transform="translate(-15 0)"') + L('M-5-8l-4 16M4-8l-4 16M13-8l-4 16', '#5e2a14', 2.4), brisket: () => P('M-14-7q8-5 14 0t14 0q3 8 0 14q-7 5-14 0t-14 0q-3-7 0-14z', '#d9574a', thin) + L('M-11-1q6-4 11 0t11 0', '#fff1ea', 4), duck: () => P('M-15-6q15-7 30 0v10q-15 6-30 0z', '#c9704f', thin) + L('M-13-5q13-6 26 0', '#7a3418', 4), lamb: () => P('M-4-10q14-3 15 8t-14 11q-12-3-9-10q1-7 8-9z', '#a8522a', thin) + L('M-8 6l-12 8', '#fff1dc', 6) + L('M0-6l8 8M-3-2l8 8', '#5e2a14', 2),
  gop: () => L('M-14 5q-2-14 9-11t8 9 11-6', INK, 12) + L('M-14 5q-2-14 9-11t8 9 11-6', '#d9a070', 9) + L('M-13 3q-1-9 7-8t9 8 9-6', '#f3cfa6', 2.5), mak: () => C(10, '#d9935c', thin) + C(4, '#7a3a1c') + L('M-6-5l3-2', '#f3cfa6', 2.5), sundae: () => `<ellipse rx="11" ry="9.5" fill="#4a2a2a" ${thin}/>` + `<ellipse rx="7.5" ry="6.5" fill="#6e443c"/>` + C(1.6, '#f0dcb8', '', -3, -1) + C(1.6, '#f0dcb8', '', 2, 2) + C(1.6, '#f0dcb8', '', 2, -3),
  chick: () => P(blob(12, 6, 4), '#d9862b', thin) + L('M-6-4q3-3 6-1M1 4q4 0 5-4', '#ffc56b', 3), drum: () => L('M8 8l11 11', INK, 9) + L('M8 8l11 11', '#fff1dc', 6) + C(3.6, '#fff1dc', thin, 20, 17) + P('M-13-11q14-8 22 6t-1 13-14 2-7-21z', '#c9722a', thin) + L('M-7-7q8-4 12 4', '#ffc56b', 3), whole: () => [-1, 1].map(k => L(`M${k * 9} 12l${k * 5} 13`, INK, 9) + L(`M${k * 9} 12l${k * 5} 13`, '#fff1dc', 6)).join('') + P('M0-23q15 0 18 17t-6 24-12 6-12-6-6-24 18-17z', '#f0cf9e', line) + [-1, 1].map(k => `<ellipse cx="${k * 10}" cy="10" rx="8.5" ry="10.5" transform="rotate(${k * -22} ${k * 10} 10)" fill="#e6bb83" ${thin}/>` + L(`M${k * 17}-11q${k * 5} 7 ${k * -3} 12`, '#c08a4c', 2.6)).join('') + L('M0-17V-2', '#cf9b5c', 2.2), stew: () => P(blob(12, 6, 3), '#d9784a', thin) + L('M-5-4q5-3 9 0', '#ffd0a0', 3), skew: () => L('M-24 0H24', '#c98a4b', 3) + [-13, 0, 13].map(x => at(x, 0, 0, 1, R(11, 14, 4, '#a8522a', thin) + L('M-3-4l5 0', '#e6a05c', 2.4))).join(''),
  shrimp: () => L('M9-8a11 11 0 1 0 1 14', INK, 10) + L('M9-8a11 11 0 1 0 1 14', '#ff9468', 7) + L('M0-13l1 5M-9-9l4 4M-12 0h5M-8 9l4-4', '#fff', 1.6) + P('M8 4l9-2-4 9z', '#e8492f'), clam: () => P('M0 11q-15-4-13-14 13-13 26 0 2 10-13 14z', '#e9d3b0', thin) + L('M0 9V-8M-2 8l-6-13M2 8l6-13', '#a8794a', 1.8), mussel: () => P('M-13 6q2-16 24-13q2 12-10 14t-14-1z', '#2f3550', thin) + P('M-8 4q4-8 15-7q-2 8-15 7z', '#ff9f4a'), crab: () => [-1, 1].map(k => L(`M${k * 12}-4l${k * 9}-7M${k * 13} 2h${k * 11}M${k * 11} 8l${k * 9} 6`, INK, 5) + L(`M${k * 12}-4l${k * 9}-7M${k * 13} 2h${k * 11}M${k * 11} 8l${k * 9} 6`, '#e0572f', 2.8)).join('') + `<ellipse rx="16" ry="12" fill="#e8633a" ${thin}/>` + C(1.6, INK, '', -5, -6) + C(1.6, INK, '', 5, -6) + L('M-6 3q6 4 12 0', '#ffd0a0', 2.4), squid: () => C(9, 'none', `stroke="${INK}" stroke-width="8.5"`) + C(9, 'none', 'stroke="#ffd9d0" stroke-width="5.5"'), octo: () => L('M-13 8q-3-15 8-13t5 11 12-5', INK, 9) + L('M-13 8q-3-15 8-13t5 11 12-5', '#d9604f', 6) + [[-12, 0], [-5, -5], [2, 2], [9, 3]].map(([x, y]) => C(1.7, '#ffe1d8', '', x, y)).join(''),
  fish: () => P('M-29 0Q-12-17 14-5L28-13 25 0 28 13 14 5Q-12 17-29 0z', '#8f9aa8', line) + P('M-27 2Q-10 15 14 4Q-6 6-27 2z', '#e9e4da') + C(2.4, INK, '', -20, -3) + L('M-10-8l-4 14M-1-8l-4 14M8-6l-4 11', '#6b3a20', 3), eel: () => R(40, 15, 4, '#8a4420', thin) + L('M-16-4H16M-16 3H16', '#c9702f', 2.4) + L('M-10-7V7M0-7V7M10-7V7', '#5e2a14', 1.6), salmon: () => slice('#ff8f5c', '#ffd6bd'), tuna: () => slice('#c8303a', '#f08a86'), white: () => slice('#fbe3df', '#f3b7ae'), pollack: () => P('M-14-7q14-6 28 0v12q-14 6-28 0z', '#f3ead8', thin) + L('M-13-6q13-6 26 0', '#7d8794', 4),
  sushiS: () => R(36, 17, 7, '#fff', thin) + P('M-19-8q19-6 38 0q3 7 0 13q-19-5-38 0q-3-6 0-13z', '#ff8f5c', thin) + L('M-11-8l-3 12M-1-9l-3 12M9-8l-3 12', '#ffd6bd', 2.4), sushiT: () => R(36, 17, 7, '#fff', thin) + P('M-19-8q19-6 38 0q3 7 0 13q-19-5-38 0q-3-6 0-13z', '#c8303a', thin) + L('M-11-6q11-3 22 0', '#f08a86', 2.6), sushiE: () => R(36, 17, 7, '#fff', thin) + R(38, 13, 4, '#ffcc4a', thin) + R(8, 15, 1, '#1f3d2b'), sushiW: () => R(36, 17, 7, '#fff', thin) + R(37, 13, 6, '#ffe1da', thin) + L('M-12-3H12M-12 2H12', '#ff9468', 2),
  gim: () => C(12, '#1f2b24', thin) + C(9.6, '#fff') + C(2.6, '#ffc62b', '', -3, -2) + C(2.6, '#ff7a1a', '', 3, -2) + C(2.6, '#4d9a49', '', 0, 3) + C(1.8, '#e58a8a', '', 0, -4.5), yubu: () => R(26, 19, 7, '#d9963f', thin) + `<ellipse rx="9" ry="5.5" fill="#fff"/>` + C(1.3, INK, '', -3, 0) + C(1.3, INK, '', 3, 1), onigiri: () => P('M0-15q5 0 8 6l8 14q2 7-6 8h-20q-8-1-6-8l8-14q3-6 8-6z', '#fff', line) + R(14, 13, 1, '#1f3d2b', 'transform="translate(0 7)"'),
  mandu: () => P('M-15 5Q-13-13 0-13T15 5Q0 12-15 5z', '#fbeccb', thin) + L('M-9-7l3 6M-3-10l2 7M4-10l-1 7M10-6l-3 6', '#c9a35a', 1.8), bao: () => C(13, '#fbf2dd', thin) + L('M0-1l0-9M0-1l8-5M0-1l8 5M0-1l0 9M0-1l-8 5M0-1l-8-5', '#cbb079', 1.8), siu: () => C(11, '#ffd76b', thin) + C(7, '#d9784a') + C(2.6, '#ff7a1a'), hagao: () => P('M-13 5q0-14 13-14t13 14q-13 7-26 0z', '#ffeae2', thin) + L('M-6-5l1 8M1-7v9M7-5l-1 8', '#ff9f86', 2),
  tteok: () => R(27, 10, 5, '#fff0dd', thin) + L('M-10-2q10-3 20 0', '#e8492f', 3), odeng: () => P('M-12 9L0-11 12 9z', '#e2ab62', thin) + L('M-4 4l8 0', '#b9793a', 2), odenk: () => L('M-22 0H22', '#c98a4b', 3) + L('M-15 0q4-11 8 0t8 0 8 0 8 0', INK, 9) + L('M-15 0q4-11 8 0t8 0 8 0 8 0', '#e2ab62', 6), ham: () => R(20, 13, 3, '#f08a86', thin) + L('M-6-2h11', '#ffc2bd', 2.4), saus: () => R(24, 11, 5.5, '#c8402f', thin) + L('M-6-4l3 8M0-4l3 8M6-4l3 8', '#ff9a86', 2), kim: () => P('M-13-5q8-7 13-2t13-2v11q-8 5-13 1t-13 2z', '#e0472b', thin) + L('M-9 1q5-4 9 0t9-1', '#ffb59a', 3), radish: () => `<ellipse rx="12" ry="9" fill="#fff8ea" stroke="#d9c9a0" stroke-width="2"/>`, potato: () => P(blob(10, 6, 3), '#f3cf7a', thin), carrot: () => C(7, '#ff8a2b', thin) + C(3, '#ffb56b'), onion: () => C(9, 'none', 'stroke="#fff" stroke-width="3"') + C(5, 'none', 'stroke="#ecd9ea" stroke-width="2"'), sprout: () => L('M-10 4q8-14 18-4M-8 8q10-8 18 0', '#fff3cf', 2.6) + C(3.2, '#ffcf3f', '', 9, -1) + C(3.2, '#ffcf3f', '', 11, 8), pea: () => C(3.6, '#6fb653'),
  leaf: () => P(blob(12, 8, 6), '#7cc25a', 'stroke="#4d9a49" stroke-width="2"') + L('M-8 0H8M0-8V8', '#c4e6a4', 2), lett: () => P(blob(17, 9, 7), '#7cc25a', 'stroke="#4d9a49" stroke-width="2"') + L('M-13 2q13-6 26 0M0-12V13', '#c4e6a4', 2.4), basil: () => P('M0-11q12 8 0 22q-12-14 0-22z', '#3f8a45', thin) + L('M0-8V8', '#9ed08a', 1.6), bok: () => P('M-3 12q-13-14-5-24q8-3 8 6q2-9 9-5q7 12-6 23z', '#5fae5b', thin) + P('M-3 12q-2-9 0-14q3 0 4 0q2 6 2 14z', '#eef7dc'), greens: () => strips('#4d9a49', 4), namul: () => strips('#b98a52', 4), carr: () => strips('#ff8a2b', 4), radi: () => strips('#fff3df', 4), cukes: () => strips('#a7d37a', 4), kelp: () => strips('#2f5a3c', 4), cuke: () => C(10, '#d6efb0', 'stroke="#4d9a49" stroke-width="3"') + ring(5, 4.5, 0, (x, y) => C(1.2, '#8fbf6a', '', x, y)), tom: () => C(11, '#e8492f', thin) + ring(4, 5, 45, (x, y, a) => at(x, y, a, 1, `<ellipse rx="3.4" ry="2.4" fill="#ff9a7a"/>`)), cherry: () => C(7, '#e8492f', thin) + C(2, '#fff', 'opacity=".7"', -2, -3), avo: () => P('M-13 6q4-18 24-12q0 6-6 8t-18 4z', '#b7d66b', 'stroke="#4d7a35" stroke-width="2.4"'), pepr: () => L('M-10 4q4-12 20-8', INK, 7) + L('M-10 4q4-12 20-8', '#d3311c', 4.6) + L('M10-4l4-3', '#4d9a49', 3), lemon: () => C(9, '#ffd84a', thin) + C(6.6, '#fff3a8') + L('M0-6V6M-5-3L5 3M5-3L-5 3', '#ffd84a', 1.6), garlic: () => P('M0-7q9 5 5 11q-5 4-10 0q-4-6 5-11z', '#fff3d6', 'stroke="#c9a35a" stroke-width="1.6"'),
  nori: () => R(17, 22, 2, '#1f3d2b', thin) + L('M-4-7V7M3-7V7', '#35604a', 1.6), menma: () => R(20, 6, 2, '#c98a4b', thin), naru: () => P(blob(9, 10, 2), '#fff', thin) + L('M-4 0q0-5 4-4t3 6-6 1', '#ff7a9a', 2.4), cheese: () => P('M-13 8L10-10 12 8z', '#ffc93f', thin) + C(2, '#e29f1c', '', 3, 3) + C(1.6, '#e29f1c', '', 8, -2), mozz: () => C(10, '#fffaf0', 'stroke="#d9cdb8" stroke-width="2"'), slab: () => R(16, 16, 2, '#ffd34a', 'stroke="#e29f1c" stroke-width="1.6"'), bacon: () => L('M-14 0q5-7 9 0t9 0 9 0', '#b5402c', 8) + L('M-14-1q5-7 9 0t9 0 9 0', '#ffc9b0', 2.6), nut: () => P('M-6 0q2-7 6-5t6 5q-2 6-6 5t-6-5z', '#a86d34', thin), peach: () => P('M-11 4q2-14 22-10q0 12-12 13t-10-3z', '#ffb067', thin) + L('M-6 1q6-6 13-4', '#ff8a5c', 2.4), berry: () => C(5, '#4a4f9a', thin) + C(1.6, '#9aa0e0', '', -1, -1), straw: () => P('M0 9q-10-6-7-14 7-4 14 0 3 8-7 14z', '#e8364a', thin) + L('M-5-6l5 3 5-3', '#4d9a49', 2.4) + C(.9, '#ffd84a', '', -2, 1) + C(.9, '#ffd84a', '', 3, 2),
  temp: () => R(36, 12, 6, '#eeb14a', thin) + L('M-13-2q3-3 6 0t6 0 6 0', '#ffe0a0', 3) + P('M17-4l9-4v13z', '#ff7a4a', thin), tempv: () => P(blob(12, 8, 4), '#eeb14a', thin) + C(6, '#7a4a7a'), kaki: () => P(blob(13, 9, 4), '#eeb14a', thin) + L('M-6-3l8 5M-2 5l7-8', '#ff8a2b', 2.6) + L('M-6 4l5-3', '#4d9a49', 2.6), katsu: () => P(blob(19, 11, 3), '#c9782a', line) + L('M-10-16V16M-1-19V19M8-17V17', '#ffe7bf', 3) + L('M-15-6l3 3M4 8l3-3M12-6l3 3', '#ffc56b', 2.4), scoop: () => C(20, '#fff', 'stroke="#d9cdb8" stroke-width="2"') + L('M-9-7l4 1M-1-11l4 1M7-4l3 2M-11 3l4 0M-2 0l4 1M4 8l4-1M-6 10l3-1', '#d9cdb8', 2),
  tortS: () => P('M-22 6A22 20 0 0 1 22 6z', '#f3c768', line) + L('M-19 5q4-8 9-2t9-3 9 3 9-1', '#4d9a49', 5) + L('M-12-2l4 2M4-4l5 1', '#d3311c', 4) + C(1.5, '#c9862b', '', -6, -9) + C(1.5, '#c9862b', '', 8, -8), wrap: () => R(50, 22, 10, '#f3d9a0', line) + P('M10-11h9q10 0 10 11t-10 11h-9z', '#c9d9e6', thin) + L('M-20-8v16', '#c98a4b', 2) + C(4, '#7cc25a', '', -21, -3) + C(4, '#c8402f', '', -20, 4) + L('M-8-5l6 0M-4 3l6 0', '#c9862b', 2), sand: () => P('M-18 13L0-17 18 13z', '#f0c27a', line) + P('M-12 9L0-10 12 9z', '#fff1d4') + L('M-9 5q4-5 9 0t9 0', '#5fae5b', 4) + L('M-5 0h10', '#e8492f', 4), baget: () => R(62, 24, 12, '#d9963f', line) + L('M-26 0H26', '#5fae5b', 7) + L('M-20 1q6-6 12 0t12 0 12 0', '#ff8a2b', 3.4) + L('M-18-3l5 4M2-3l5 4M16-3l5 4', '#a8522a', 4) + L('M-18-9l6 3M-2-9l6 3M12-9l6 3', '#ffd89a', 2.4), bagel: () => C(21, '#d9963f', line) + C(16, '#e9b25f') + C(7, '#f6f1ea', thin) + ring(8, 13, 10, (x, y, a) => at(x, y, a, 1, `<ellipse rx="2.4" ry="1.4" fill="#fff3cf"/>`)), toast: () => P('M-20-15q-6-12 8-12h24q14 0 8 12v32h-40z', '#e9b25f', line) + P('M-15-13q-4-9 6-9h18q10 0 6 9v25h-30z', '#fff1d4'), bun: () => P(blob(23, 14, 4), '#7cc25a', thin) + C(23, '#8a4a28', thin) + C(21, '#e9a24a', line) + ring(9, 12, 0, (x, y, a) => at(x, y, a, 1, `<ellipse rx="2.6" ry="1.5" fill="#fff3cf"/>`)) + `<ellipse rx="2.6" ry="1.5" fill="#fff3cf"/>` + L('M-14-9a17 17 0 0 1 10-7', '#ffd89a', 3), dog: () => R(74, 28, 14, '#e9a24a', line) + R(80, 13, 6.5, '#c8402f', thin) + L('M-32 0q4-8 8 0t8 0 8 0 8 0 8 0 8 0 8 0', '#ffd34a', 3.4), wafl: () => C(17, '#e9b25f', thin) + L('M-15-5H15M-15 5H15M-5-15V15M5-15V15', '#b9793a', 2),
  steak: () => P('M-24-4q2-18 24-15t26 12-10 20-30 5-10-22z', '#8a4326', line) + P('M-24-4q2-18 24-15q8 1 14 4q-24-4-32 20q-7-1-6-9z', '#f0cfa6') + L('M-8-10l22 18M0-15l20 16M-14-2l18 14', '#4a2214', 3), ribs: () => R(60, 30, 7, '#9a3c1c', line) + [-22, -11, 0, 11, 22].map(x => L(`M${x}-12V12`, '#6b2410', 2.4) + L(`M${x + 4} 13v8`, INK, 8) + L(`M${x + 4} 13v8`, '#fff1dc', 5)).join('') + L('M-24-9H20', '#e0784a', 3), aspar: () => L('M-14 0H12', '#4d9a49', 5) + P('M10-4l9 4-9 4z', '#3f8a45'), chips: () => [-9, -3, 3, 9].map((x, i) => at(x, i % 2 * 3, i * 9 - 14, 1, R(5, 24, 1.5, '#ffcf5c', thin))).join(''), trot: () => P('M-20 6q2-18 22-17t19 14-16 14-25-11z', '#8a4322', line) + L('M-13-1q10-9 24-4', '#d98a5c', 4) + C(5, '#f0dcb8', thin, 10, 5), bossam: () => P('M-15-8h30v15q-15 6-30 0z', '#d9a884', thin) + L('M-14-8H14', '#7a4a34', 4) + L('M-13 0H13', '#fff1ea', 4),
  ball: () => C(11, '#c9782a', thin) + L('M-7-3q7-6 14 0', '#6b2f14', 5) + L('M-6 1q3-4 6 0t6 0', '#fff8e0', 2.4) + C(1.6, '#4d9a49', '', 0, -6), lasag: () => R(48, 36, 5, '#d9432b', line) + R(44, 9, 3, '#ffe3a0', 'transform="translate(0 -9)"') + R(44, 8, 3, '#ffd07a', 'transform="translate(0 6)"') + ring(5, 11, 20, (x, y) => C(3.4, '#c9782a', '', x * 1.6, y)), omu: () => P('M-31 2Q-22-23 4-21T32 3 2 20-31 2z', '#ffc93f', line) + L('M-20-3q8-10 15 0t15 0 13-3', '#d3311c', 6) + L('M-18-12q12-8 24-4', '#ffe79a', 3), cutl: () => P(blob(17, 10, 3), '#d9862b', line) + L('M-7-6l4 4M4-8l4 4M0 6l4 3', '#ffc56b', 2.6),
};
// ---- 접시 전체를 채우는 음식
const B = {
  noodle: c => [[0, 0, 33], [-9, -7, 21], [10, 6, 20], [8, -11, 16], [-10, 11, 16], [0, 0, 9]].map(([x, y, r]) => C(r, 'none', 'stroke="#0000002e" stroke-width="6.5"', x, y) + C(r, 'none', `stroke="${c}" stroke-width="4.6"`, x, y)).join(''),
  rice: c => P(blob(35, 14, 5), c || '#fff', 'stroke="#d9cdb8" stroke-width="2"') + ring(9, 25, 8, (x, y, a) => at(x, y, a * 2.3, 1, L('M-2 0h4', '#d9cdb8', 2.2))) + ring(5, 12, 30, (x, y, a) => at(x, y, a * 1.7, 1, L('M-2 0h4', '#d9cdb8', 2.2))),
  fried: () => P(blob(35, 14, 5), '#eec06a', 'stroke="#b9843a" stroke-width="2"') + ring(10, 26, 8, (x, y, a, i) => C(3, ['#ff8a2b', '#6fb653', '#fff3cf', '#e58a8a'][i % 4], '', x, y)) + ring(6, 13, 30, (x, y, a, i) => C(3, ['#6fb653', '#fff3cf', '#ff8a2b'][i % 3], '', x, y)),
  kfr: () => P(blob(35, 14, 5), '#e5763c', 'stroke="#a8441c" stroke-width="2"') + ring(10, 27, 8, (x, y, a, i) => C(3, ['#ffb59a', '#6fb653', '#c8301c'][i % 3], '', x, y)),
  half: c => P('M-38-13A40 40 0 0 0 27 30Q-2 24-10 4T-38-13z', '#fff', 'stroke="#d9cdb8" stroke-width="2"') + L('M-28 4l4 1M-20 18l4 0M-6 27l4 0M-18 6l4 1', '#d9cdb8', 2.2),
  pizza: () => C(50, '#d9963f', line) + C(43, '#ffd05c') + ring(7, 30, 12, (x, y) => C(6.5, '#d3402b', 'stroke="#a82818" stroke-width="1.5"', x, y)) + C(6.5, '#d3402b', 'stroke="#a82818" stroke-width="1.5"', 8, 5) + ring(5, 18, 40, (x, y, a) => at(x, y, a, .7, I.basil())) + ring(6, 37, 38, (x, y) => C(2.6, '#fff3cf', '', x, y)) + L('M0-49V49M-42-25L42 25M42-25L-42 25', '#b9702a', 1.8),
  jeon: c => P(blob(42, 16, 4), c || '#eeb651', line) + C(35, 'none', 'stroke="#c9822b" stroke-width="3" stroke-dasharray="9 8"') + L('M-34-8L30 14M-6-36L14 34', '#c9822b', 1.8),
  okono: () => P(blob(41, 16, 4), '#a8582a', line) + C(33, '#7a3414') + L('M-28-15q7 9 14 0t14 0 14 0 14 0M-32 0q8 9 16 0t16 0 16 0 16 0M-26 16q7 9 14 0t14 0 14 0 12 0', '#fff3cf', 3.4),
  crepe: () => P(blob(38, 12, 4), '#eec06a', line), dip: () => at(0, 0, 0, 1, C(13, '#fff', line) + C(9, '#5a3420')), half2: () => '', salad: () => ring(7, 26, 0, (x, y, a) => at(x, y, a, 1.1, I.lett())) + at(0, 0, 20, 1.2, I.lett()), bed: () => ring(6, 24, 15, (x, y, a) => at(x, y, a, .95, I.lett())),
  sauce: c => P(blob(34, 9, 5), c, 'stroke="#0002" stroke-width="2"'), paella: () => P(blob(39, 16, 3), '#f0b32e', 'stroke="#c9862b" stroke-width="2"') + ring(12, 30, 0, (x, y, a) => at(x, y, a * 2, 1, L('M-2 0h4', '#fff0b0', 2.4))) + ring(7, 16, 20, (x, y, a) => at(x, y, a * 3, 1, L('M-2 0h4', '#fff0b0', 2.4))),
};
// ---- 메뉴 → 그림. 색: 국물
const S = { red: '#d9432b', clear: '#f0d9a0', milk: '#f7efdf', brown: '#b06a34', dark: '#4a2a1c', curry: '#d9932b', chili: '#c22f1c', green: '#a9c46a', cold: '#dfe9ea', soy: '#7a3f1e', bean: '#c99a52', cream: '#fbeecb', tom: '#e0532f', pump: '#f2a93a', pat: '#6e2f34', oat: '#ead2a4', white: '#fbf5e8', mint: '#3f6b45' };
const NOOD = { w: '#fff3d6', y: '#ffd76b', b: '#a88468', g: '#8d8372', k: '#f6e2b0', red: '#e8663a', blk: '#5a3a2c', udon: '#fffaf0', glass: '#efe6d0', bean: '#fbe9bf' };
const D = `삼겹살|grill|pork pork pork garlic lett pepr
소고기 소금구이|grill|raw raw raw shii garlic aspar|~pepper
소고기 샤브샤브|pot:clear|beef bok shii beef tofu shroom|~scal
치킨|basket|*drum chick chick drum chick chick
삼계탕|ttuk:milk|*whole|~scal
닭갈비|iron:red|stew leaf tteok stew carrot tteok stew leaf|~scal
피자|plate +pizza
크림 파스타|plate:cream +noodle:w|*yolk bacon shii bacon|~pepper
비빔밥|ttuk:white +rice|*fried greens carr namul raw radi shroom|~sesame
쌀국수|bowl:clear +noodle:w|cooked lemon cooked basil sprout pepr|~scal
초밥|board|sushiS sushiT sushiE sushiW sushiT sushiS
떡볶이|plate:red|tteok odeng tteok egg tteok odeng tteok|~scal
메밀국수|board +noodle:b|*nori|~scal
마라탕|black:chili|beef shii naru bok odeng tofu shroom|~chili
곱창구이|iron|gop gop onion gop gop garlic|~scal
버섯 두부전골|pot:clear|tofu shroom shii tofu shroom shii|~scal
채소 솥밥|ttuk:white +rice|*shii carrot pea greens shroom carrot namul|~pea
샐러드 볼|bowl:white +salad|*egg cherry cuke mozz cherry cuke|~nut
돼지국밥|ttuk:milk|cooked greens cooked cooked|~scal
김치찌개|ttuk:red|kim tofu ham kim tofu|~scal
제육볶음|iron:red|cooked onion cooked carrot cooked greens cooked|~sesame
바지락 칼국수|bowl:clear +noodle:w|clam clam carrot clam clam|~scal
짜장면|bowl:dark +noodle:blk|*cukes egg|~pea
돈가스|plate|*katsu radi lemon cherry leaf
햄버거|board|*bun chips chips|big
치킨 커리|bowl:curry +half|drum herb potato|low
타코|board|tortS tortS|stack
양꼬치|grill|skew skew skew|~chili
생선구이 백반|blue|*fish lemon radi herb|big
김밥|board|gim gim gim gim gim gim gim gim
규동|bowl:white +rice|*yolk cooked cooked onion cooked cooked|~scal
오리구이|grill|duck duck greens duck duck shii
월남쌈|blue|shrimp carr cukes radi cherry greens avo
토마토 파스타|plate:tom +noodle:red|*basil cherry shrimp cherry|~pepper
버섯 리소토|plate:cream +sauce:#f3dfae|shii shroom shii shroom herb|~pepper
연어 포케|bowl:white +rice|salmon avo cuke salmon kelp corn|~sesame
물냉면|brass:cold +noodle:b|*egg cukes radi cooked ice ice
채소죽|bowl:white|carrot pea pea carrot greens|~scal
전복죽|bowl:green|*mussel carrot clam mussel|~sesame
닭가슴살 샐러드|bowl:white +salad|*bossam cherry cuke egg|~nut
두부 샐러드|bowl:white +salad|tofu cherry tofu cuke tofu|~sesame
잔치국수|bowl:clear +noodle:w|*egg greens carr kelp|~scal
샌드위치|board|sand sand sand
감자 수프|bowl:cream|*potato crumb herb|~pepper
맑은 순두부|ttuk:milk|tofu clam tofu tofu|~scal
과일 요거트 볼|bowl:#fff|peach berry straw nut berry peach|~crumb
돼지갈비|grill|galbi galbi garlic galbi leaf
소갈비|grill|galbi raw galbi shii galbi
불고기|iron:soy|cooked shii cooked onion cooked carrot|~scal
보쌈|plate +bed|bossam bossam kim bossam bossam kim
족발|board|*trot chashu cooked chashu leaf|~garlic
찜닭|plate:soy|drum potato stew carrot glass drum|~chili
닭볶음탕|pot:red|drum potato drum carrot stew|~scal
닭꼬치|plate|skew skew skew|~scal
탕수육|plate:#f0a63a|chick chick carrot chick cuke chick onion
깐풍기|plate:#d9662b|chick chick pepr chick chick|~chili
스테이크|iron|*steak aspar cherry potato|big
양갈비|grill|lamb lamb lamb garlic
차돌박이|grill|brisket brisket onion brisket brisket
갈비찜|pot:soy|galbi carrot galbi potato shii|~pine
폭립|board|*ribs chips lemon|big
막창|grill|mak mak mak mak mak mak garlic|~scal
훈제오리|plate +bed|duck duck duck duck onion
설렁탕|ttuk:milk|cooked cooked radish|~scal
갈비탕|ttuk:clear|galbi radish galbi egg|~scal
순대국밥|ttuk:milk|sundae cooked sundae sundae|~scal
부대찌개|pot:red +noodle:y|ham saus tofu slab ham saus|~scal
된장찌개|ttuk:bean|tofu potato clam tofu cuke|~chili
순두부찌개|ttuk:red|*yolk tofu clam tofu shrimp|~scal
감자탕|pot:red|galbi potato greens galbi potato|~sesame
육개장|ttuk:chili|cooked greens namul egg|~scal
해물탕|pot:red|*crab shrimp clam squid mussel sprout
동태탕|pot:red|pollack radish tofu pollack bok|~scal
콩나물국밥|ttuk:clear|*yolk sprout sprout sprout kelp|~scal
어묵탕|pot:clear|odenk radish odenk odeng|~scal
스키야키|iron:soy|beef tofu bok beef shii egg
밀푀유나베|pot:clear|beef bok beef bok beef bok|*shroom
만둣국|bowl:clear|mandu mandu egg mandu|~seaweed
닭한마리|pot:clear|*whole potato bok|~scal
똠얌꿍|bowl:tom|shrimp shroom lemon shrimp cherry|~herb
추어탕|ttuk:brown|greens namul greens|~pepper
청국장|ttuk:bean|bean tofu bean kim tofu bean|~bean
미역국 백반|bowl:clear|kelp cooked kelp kelp cooked|~sesame
짬뽕|black:chili +noodle:y|shrimp squid mussel shrimp bok
라멘|black:#e9b063 +noodle:y|chashu egg nori menma chashu naru|~scal
우동|black:clear +noodle:udon|temp naru odeng|~scal
비빔냉면|brass:red +noodle:b|*egg cukes radi cooked|~sesame
막국수|brass:cold +noodle:g|*egg cukes kim nori|~sesame
들기름 막국수|brass:oat +noodle:g|*nori|~sesame
콩국수|bowl:milk +noodle:bean|*egg cuke cuke cherry ice|~sesame
팟타이|plate +noodle:#f0b05c|shrimp egg shrimp lemon sprout|~nut
분짜|blue +noodle:w|cooked basil cooked lett carr|low
볶음우동|iron:soy +noodle:#e6b26a|shrimp leaf onion carrot|~seaweed
탄탄멘|black:#dd7a3a +noodle:y|*crumb bok egg cooked|~chili
수제비|bowl:clear|radish potato radish clam radish|~scal
쫄면|bowl:red +noodle:#f3b45c|*egg cukes carr leaf|~sesame
비빔국수|bowl:red +noodle:#f3a070|*egg cukes kim|~sesame
고기국수|bowl:milk +noodle:w|bossam bossam egg|~scal
봉골레 파스타|plate +noodle:y|clam clam garlic clam clam|~herb
라자냐|blue|*lasag basil|big
볶음밥|plate +fried|*fried shrimp shrimp|~scal
김치볶음밥|iron +kfr|*fried|~seaweed
오므라이스|plate|*omu cherry herb|big
회덮밥|bowl:white +rice|*yolk tuna cukes white lett salmon carr|~sesame
연어덮밥|bowl:white +rice|salmon salmon yolk salmon salmon|~scal
일본식 카레|plate:curry +half|carrot potato cutl|low
낙지덮밥|bowl:white +rice|octo greens octo onion octo|~sesame
오징어볶음|iron:red|squid onion squid carrot squid greens|~sesame
장어덮밥|black:white +rice|eel eel eel|stack
텐동|black:white +rice|temp temp tempv shii egg|~scal
가츠동|black:white +rice|*katsu egg onion|~scal
보리밥|brass:oat +rice:#e6cf9e|greens carr namul kim sprout|~sesame
쌈밥|plate|lett onigiri lett cooked lett pepr
곤드레밥|ttuk:white +rice|greens mint greens greens|~sesame
마파두부|bowl:chili|tofu tofu tofu tofu tofu crumb|~scal
나시고렝|plate +fried|*fried shrimp cuke tom|~chili
빠에야|iron:curry +paella|shrimp mussel lemon shrimp mussel pepr|~pea
간장게장|blue:soy|*crab garlic pepr|big
하이라이스|plate:soy +half|cooked onion shroom|low
치킨마요 덮밥|bowl:white +rice|chick egg chick chick|~seaweed
유부초밥|board|yubu yubu yubu yubu yubu yubu
주먹밥|board|onigiri onigiri onigiri
라볶이|plate:red +noodle:#f3b45c|tteok egg tteok odeng|~scal
순대|plate|sundae sundae sundae sundae sundae sundae
모둠 튀김|basket|temp tempv kaki temp tempv
라면|brass:#e0662f +noodle:y|*yolk kim shii|~scal
핫도그|board|*dog|big
만두|steam|mandu mandu mandu mandu mandu
토스트|board|*toast slab egg ham|big
부리토|board|wrap wrap|stack
케밥|board|wrap skew|stack
오코노미야키|iron +okono||~seaweed
타코야키|board|ball ball ball ball ball ball
빈대떡|plate +jeon|onion kim|~scal
해물파전|plate +jeon|aspar shrimp aspar squid aspar shrimp
딤섬|steam|bao siu hagao bao siu hagao
피시앤칩스|basket|cutl chips cutl lemon chips
반미|board|*baget|big
그릭 샐러드|bowl:white +salad|tom mozz cuke tom mozz cuke|~berry
단호박죽|bowl:pump|*bean radish radish|~pine
팥죽|bowl:pat|radish radish radish|~pine
참치 포케|bowl:white +rice|tuna avo tuna cuke carr kelp|~sesame
베이글 샌드위치|board|*bagel salmon leaf|big
브런치 플레이트|plate|fried bacon wafl saus cherry leaf
토마토 수프|bowl:tom|*basil mozz crumb|~pepper
묵밥|bowl:clear|jelly cukes jelly kim jelly|~seaweed
카프레제|plate|tom mozz basil tom mozz basil tom mozz
오트밀 볼|bowl:oat|berry nut straw berry peach|~nut
물회|bowl:red|white cukes squid ice white lett ice|~sesame
샤브샤브 샐러드|bowl:white +salad|beef cherry beef cuke beef|~sesame`;
I.glass = () => strips('#cdb79a', 4); I.mint = () => strips('#3f6b45', 4); I.jelly = () => R(24, 9, 3, '#8a6a52', thin) + L('M-8-1h14', '#b99a80', 2);
const M = new Map(D.split('\n').map(l => { const [n, v, items = '', opt = '', more = ''] = l.split('|'), [ves, base] = v.split(' +'); return [n, { ves, base, items: items.split(' ').filter(Boolean), sc: [opt, more].find(x => x.startsWith('~'))?.slice(1), mode: [opt, more].find(x => x && x[0] !== '~') || '' }]; }));
const split = s => { const i = s.indexOf(':'); return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)]; };
const COLD = /냉면|막국수|콩국수|샐러드|초밥|포케|회덮밥|연어덮밥|물회|게장|메밀국수|쫄면|비빔국수|월남쌈|카프레제|요거트|묵밥|김밥|주먹밥|샌드위치|분짜|반미/;
// 뚜껑이 닫혀 있을 때의 냄비
export const closed = V.pot('#e8492f');
export const dishNames = [...M.keys()];
export function dish(name) {
  const d = M.get(name) || M.get('소고기 샤브샤브'), [v, c] = split(d.ves), [b, bc] = split(d.base || ''), big = d.mode === 'big', low = d.mode === 'low', stack = d.mode === 'stack';
  let h = (/board|basket/.test(v) ? `<rect x="-61" y="-${v === 'board' ? 34 : 38}" width="122" height="${v === 'board' ? 84 : 92}" rx="16" fill="#0003"/>` : '<ellipse cy="8" rx="60" ry="57" fill="#0003"/>') + V[v](S[c] || c); if (b) h += B[b](NOOD[bc] || S[bc] || bc);
  const mid = d.items.filter(x => x[0] === '*').map(x => x.slice(1)), out = d.items.filter(x => x[0] !== '*'), wide = v === 'board' || v === 'basket', n = out.length, k = n > 6 ? .82 : n > 4 ? .95 : 1.08;
  if (stack) h += out.map((x, i) => at(0, (i - (n - 1) / 2) * (n > 2 ? 21 : 26), n > 2 ? 0 : -8, n > 2 ? 1.15 : 1.3, I[x]())).join('');
  else if (low) h += out.map((x, i) => at([16, -6, 20][i % 3], [-20, -26, 4][i % 3], i * 40, 1.05, I[x]())).join('');
  else if (wide && !big && n > 3) { const cols = Math.ceil(n / 2), gap = Math.min(40, 104 / cols); h += out.map((x, i) => at((i % cols - (cols - 1) / 2) * gap, i < cols ? -18 : 18, /sushi|gim|yubu|ball/.test(x) ? (/sushi/.test(x) ? 78 : 0) : i * 34 - 40, /sushi/.test(x) ? .92 : 1, I[x]())).join(''); }
  else if (out.every(x => ['skew'].includes(x)) && n) h += out.map((x, i) => at(0, (i - (n - 1) / 2) * 23, -6, 1.55, I[x]())).join('');
  else if (wide && !mid.length) h += out.map((x, i) => at((i - (n - 1) / 2) * 37, i % 2 ? 6 : -4, i % 2 ? 8 : -8, 1.1, I[x]())).join('');
  else h += ring(n, wide ? 45 : mid.length ? (big ? 37 : 28) : n < 4 ? 19 : 25, -120, (x, y, a, i) => at(x * (wide ? 1.05 : 1), y * (wide ? .55 : 1), /pork|galbi|raw|duck|cooked|brisket|temp$|tteok|bossam/.test(out[i]) ? a + 90 : a * .35, big ? .8 : k, I[out[i]]()));
  h += mid.map(x => at(0, 0, big ? -10 : 0, big ? 1.35 : x === 'whole' ? 1.35 : x === 'katsu' || x === 'crab' ? 1.2 : 1.05, I[x]())).join('');
  if (d.sc) h += ring(8, 34, 22, (x, y, a, i) => at(x * (i % 2 ? .95 : .52), y * (i % 2 ? .95 : .52), a * 3, .9, I[d.sc]()));
  const bits = [...new Set([...mid, ...out, d.sc].filter(Boolean))].map(x => I[x]()); return { h, bits: bits.length ? bits : [I.kim(), I.scal(), I.shii()], hot: !COLD.test(name || '') };
}
// 가게 이름이나 메뉴 글에서 어울리는 그림을 찾는다. 못 찾으면 빈 글자
const HINT = [['삼겹|생고기|오겹|흑돼지', '삼겹살'], ['샤브', '소고기 샤브샤브'], ['통닭|치킨|닭강정', '치킨'], ['백숙|삼계', '삼계탕'], ['파스타|스파게티', '토마토 파스타'], ['스시|초밥', '초밥'], ['떡볶이', '떡볶이'], ['소바|메밀|모밀', '메밀국수'], ['마라', '마라탕'], ['곱창|대창', '곱창구이'], ['막창', '막창'], ['포케', '연어 포케'], ['샐러드|샐러디', '샐러드 볼'], ['김치찌개|김치찜', '김치찌개'], ['칼국수', '바지락 칼국수'], ['짬뽕', '짬뽕'], ['짜장|반점|중화', '짜장면'], ['돈[가까][스츠]|카츠|가츠', '돈가스'], ['버거', '햄버거'], ['커리|인도|네팔', '치킨 커리'], ['타코야키', '타코야키'], ['타코|멕시', '타코'], ['양꼬치', '양꼬치'], ['생선|고등어', '생선구이 백반'], ['김밥', '김밥'], ['오리', '오리구이'], ['평양냉면|함흥냉면|냉면', '물냉면'], ['막국수', '막국수'], ['족발', '족발'], ['보쌈', '보쌈'], ['찜닭', '찜닭'], ['닭갈비', '닭갈비'], ['갈비탕', '갈비탕'], ['갈비찜', '갈비찜'], ['소갈비|한우|소고기|등심', '소고기 소금구이'], ['갈비', '돼지갈비'], ['스테이크', '스테이크'], ['설[렁농]탕|곰탕', '설렁탕'], ['순대국|순댓국|국밥', '순대국밥'], ['순대', '순대'], ['부대', '부대찌개'], ['된장|청국장', '된장찌개'], ['순두부', '순두부찌개'], ['감자탕|해장국|뼈', '감자탕'], ['추어', '추어탕'], ['해물|꽃게|조개', '해물탕'], ['어묵|오뎅', '어묵탕'], ['라멘', '라멘'], ['우동', '우동'], ['쌀국수|베트남', '쌀국수'], ['태국|타이', '팟타이'], ['장어', '장어덮밥'], ['텐동', '텐동'], ['카레', '일본식 카레'], ['회|횟집|수산', '회덮밥'], ['피자', '피자'], ['만두', '만두'], ['딤섬', '딤섬'], ['토스트', '토스트'], ['샌드위치|써브웨이', '샌드위치'], ['베이글', '베이글 샌드위치'], ['브런치', '브런치 플레이트'], ['케밥', '케밥'], ['전집|파전|부침', '해물파전'], ['빈대떡', '빈대떡'], ['죽$|본죽', '채소죽'], ['국수', '잔치국수'], ['쌈밥', '쌈밥'], ['한식|밥집|백반|식당', '비빔밥']].map(([r, n]) => [new RegExp(r), n]);
export function guess(text) { const t = text || '', m = dishNames.filter(n => t.replace(/\s/g, '').includes(n.replace(/\s/g, ''))).sort((a, b) => b.length - a.length)[0]; return m || HINT.find(([r]) => r.test(t))?.[1] || ''; }
// 확정된 식당에 어울리는 그림: 고른 메뉴를 파는 게 드러나면 그 메뉴, 아니면 가게가 잘하는 음식
export function dishFor(plan, f) {
  const base = plan?.menus?.[0] || ''; if (!f) return base; const kind = f.kind || base, known = [f.menu, f.name].filter(Boolean).join(' ');
  if (!f.src && !f.kind) { const g = guess(f.name); return plan.menus.includes(g) || !g || g === '비빔밥' ? (plan.menus.includes(g) ? g : base) : g; }
  const g = guess(f.menu) || guess(f.name); return !g || g === '비빔밥' || known.replace(/\s/g, '').includes(kind.replace(/\s/g, '')) || !f.unsure ? kind : g;
}
