// 컴퓨터 화면에서 보는 약도. 지도 서비스를 부르지 않고 역 좌표로 직접 그린다.
// 선은 지하철 노선이고, 강과 산은 대략적인 위치다.
import { coord, tracks, route, stations, stName } from './shared/subway.js';
import { face } from './pixel.js';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const GEO = {
  seoul: {
    // [이름, 폭(km), 최소 굵기, 이름 자리, 위도 경도 …]
    water: [['한강', .95, 9, [37.5125, 126.975], '37.79 126.55 37.765 126.62 37.745 126.665 37.7 126.675 37.655 126.705 37.615 126.785 37.595 126.818 37.5715 126.86 37.5565 126.881 37.5413 126.9028 37.5345 126.934 37.5243 126.9488 37.5147 126.9555 37.5105 126.9667 37.5095 126.985 37.5169 127.0058 37.53 127.019 37.5365 127.033 37.531 127.05 37.5215 127.074 37.5245 127.099 37.54 127.1105 37.5575 127.1152 37.571 127.135 37.5775 127.165 37.565 127.205 37.545 127.24 37.527 127.28 37.517 127.305 37.495 127.4 37.49 127.49 37.4 127.54 37.3 127.64 37.24 127.75'],
      ['북한강', .5, 6, null, '37.517 127.305 37.59 127.34 37.65 127.38 37.74 127.42 37.8 127.53 37.79 127.6 37.87 127.7'],
      ['중랑천', .12, 5, null, '37.76 127.04 37.72 127.049 37.686 127.05 37.664 127.052 37.643 127.061 37.62 127.069 37.6 127.072 37.585 127.072 37.57 127.073 37.5575 127.064 37.551 127.046 37.5385 127.027'],
      ['안양천', .12, 5, null, '37.553 126.884 37.5435 126.8874 37.53 126.888 37.514 126.8816 37.497 126.872 37.485 126.878 37.47 126.888 37.44 126.902 37.4 126.922'],
      ['탄천', .1, 5, null, '37.522 127.063 37.504 127.07 37.4986 127.0765 37.493 127.0975 37.48 127.115 37.45 127.122 37.41 127.118 37.36 127.108 37.32 127.105']],
    // [이름, 위도, 경도, 가로 반지름, 세로 반지름(km)]
    hills: [['북한산', 37.6587, 126.978, 3.6, 4.6], ['도봉산', 37.7, 127.015, 2, 2.2], ['수락산', 37.6985, 127.081, 1.6, 2.2], ['불암산', 37.662, 127.095, 1, 1.7], ['북악산', 37.597, 126.973, 2, 1.1], ['인왕산', 37.5847, 126.9578, .7, 1], ['남산', 37.5512, 126.9882, 1.1, .8], ['관악산', 37.4446, 126.964, 3, 2.6], ['우면산', 37.473, 127.008, 1.6, .7], ['청계산', 37.42, 127.042, 1.8, 3], ['아차산', 37.566, 127.102, .8, 1.6], ['남한산', 37.479, 127.181, 3, 2.6], ['계양산', 37.554, 126.714, 1.3, 1.1], ['북서울꿈의숲', 37.621, 127.041, .5, .5], ['서울숲', 37.5445, 127.0375, .5, .35], ['올림픽공원', 37.5207, 127.1215, .6, .5], ['광교산', 37.342, 127.018, 2.2, 3], ['수리산', 37.352, 126.896, 1.8, 2]],
  },
  daegu: {
    water: [['낙동강', .5, 8, null, '36.13 128.4 36.05 128.39 36 128.4 35.94 128.45 35.885 128.46 35.84 128.465 35.8 128.47 35.76 128.4 35.7 128.38'], ['금호강', .22, 7, [35.9, 128.635], '35.96 128.92 35.92 128.85 35.9 128.8 35.875 128.75 35.866 128.71 35.878 128.67 35.892 128.65 35.913 128.625 35.905 128.59 35.895 128.555 35.885 128.52 35.86 128.49 35.842 128.468'], ['신천', .08, 5, null, '35.78 128.625 35.82 128.62 35.845 128.607 35.868 128.606 35.885 128.6 35.904 128.592']],
    hills: [['팔공산', 36.005, 128.69, 7, 3.4], ['앞산', 35.822, 128.583, 2.6, 2], ['와룡산', 35.875, 128.51, 1.5, 1.3], ['두류공원', 35.849, 128.559, .7, .6], ['용지봉', 35.81, 128.665, 2.2, 1.8], ['최정산', 35.76, 128.66, 3, 2.4], ['함지산', 35.935, 128.565, 1.4, 1.1]],
  },
};
const RAD = Math.PI / 180, KM = 111.2;   // 위도 1도는 약 111km
const nums = t => { const a = t.split(' ').map(Number), o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
// 꺾인 줄을 부드러운 곡선으로 잇는다
const curve = p => { const f = v => v.toFixed(1); let d = 'M' + f(p[0][0]) + ' ' + f(p[0][1]); for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(f).join(' '); } return d; };

