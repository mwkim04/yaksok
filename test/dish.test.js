import test from 'node:test'; import assert from 'node:assert/strict';
import { MENU } from '../public/shared/menu.js'; import { dish, dishNames, dishFor, guess } from '../public/dish.js';
test('메뉴 150개 모두 그림이 있고 깨지지 않음', () => { assert.deepEqual([...dishNames].sort(), MENU.map(m => m.n).sort()); const all = new Set(); for (const m of MENU) { const d = dish(m.n); assert.ok(!/undefined|NaN|null/.test(d.h), m.n); assert.ok(d.bits.length); all.add(d.h); } assert.ok(all.size >= 145, all.size); });
test('확정한 식당에 맞는 그림', () => {
  const plan = { menus: ['삼겹살', '초밥'] }; assert.equal(dishFor(plan, null), '삼겹살'); assert.equal(dishFor(plan, { src: 'gov', name: '강남혜자초밥', kind: '초밥' }), '초밥');
  assert.equal(dishFor({ menus: ['바지락 칼국수'] }, { src: 'gov', name: '신암태양칼국수', kind: '바지락 칼국수' }), '바지락 칼국수');
  assert.equal(dishFor({ menus: ['비빔밥'] }, { src: 'gov', name: '연희동할머니네', kind: '비빔밥', menu: '생선구이정식', unsure: '확인' }), '생선구이 백반');
  assert.equal(dishFor(plan, { name: '우리동네 피자' }), '피자'); assert.equal(dishFor(plan, { name: '아무개네' }), '삼겹살'); assert.equal(dishFor(plan, { name: '한국식당' }), '삼겹살'); assert.equal(guess('부산돼지국밥'), '돼지국밥');
  assert.ok(!dish('물냉면').hot && dish('김치찌개').hot);
});
