import test from 'node:test'; import assert from 'node:assert/strict'; import { readdir, readFile } from 'node:fs/promises';
import { makePlaces, rank, meters } from '../lib/places.js'; import { fits, ruleFor } from '../lib/match.js'; import { MENU } from '../public/shared/menu.js'; import { makeNaver } from '../lib/naver.js'; import { coord } from '../public/shared/subway.js';
const find = makePlaces();
test('메뉴 150개 모두 찾는 규칙이 있음', () => { assert.equal(MENU.length, 150); for (const m of MENU) assert.ok(ruleFor(m.n), m.n); });
test('다른 음식 파는 집은 안 나옴', () => { assert.equal(fits('추어탕', 'Q', '이문설농탕', '설렁탕'), 0); assert.equal(fits('추어탕', 'k', '남원추어탕'), 4); assert.ok(fits('김치찌개', 'Q', '부대찌개집') < fits('김치찌개', 'Q', '김치찌개집')); assert.equal(fits('치킨', 'A', '깡통닭갈비'), 0); assert.equal(fits('돼지갈비', 'k', '이팔사팔', '소갈비살'), 0); assert.equal(fits('삼겹살', 'A', '고기집'), 2); assert.equal(fits('타코', 'z', '타코야키집'), 0); assert.equal(fits('초밥', 'C', '굽네치킨'), 0); });
test('자료에 이상한 값이 없음', async () => {
  let n = 0; for (const f of (await readdir('lib/places')).filter(f => f.endsWith('.json'))) for (const x of JSON.parse(await readFile('lib/places/' + f, 'utf8'))) { n++; assert.equal(x.length, 9, f); assert.ok(x[0] && x[1].length === 1 && x[2] > 35e5 && x[2] < 39e5 && x[3] > 125e5 && x[3] < 130e5 && x[4], f + JSON.stringify(x)); if (x[8]) for (const p of x[8].split(';')) assert.match(p, /:\d+$/); }
  assert.ok(n > 1e5, n);
});
test('가까운 진짜 가게, 인증받은 집 먼저, 예산 넘으면 뺌, 본 곳은 안 나옴', async () => {
  const a = await find({ region: 'seoul', station: '혜화', where: '혜화역', menus: ['삼겹살'] }); assert.equal(a.items.length, 5); assert.ok(a.items.every(x => x.m <= 900 && x.address.length > 5));
  const b = await find({ region: 'seoul', station: '혜화', where: '혜화역', menus: ['삼겹살'], skip: a.items.map(x => x.name) }); assert.ok(!b.items.some(x => a.items.some(y => y.name === x.name)));
  const at = coord('seoul', '혜화'), row = (n, fl, price = '') => [n, 'A', Math.round(at[0] * 1e5), Math.round(at[1] * 1e5), '종로구 대학로 1', '혜화동', fl, '', price];
  const r = rank([row('가까운집', 32), row('모범집', 34), row('체인집', 48), row('비싼집', 40, '삼겹살:30000')], at, ['삼겹살'], { budget: 20000 }).map(x => x.name); assert.deepEqual(r, ['모범집', '가까운집', '체인집']);
});
test('네이버: 순서와 내용을 그대로, 키는 헤더로만, 이상한 링크는 뺌, 오류는 그대로 알림', async () => {
  const got = [], items = [{ title: 'ㄴ <b>삼겹살</b>&amp;집', category: '한식', address: '지번', roadAddress: '도로명', link: 'https://a.b' }, { title: 'ㄱ카페', category: '카페', address: '지번2', roadAddress: '', link: 'javascript:1' }];
  const f = makeNaver({ id: 'I', secret: 'S', fetch: async (u, o) => { got.push([String(u), o.headers]); return Response.json({ items }); } });
  assert.deepEqual(await f('혜화역 삼겹살'), [{ name: 'ㄴ 삼겹살&집', cat: '한식', address: '도로명', link: 'https://a.b' }, { name: 'ㄱ카페', cat: '카페', address: '지번2', link: '' }]);
  assert.ok(got[0][0].includes('sort=comment') && !/KEY|secret/i.test(got[0][0])); assert.equal(got[0][1]['X-NCP-APIGW-API-KEY'], 'S'); await assert.rejects(makeNaver({ id: 'I', secret: 'S', fetch: async () => new Response('', { status: 429 }) })('q'), { status: 429 });
});
test('좌표 거리', () => { const [a, b] = [coord('seoul', '혜화'), coord('seoul', '동대문')]; const m = meters(...a, ...b); assert.ok(m > 1000 && m < 1800, m); });
test('못 먹는 음식이 드러난 집은 안 나옴', async () => { for (const station of ['신도림', '혜화', '강남', '노원']) { const r = await find({ region: 'seoul', station, where: station, menus: ['소고기 샤브샤브', '김치찌개'], bad: ['매운 음식', '새우', '내장류'], n: 20 }); assert.ok(r.items.length > 3); assert.ok(!r.items.some(x => /마라|매운|새우|곱창|순대/.test(x.name)), JSON.stringify(r.items.map(x => x.name))); } });
test('여러 역·메뉴에서 빈손이 드묾', async () => { const st = ['혜화', '강남', '신도림', '사당', '왕십리', '노원', '수원', '부평'], no = []; let k = 0; for (const s of st) for (const m of MENU) { k++; if (!(await find({ region: 'seoul', station: s, where: s, menus: [m.n] })).items.length) no.push(s + ' ' + m.n); } console.log('빈 결과', no.length + '/' + k, no.slice(0, 40).join(', ')); assert.ok(no.length / k < .15); });
