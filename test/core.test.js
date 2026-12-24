import test from 'node:test'; import assert from 'node:assert/strict';
import { rankDays, allowedMenus, pickMenus, MENU, ALG, DIS, daysIn, dow, seoulToday, leaders } from '../public/shared/core.js';
import { trip, rankPlaces, stations } from '../public/shared/subway.js';
test('날짜: 모두 되는 날이 먼저, 지난 날은 빠짐, 아직 체크 안 한 사람은 되는 사람으로 세지 않음', () => {
  const a = rankDays([2027, 1], { 3: [5, 0], 10: [1, 0], 12: [5, 0], 13: [4, 1], 14: [0, 5] }, 5, 20270105);
  assert.deepEqual(a.map(x => x.d), [12, 13, 10]); assert.equal(a[0].all, true); assert.equal(a[2].all, false); assert.equal(a[2].none, 4);
  const all = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [i + 1, [4, 0]])); assert.deepEqual(rankDays([2027, 1], all, 4, 20270105).map(x => x.d), [8, 9, 15, 16, 22]);
});
test('달력 계산', () => { assert.equal(daysIn([2028, 2]), 29); assert.equal(dow([2026, 12], 24), 4); assert.equal(seoulToday(Date.UTC(2026, 11, 24, 15, 1)), 20261225); });
test('메뉴: 체크한 재료가 든 메뉴는 하나도 안 나옴', () => { for (const x of [...ALG, ...DIS]) assert.ok(allowedMenus([x]).every(m => !m.t.includes(x)), x); assert.ok(pickMenus(['새우'], [['면'], ['고기']], { n: 200 }).every(m => !MENU.find(y => y.n === m.n).t.includes('새우'))); });
test('메뉴: 서로 다른 취향이 골고루 들어감', () => { const m = pickMenus([], [['면'], ['분식'], ['밥']], { n: 4 }); for (const k of ['면', '분식', '밥']) assert.ok(m.some(x => x.k.includes(k)), k); });
test('지하철: 공식 구간 합계와 맞고, 모든 역이 이어짐', () => { const t = trip('seoul', '강남', '잠실').min; assert.ok(t >= 12 && t <= 18, String(t)); for (const r of ['seoul', 'daegu']) { const s = stations(r); for (const n of s) assert.ok(Number.isFinite(trip(r, s[0], n).min), n); } });
test('장소: 첫 후보는 한 사람만 유난히 멀지 않고, 가장 빠른 곳도 표시됨', () => {
  const p = rankPlaces('seoul', [{ id: 1, loc: '노원' }, { id: 2, loc: '부천' }, { id: 3, loc: '수원' }]); assert.ok(p.length >= 3 && p.length <= 5); assert.ok(p[0].tag.includes('가장 공평한 곳')); assert.ok(p.some(x => x.tag.includes('전체 이동시간이 가장 짧은 곳')));
  const fast = p.find(x => x.tag.includes('전체 이동시간이 가장 짧은 곳')); assert.ok(p.every(x => x.total >= fast.total)); assert.equal(rankPlaces('seoul', [{ id: 1, loc: '노원' }]).length, 0);
});
test('동점 처리', () => { assert.deepEqual(leaders(['a', 'b', 'c'], { a: 2, b: 2, c: 1 }), ['a', 'b']); assert.deepEqual(leaders(['a'], {}), []); });

test('내 위치에서 가장 가까운 역', async () => { const { nearest } = await import('../public/shared/subway.js'); assert.equal(nearest('seoul', 37.5886, 127.0060).n, '한성대입구'); assert.equal(nearest('seoul', 37.4979, 127.0276).n, '강남'); assert.ok(nearest('seoul', 35.1, 129.0).m > 5000); });
