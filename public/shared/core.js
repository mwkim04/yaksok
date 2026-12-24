// 날짜와 메뉴 계산. AI가 아니라 코드가 계산하므로 같은 입력이면 늘 같은 답이 나온다.
import { MENU, ALG, DIS, LIKE } from './menu.js';
export { MENU, ALG, DIS, LIKE };
export const W = '일월화수목금토';
export const COND = '단체석,예약 가능,주차,조용한 곳,늦게까지 영업'.split(',');
// 추천이 마음에 안 든 이유
export const WHY = { price: '너무 비싸요', far: '너무 멀어요', menu: '다른 메뉴로' };
export const BUDGET = [0, 10000, 15000, 20000, 25000, 30000, 50000];
export const MAX = 8;
export const daysIn = ([y, m]) => new Date(Date.UTC(y, m, 0)).getUTCDate();           // m은 1~12
export const dow = ([y, m], d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
export const ymd = ([y, m], d) => y * 10000 + m * 100 + d;
export const dayText = (mo, d) => mo[1] + '월 ' + d + '일 ' + W[dow(mo, d)] + '요일';
export const seoulToday = (t = Date.now()) => { const d = new Date(t + 9 * 36e5); return ymd([d.getUTCFullYear(), d.getUTCMonth() + 1], d.getUTCDate()); };

// tally: {날짜: [되는 사람, 안 되는 사람]}, count: 전체 인원
const WE = [1, 0, 0, 0, 0, 2, 2];   // 사정이 같으면 금·토, 일, 평일 순서
export function rankDays(mo, tally, count, today, n = 5) {
  const a = [];
  for (let d = 1; d <= daysIn(mo); d++) { if (ymd(mo, d) < today) continue; const [ok, no] = tally[d] || [0, 0]; if (ok) a.push({ d, w: dow(mo, d), ok, no, none: count - ok - no, all: ok === count }); }
  return a.sort((x, y) => y.all - x.all || (y.ok - 2 * y.no) - (x.ok - 2 * x.no) || x.no - y.no || WE[y.w] - WE[x.w] || x.d - y.d).slice(0, n);
}
// 날짜 체크가 끝났는지: 되는 날이 하나라도 있거나, 남은 날을 전부 안 된다고 했을 때. 안 되는 날만 몇 개 찍은 사람은 아직이다
export const dateDone = (d, mo, today) => { if (Object.values(d).includes('ok')) return true; let left = 0; for (let n = 1; n <= daysIn(mo); n++) if (ymd(mo, n) >= today) { if (d[n] !== 'no') return false; left++; } return left > 0; };
export const allowedMenus = bad => MENU.filter(m => !m.t.some(t => bad.includes(t)));
// likes: 사람마다 당기는 종류 목록. 되도록 여러 사람의 취향이 한 번씩 들어가게 고른다.
// seen: 이미 보여 준 메뉴(모자라면 다시 쓴다), skip: 절대 넣지 않을 메뉴
export function pickMenus(bad, likes, { seen = [], skip = [], n = 4 } = {}) {
  const all = allowedMenus(bad).filter(m => !skip.includes(m.n)), fresh = all.filter(m => !seen.includes(m.n));
  const pool = (fresh.length >= n ? fresh : [...fresh, ...all.filter(m => seen.includes(m.n))]).map(m => ({ m, who: likes.map((l, i) => l.some(k => m.k.includes(k)) ? i : -1).filter(i => i >= 0) }));
  const done = new Set(), out = [];
  while (pool.length && out.length < n) {
    let bi = 0, bv = -Infinity;
    pool.forEach((x, i) => { const v = x.who.filter(w => !done.has(w)).length * 10 + x.who.length - out.filter(o => o.k[0] === x.m.k[0]).length * .5; if (v > bv) { bv = v; bi = i; } });
    const x = pool.splice(bi, 1)[0]; x.who.forEach(w => done.add(w)); out.push({ n: x.m.n, k: x.m.k, like: x.who.length });
  }
  return out;
}
export const leaders = (ids, votes) => { const c = ids.map(id => votes[id] || 0), m = Math.max(0, ...c); return m ? ids.filter((_, i) => c[i] === m) : []; };
