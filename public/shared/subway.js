// 지하철 예상 시간. 1~8호선 역 사이·환승은 서울교통공사 공식 소요시간, 나머지와 열차 기다리는 시간은 추정값이다.
import G from './subway-data.js';
export const REGION = { seoul: '서울·수도권', daegu: '대구·경산' };
const WALK = 180; // 공식 환승 시간이 없는 역의 환승 걷기(초, 추정)
const HUB = {
  seoul: '강남 홍대입구 합정 신촌 종로3가 을지로3가 명동 혜화 건대입구 성수 왕십리 잠실 사당 서울대입구 신림 영등포 여의도 용산 이태원 서울역 공덕 고속터미널 신사 선릉 교대 천호 노원 수유 창동 연신내 청량리 군자 가산디지털단지 구로디지털단지 신도림 목동 발산 김포공항 부천 부평 예술회관 인천대입구 정발산 의정부 구리 별내 서현 판교 정자 야탑 모란 안양 범계 인덕원 금정 수원 수원시청 영통 죽전 중앙 하남시청 광명사거리 평택 천안'.split(' '),
  daegu: '반월당 중앙로 동대구 두류 범어 수성못 상인 계명대 동천 신매 안심 영남대 경산 하양 칠곡운암 죽전 서대구'.split(' '),
};
const net = {};
for (const r in G) {
  const { st, ln, x } = G[r], idx = new Map(st.map((s, i) => [s[0], i])), nodes = [], at = st.map(() => []), adj = [];
  ln.forEach(([, label, wait, ids, t, oneWay], li) => {
    const base = nodes.length, loop = ids[0] === ids.at(-1), len = loop ? ids.length - 1 : ids.length;
    for (let i = 0; i < len; i++) { nodes.push({ s: ids[i], li, label, wait: wait * 60 }); adj.push([]); at[ids[i]].push(base + i); }
    t.forEach((sec, i) => { const a = base + i, b = base + (i + 1) % len; adj[a].push([b, sec, 0]); if (!oneWay) adj[b].push([a, sec, 0]); });
  });
  at.forEach((ns, s) => ns.forEach(a => ns.forEach(b => {
    if (a === b) return;
    const p = nodes[a].label, q = nodes[b].label, w = x[[s, ...[p, q].sort()].join('|')];
    adj[a].push([b, (w ?? (p === q ? 0 : WALK)) + nodes[b].wait, 1]);
  })));
  net[r] = { st, idx, nodes, at, adj, memo: new Map() };
}
export const stations = r => G[r].st.map(s => s[0]);
export const linesOf = r => { const m = new Map(); for (const [, label, , ids] of G[r].ln) { const s = m.get(label) || m.set(label, new Set()).get(label); ids.forEach(i => s.add(G[r].st[i][0])); } return [...m].map(([label, s]) => ({ label, st: [...s] })); };
// 호선 색: 위키백과 노선 틀의 값
const COLOR = {
  seoul: { '1호선': '0052a4', '2호선': '00a84d', '3호선': 'ef7c1c', '4호선': '00a4e3', '5호선': '996cac', '6호선': 'cd7c2f', '7호선': '747f00', '8호선': 'e6186c', '9호선': 'bdb092', 신분당선: 'd31145', 수인분당선: 'fabe00', 경의중앙선: '77c4a3', 경춘선: '178c72', 공항철도: '0090d2', 경강선: '0054a6', 서해선: '8fc31f', 우이신설선: 'b7c450', 신림선: '6789ca', 김포골드라인: 'a17800', 인천1호선: '8cadcb', 인천2호선: 'f06a00', 의정부경전철: 'fd8100', 에버라인: '56ad2d' },
  daegu: { '1호선': 'd93f5c', '2호선': '00aa80', '3호선': 'ffb100', 대경선: '0066b3' },
};
const lum = c => [0, 2, 4].reduce((s, i, k) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return s + [.2126, .7152, .0722][k] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
const short = l => /^\d호선$/.test(l) ? l[0] : ({ 공항철도: '공항', 김포골드라인: '김포골드', 의정부경전철: '의정부', 에버라인: '에버라인' })[l] || l.replace(/(호선|선)$/, '');
const LN = {};
// 호선마다 {label, short, color, text, parts}. parts는 노선 순서대로 늘어놓은 역이고, 갈라지는 곳은 따로 둔다
export const lines = r => LN[r] ||= [...G[r].ln.reduce((m, [, label, , ids]) => {
  const c = COLOR[r][label], l = m.get(label) || m.set(label, { label, short: short(label), color: '#' + c, text: 1.05 / (lum(c) + .05) >= 3.6 ? '#fff' : '#1d0f17', parts: [] }).get(label), had = new Set(l.parts.flat()), st = [...new Set(ids.map(i => G[r].st[i][0]))].filter(n => !had.has(n)); if (st.length) l.parts.push(st); return m;
}, new Map()).values()];
export const linesAt = (r, n) => lines(r).filter(l => l.parts.some(p => p.includes(n)));
export const coord = (r, n) => { const s = G[r].st.find(s => s[0] === n); return s && [s[1], s[2]]; };
// 지도에 그릴 노선 모양: 노선마다 [위도, 경도] 줄
export const tracks = r => G[r].ln.map(([, , , ids]) => ids.map(i => [G[r].st[i][1], G[r].st[i][2]]));
export const hasStation = (r, n) => !!net[r]?.idx.has(n);
export const stName = n => n.endsWith('역') ? n : n.replace(/\(.*\)$/, '') + '역';

// 한 역에서 모든 역까지: Map(역 번호 → {sec, tr})
function from(r, name) {
  const N = net[r]; if (N.memo.has(name)) return N.memo.get(name);
  const src = N.idx.get(name), dist = new Array(N.nodes.length).fill(Infinity), tr = new Array(N.nodes.length).fill(0), prev = [], done = new Set(), q = [];
  const push = (d, n) => { let i = q.push([d, n]) - 1; while (i) { const p = (i - 1) >> 1; if (q[p][0] <= q[i][0]) break; [q[p], q[i]] = [q[i], q[p]]; i = p; } };
  const pop = () => { const top = q[0], last = q.pop(); if (q.length) { q[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[i][0] <= q[c][0]) break; [q[c], q[i]] = [q[i], q[c]]; i = c; } } return top; };
  for (const n of N.at[src]) { dist[n] = N.nodes[n].wait; push(dist[n], n); }
  while (q.length) { const [d, n] = pop(); if (done.has(n)) continue; done.add(n); for (const [m, w, t] of N.adj[n]) if (d + w < dist[m]) { dist[m] = d + w; tr[m] = tr[n] + t; prev[m] = n; push(dist[m], m); } }
  const out = N.st.map((_, s) => { let b = { sec: Infinity, tr: 0 }; for (const n of N.at[s]) if (dist[n] < b.sec) b = { sec: dist[n], tr: tr[n], end: n }; return b; });
  out[src] = { sec: 0, tr: 0 }; out.prev = prev; N.memo.set(name, out); return out;
}
// a에서 b까지 지나는 역들의 [위도, 경도]
export function route(r, a, b) { if (!hasStation(r, a) || !hasStation(r, b)) return []; const N = net[r], t = from(r, a), l = []; for (let n = t[N.idx.get(b)].end; n !== undefined; n = t.prev[n]) if (l.at(-1) !== N.nodes[n].s) l.push(N.nodes[n].s); return l.reverse().map(i => [N.st[i][1], N.st[i][2]]); }
export function trip(r, a, b) { const t = from(r, a)[net[r].idx.get(b)]; return { min: Math.round(t.sec / 60), tr: t.tr }; }
const km = (a, b) => 6371 * Math.hypot((a[1] - b[1]) * Math.PI / 180, (a[2] - b[2]) * Math.PI / 180 * Math.cos(a[1] * Math.PI / 180));