export function makeMap(box) {
  box.innerHTML = '<svg role="img"></svg><p class="mapcap"></p><div class="mapbtn"><button data-m="in" aria-label="지도 크게">+</button><button data-m="out" aria-label="지도 작게">−</button><button data-m="fit">다 보기</button></div><p class="mapmsg" hidden></p>';
  const svg = box.firstElementChild, cap = box.querySelector('.mapcap'), msg = box.querySelector('.mapmsg');
  let S = null, key = '', V = null, W = 0, H = 0, raf = 0, moved = false;   // V: 가운데 위도, 경도와 1도당 픽셀 수
  const cos = () => Math.cos((S.region === 'daegu' ? 35.87 : 37.55) * RAD), xy = ([la, lo]) => [W / 2 + (lo - V.lo) * cos() * V.k, H / 2 - (la - V.la) * V.k];
  function fit() {
    moved = false; const l = [...S.places.map(p => p.n), S.me].map(n => n && coord(S.region, n)).filter(Boolean); if (!l.length) l.push(...(S.region === 'daegu' ? [[35.91, 128.52], [35.82, 128.68]] : [[37.61, 126.88], [37.48, 127.1]]));
    const la = l.map(p => p[0]), lo = l.map(p => p[1]), a = Math.min(...la), b = Math.max(...la), c = Math.min(...lo), d = Math.max(...lo), pad = Math.min(120, W * .2);
    V = { la: (a + b) / 2, lo: (c + d) / 2, k: Math.max(600, Math.min((H - 230) / Math.max(b - a, .035), (W - pad * 2) / Math.max((d - c) * cos(), .035))) };
  }
  function paint() {
    raf = 0; W = box.clientWidth; H = box.clientHeight; if (!S || !W || !H) return; if (!V || !moved) fit();
    const G = GEO[S.region], km = V.k / KM, inside = (p, m = 60) => p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < H + m, crosses = l => { const x = l.map(p => p[0]), y = l.map(p => p[1]); return Math.max(...x) > -40 && Math.min(...x) < W + 40 && Math.max(...y) > -40 && Math.min(...y) < H + 40; };
    let h = '', txt = '';
    // 산과 숲: 가운데는 촘촘하고 가장자리는 성긴 점
    let dots = ''; for (const [n, la, lo, rx, ry] of G.hills) { const [cx, cy] = xy([la, lo]), a = rx * km, b = ry * km; if (cx + a < 0 || cx - a > W || cy + b < 0 || cy - b > H || a < 5) continue; const q = Math.max(7, Math.round(Math.max(a, b) / 22)), s = q * .64; for (let j = Math.ceil(-b / q); j * q <= b; j++) for (let i = Math.ceil(-a / q); i * q <= a; i++) { const r = (i * q / a) ** 2 + (j * q / b) ** 2; if (r > 1 || (r > .42 && (i + j) & 1)) continue; const x = cx + i * q, y = cy + j * q; if (x > -9 && x < W && y > -9 && y < H) dots += `M${x.toFixed(1)} ${y.toFixed(1)}h${s}v${s}h-${s}z`; } if (a > 26 && inside([cx, cy], 0)) txt += `<text class="geo" x="${cx.toFixed()}" y="${(cy + b + 17).toFixed()}">${n}</text>`; }
    h += `<path d="${dots}" fill="var(--hill)"/>`;
    for (const [n, w, min, at, p] of G.water) { const l = nums(p).map(xy); if (crosses(l)) h += `<path d="${curve(l)}" fill="none" stroke="var(--water)" stroke-width="${Math.max(min, w * km).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`; if (at) { const c = xy(at); if (inside(c, 0)) txt += `<text class="geo sea" x="${c[0].toFixed()}" y="${(c[1] + 5).toFixed()}">${n}</text>`; } }
    const roads = tracks(S.region).map(l => l.map(xy)).filter(crosses).map(curve).join(''), rw = Math.max(2.4, Math.min(8, km * .1));
    h += `<path d="${roads}" class="rd" stroke="var(--edge)" stroke-width="${(rw + 2.4).toFixed(1)}"/><path d="${roads}" class="rd" stroke="var(--road)" stroke-width="${rw.toFixed(1)}"/>` + txt;
    const focus = S.places.find(p => p.n === S.focus) || S.places[0];
    if (S.me && focus && S.me !== focus.n) { const d = curve(route(S.region, S.me, focus.n).map(xy)); h += `<path d="${d}" class="rd" stroke="var(--road)" stroke-width="${rw + 6}"/><path d="${d}" class="rd" stroke="var(--mark)" stroke-width="3.5" stroke-dasharray=".1 9"/>`; }
    // 이름표가 서로 겹치지 않는 자리를 찾는다
    const used = [[0, 0, 170, 52], [W - 175, 0, W, 62]], hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], free = r => used.every(u => !hit(r, u)) && r[0] > 4 && r[2] < W - 4 && r[1] > 4 && r[3] < H - 4;
    const pins = S.places.map((p, i) => ({ p, i, c: xy(coord(S.region, p.n)), r: p === focus ? 25 : 16 })); if (S.me) pins.push({ me: true, c: xy(coord(S.region, S.me)), r: 19 });
    pins.forEach(q => used.push([q.c[0] - q.r, q.c[1] - q.r, q.c[0] + q.r, q.c[1] + q.r])); let marks = '';
    for (const q of pins) { const [x, y] = q.c, t = q.me ? '내 출발역' : stName(q.p.n).replace(/역$/, ''), w = [...t].reduce((a, c) => a + (c === ' ' ? 4 : /[0-9a-z]/i.test(c) ? 9 : 14.5), 20), g = q.r + 7, P = [[x + g, y - 15], [x - g - w, y - 15], [x - w / 2, y + g], [x - w / 2, y - g - 30], [x + g - 6, y + 10], [x - g - w + 6, y + 10]], [bx, by] = P.find(([a, b]) => free([a, b, a + w, b + 30])) || P[0]; used.push([bx, by, bx + w, by + 30]);
      if (q.me) marks += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="18" fill="#fbf9ee"/>${face(S.seat, true, 2.4)}</g>`;
      else marks += `<g class="pin" data-pin="${esc(q.p.n)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${q.r}" fill="${q.p === focus ? '#e5ec86' : '#fbf9ee'}" stroke="#2b2c27" stroke-width="1.500"/><text x="${x.toFixed(1)}" y="${(y + (q.p === focus ? 8 : 5.5)).toFixed(1)}" font-size="${q.p === focus ? 22 : 16}">${q.i + 1}</text></g>`;
      marks += `<g class="tagm"${q.me ? '' : ' data-pin="' + esc(q.p.n) + '"'}><rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${w}" height="30" rx="5"/><text x="${(bx + w / 2).toFixed(1)}" y="${(by + 20.5).toFixed(1)}">${esc(t)}</text></g>`; }
    // 충분히 가까이 보면 역 이름도 나온다
    if (km > 56) for (const n of stations(S.region)) { const c = xy(coord(S.region, n)); if (!inside(c, 0) || used.some(u => hit([c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4], u))) continue; h += `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(rw / 2 + 1.5).toFixed(1)}" fill="var(--road)" stroke="var(--mark)" stroke-width="1.500"/>`; const w = n.length * 12, r = [c[0] - w / 2, c[1] + 6, c[0] + w / 2, c[1] + 21]; if (used.some(u => hit(r, u))) continue; used.push(r); h += `<text class="stn" x="${c[0].toFixed(1)}" y="${(c[1] + 18).toFixed(1)}">${esc(n.replace(/\(.*/, ''))}</text>`; }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h + marks;
  }
  const again = () => { raf ||= requestAnimationFrame(paint); };
  const zoom = (f, x = W / 2, y = H / 2) => { if (!V) return; const k = Math.max(500, Math.min(16000, V.k * f)), g = 1 / V.k - 1 / k; V.lo += (x - W / 2) / cos() * g; V.la -= (y - H / 2) * g; V.k = k; moved = true; again(); };
  new ResizeObserver(again).observe(box);
  let drag = null; svg.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, la: V.la, lo: V.lo, on: false }; });
  svg.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 4) return; drag.on = true; svg.setPointerCapture(e.pointerId); } V.lo = drag.lo - dx / cos() / V.k; V.la = drag.la + dy / V.k; moved = true; again(); });
  const drop = () => { drag = null; }; svg.addEventListener('pointerup', e => { const d = drag; drop(); if (d?.on) return; const p = e.target.closest('[data-pin]'); if (p) S.pick(p.dataset.pin); }); svg.addEventListener('pointercancel', drop);
  svg.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = box.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .004), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  svg.addEventListener('dblclick', e => { const b = box.getBoundingClientRect(); zoom(1.7, e.clientX - b.left, e.clientY - b.top); });
  box.querySelector('.mapbtn').addEventListener('click', e => { const m = e.target.dataset.m; if (m === 'fit') { fit(); again(); } else if (m) zoom(m === 'in' ? 1.5 : 1 / 1.5); });
  // d: { region, places: [{n}], me: 내 출발역, seat: 내 자리 번호, focus: 길을 보여 줄 역, msg, pick }
  return d => { const k = [d.region, d.me, ...d.places.map(p => p.n)].join(); if (k !== key) { key = k; moved = false; } S = d; cap.textContent = (d.region === 'daegu' ? '대구' : '서울') + ' 약도 · 흰 선은 지하철'; msg.textContent = d.msg || ''; msg.hidden = !d.msg; svg.setAttribute('aria-label', '약도. ' + (d.places.length ? '만날 곳 후보: ' + d.places.map((p, i) => i + 1 + ' ' + stName(p.n)).join(', ') : '후보가 아직 없어요')); again(); };
}
