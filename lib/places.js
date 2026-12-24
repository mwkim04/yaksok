// 실제 식당 찾기. 공공자료(상가정보·인허가·인증 목록)에서만 고른다. 네이버 결과는 약관에 따라 섞지 않는다(lib/naver.js).
import { readFile } from 'node:fs/promises'; import { join } from 'node:path';
import { fits, avoids, CAT } from './match.js'; import { coord } from '../public/shared/subway.js';
const F = { BAEK: 1, MO: 2, GU: 4, GOOD: 8, CHAIN: 16, OPEN: 32 }, cache = {};
async function cell(name) {
  return cache[name] ||= (async () => {
    for (const base of [process.env.LAMBDA_TASK_ROOT, process.cwd()]) if (base) try { return JSON.parse(await readFile(join(base, 'lib/places', name + '.json'), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    return [];
  })().catch(e => { delete cache[name]; throw e; });
}
async function load(region, at) {
  const [a, b] = at, set = new Set([-.0085, .0085].flatMap(i => [-.0105, .0105].map(j => region + '_' + Math.floor((a + i) * 20) + '_' + Math.floor((b + j) * 20))));
  return (await Promise.all([...set].map(cell))).flat();
}
const RAD = Math.PI / 180;
export const meters = (la, lo, la2, lo2) => Math.round(Math.hypot((la - la2) * 111200, (lo - lo2) * 111320 * Math.cos(la * RAD)));
const won = n => Number(n).toLocaleString('ko-KR') + '원', key = s => s.replace(/<[^>]*>|\(.*?\)/g, '').replace(/[^0-9a-z가-힣]/gi, '').toLowerCase().replace(/(본점|직영점)$/, '');
const prices = s => s ? s.split(';').map(x => { const i = x.lastIndexOf(':'); return [x.slice(0, i), +x.slice(i + 1)]; }) : [];
const RANGE = 900;

export function rank(all, at, menus, { budget = 0, bad = [] }) {
  const out = [];
  for (const [name, c, la, lo, addr, dong, fl, dish, price] of all) {
    if (Math.abs(la / 1e5 - at[0]) > .0085 || Math.abs(lo / 1e5 - at[1]) > .0105) continue;
    const m = meters(at[0], at[1], la / 1e5, lo / 1e5); if (m > RANGE) continue;
    const pr = prices(price); let best = 0, kind = ''; for (const x of menus) { const f = fits(x, c, name, dish + ' ' + pr.map(p => p[0]).join(' ')); if (f > best) { best = f; kind = x; } }
    if (!best || avoids(bad, name + ' ' + dish) || (c === 'M' && bad.includes('매운 음식'))) continue;
    if (budget && pr.length && Math.min(...pr.map(p => p[1])) > budget) continue;
    const cert = (fl & F.BAEK ? 5 : 0) + (fl & F.MO ? 3.5 : 0) + (fl & F.GU ? 3.5 : 0) + (fl & F.GOOD ? 3 : 0);
    const score = Math.min(cert, 7) + (fl & F.OPEN ? 1 : 0) + [0, 0, 3, 4, 6][best] - m / 350 - (fl & F.CHAIN ? 3 : 0);
    out.push({ name, c, m, addr, dong, fl, dish, pr, kind, best, score });
  }
  return out.sort((a, b) => b.score - a.score);
}
const item = x => {
  const g = x.addr.split(' ')[0], why = [];
  if (x.fl & F.BAEK) why.push('정부가 오래된 좋은 가게로 뽑은 백년가게예요.');
  if (x.fl & F.MO) why.push('시·구청이 위생과 서비스를 보고 고른 모범음식점이에요.');
  if (x.fl & F.GU) why.push('시·구청이 맛집으로 소개한 곳이에요.');
  if (x.fl & F.GOOD) why.push('정부가 값이 싸다고 뽑은 착한가격업소예요.');
  const near = x.pr.filter(p => fits(x.kind, '', '', p[0])), shown = [...near, ...x.pr.filter(p => !near.includes(p))].slice(0, 3);
  return { src: 'gov', name: x.name, kind: x.kind, menu: shown.map(p => p[0]).join(', ') || x.dish, cat: CAT[x.c], price: shown.length ? shown.map(p => p[0] + ' ' + won(p[1])).join(', ') : null, address: x.addr + (x.dong ? ' (' + x.dong + ')' : ''), at: x.dong || g, m: x.m, reason: why.slice(0, 2).join(' '),
    tags: [x.fl & F.BAEK && '백년가게', x.fl & F.MO && '모범음식점', x.fl & F.GU && '구청 추천', x.fl & F.GOOD && '착한가격', x.fl & F.CHAIN && '체인점'].filter(Boolean),
    unsure: x.best < 3 ? CAT[x.c] + ' 가게예요. ' + x.kind + ' 메뉴가 있는지 지도에서 확인해 주세요.' : null };
};

// 정부와 시·구청이 고른 식당만. 백년가게는 수가 적어서 다른 메뉴(more)까지 넓혀서 찾고, 맨 앞에 둔다
async function best({ region, stations, menus, more = [], budget, bad = [], skip = [] }) {
  const used = new Set(skip.map(key)), out = [];
  for (const place of stations) {
    const at = coord(region, place), all = (await load(region, at)).filter(x => x[6] & (F.BAEK | F.MO | F.GU | F.GOOD)), o = { budget, bad }, l = rank(all, at, menus, o).filter(x => x.best >= 2);
    for (const x of rank(all.filter(x => x[6] & F.BAEK), at, more, o)) if (x.best >= 3 && !l.some(y => y.name === x.name)) l.push(x);
    out.push(...l.map(x => ({ ...item(x), place, baek: !!(x.fl & F.BAEK), score: x.score })));
  }
  return out.sort((a, b) => b.baek - a.baek || b.score - a.score).filter(x => { const k = key(x.name); return k && !used.has(k) && used.add(k); });
}
export const sameName = (a, b) => key(a) === key(b);
export function makePlaces() {
  return Object.assign(async ({ region, station, where, menus, budget, bad = [], skip = [], n = 5 }) => {
    const at = coord(region, station), all = await load(region, at), list = rank(all, at, menus, { budget, bad }), used = new Set(skip.map(key)), out = [];
    const add = x => { const k = key(x.name); if (!k || used.has(k) || out.length >= n) return; used.add(k); out.push(x); };
    if (menus.length > 1) for (let i = 0; i < n; i++) { const x = list.find(p => p.kind === menus[i % menus.length] && !used.has(key(p.name))); if (x) add(item(x)); }
    for (const x of list) { if (out.length >= n) break; add(item(x)); }
    return { items: out, more: list.filter(x => !used.has(key(x.name))).length };
  }, { best });
}