// people: [{id, loc}] → 공평한 곳 최대 4곳 + 전체 시간이 가장 짧은 곳(겹치지 않으면)
export function rankPlaces(r, people, n = 4) {
  if (people.length < 2) return [];
  const N = net[r], all = HUB[r].map(name => {
    const per = people.map(p => ({ id: p.id, ...trip(r, p.loc, name) })), t = per.map(p => p.min), max = Math.max(...t), min = Math.min(...t), total = t.reduce((a, b) => a + b, 0), trs = per.reduce((a, p) => a + p.tr, 0);
    return { n: name, per, max, gap: max - min, total, avg: Math.round(total / t.length), tr: trs, score: max + total / t.length / 2 + (max - min) * .3 + trs / t.length * 3 };
  }).filter(p => Number.isFinite(p.total));
  all.sort((a, b) => a.score - b.score || a.total - b.total);
  const near = (a, b) => km(N.st[N.idx.get(a.n)], N.st[N.idx.get(b.n)]) < 2, got = [];
  for (const p of all) { if (got.length >= n) break; if (!got.some(g => near(g, p))) got.push(p); }
  const fast = all.reduce((a, b) => b.total < a.total ? b : a);
  if (!got.some(g => g.total === fast.total)) got.push(fast);
  const best = Math.min(...got.map(g => g.total));
  return got.map(({ score, ...p }, i) => ({ ...p, tag: [i === 0 && '가장 공평한 곳', p.total === best && '전체 이동시간이 가장 짧은 곳'].filter(Boolean) }));
}
// 내 위치에서 가장 가까운 역과 거리(m)
export function nearest(region, la, lo) { let b = null; for (const n of stations(region)) { const c = coord(region, n); if (!c) continue; const m = Math.hypot((c[0] - la) * 111200, (c[1] - lo) * 111320 * Math.cos(la * Math.PI / 180)); if (!b || m < b.m) b = { n, m: Math.round(m) }; } return b; }
