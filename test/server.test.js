import test from 'node:test'; import assert from 'node:assert/strict';
import { makeServer } from '../lib/server.js'; import { memStore } from '../lib/store.js'; import { fakeAi, fakeClient } from './fake-ai.js'; import { makeAi } from '../lib/ai.js'; import { fakeNaver } from './fake-naver.js';
const T0 = Date.UTC(2026, 11, 24, 3), tok = n => ('tok' + n).padEnd(32, 'x');
function setup({ kind, delay = 0, ...o } = {}) {
  let t = T0; const store = memStore(delay), jobs = []; const ai = kind && fakeAi(kind);
  const s = makeServer({ store, mode: kind ? 'live' : 'basic', now: () => t, kick: async (c, j) => { jobs.push([c, j]); }, ...o });
  const call = async (n, m, p, body, h = {}) => { const r = await s.handle(new Request('http://x/api/' + p, { method: m, headers: { authorization: 'Bearer ' + tok(n), ...h }, body: m === 'POST' ? JSON.stringify(body || {}) : undefined })); return { st: r.status, ...(await r.json()) }; };
  return { s, store, call, jobs, ai, go: d => { t += d; } };
}
const room = async (x, n = 3, o = {}) => { const r = await x.call(1, 'POST', 'rooms', { nick: '가', month: [2027, 1], ...o }); for (let i = 2; i <= n; i++) assert.equal((await x.call(i, 'POST', `rooms/${r.code}/join`, { nick: '나'.repeat(i) })).st, 200); return r.code; };
const planned = async (x, n = 2) => { const c = await room(x, n); for (let i = 1; i <= n; i++) await x.call(i, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, f: i === 1 ? ['새우'] : [], loc: i === 1 ? '노원' : '사당' }); const v = await x.call(1, 'GET', 'rooms/' + c); const p = await x.call(1, 'POST', `rooms/${c}/plan`, { day: 9, place: v.places[0].n, menus: [v.menus[0].n], time: '18:30', budget: 20000, cond: ['주차'] }); assert.equal(p.st, 200, p.error); return c; };

test('여덟 명이 동시에 들어오고 저장해도 하나도 안 사라짐', async () => {
  const x = setup({ delay: 4 }), c = await room(x, 1);
  const j = await Promise.all([2, 3, 4, 5, 6, 7, 8].map(i => x.call(i, 'POST', `rooms/${c}/join`, { nick: 'n' + i }))); assert.ok(j.every(r => r.st === 200), JSON.stringify(j.map(r => r.error)));
  await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(i => x.call(i, 'POST', `rooms/${c}/me`, { d: { 9: 'ok', [i + 9]: 'no' } })));
  const v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.members.length, 8); assert.deepEqual(v.tally[9], [8, 0]); assert.equal(v.days[0].all, true);
  assert.equal((await x.call(9, 'POST', `rooms/${c}/join`, { nick: '아홉' })).code, 'full');
});
test('같은 이름은 거절, 같은 기기는 다시 들어와도 한 명', async () => { const x = setup(), c = await room(x, 2); assert.equal((await x.call(3, 'POST', `rooms/${c}/join`, { nick: '가' })).code, 'dupname'); await x.call(2, 'POST', `rooms/${c}/join`, { nick: '딴이름' }); assert.equal((await x.call(1, 'GET', 'rooms/' + c)).members.length, 2); });
test('남의 음식·역·비밀번호는 응답에 없음', async () => {
  const x = setup(), c = await room(x, 3); await x.call(2, 'POST', `rooms/${c}/me`, { f: ['땅콩'], etc: '키위', loc: '강남' }); const v = await x.call(1, 'GET', 'rooms/' + c), s = JSON.stringify(v);
  assert.deepEqual(v.bad, ['땅콩']); assert.ok(!s.includes('tok')); assert.ok(!JSON.stringify(v.members).includes('땅콩')); assert.ok(!s.includes('강남')); assert.equal((await x.call(5, 'GET', 'rooms/' + c)).members, undefined);
});
test('역은 바로 고르고 지울 수 있고, 건너뛰어도 체크는 끝난 것으로 셈', async () => { const x = setup(), c = await room(x, 1), me = b => x.call(1, 'POST', `rooms/${c}/me`, b); let v = await me({ loc: '강남' }); assert.equal(v.me.loc, '강남'); assert.equal(v.members[0].loc, true); v = await me({ loc: '' }); assert.equal(v.me.loc, ''); assert.equal(v.members[0].loc, false); v = await me({ loc: '', done: 'loc' }); assert.equal(v.members[0].loc, true); assert.equal((await me({ loc: '없는역' })).st, 400); v = await me({ loc: '강남', done: ['food', 'loc'] }); assert.equal(v.members[0].food && v.members[0].loc, true); });
test('이상한 입력은 거름', async () => {
  const x = setup(), c = await room(x, 1); const v = await x.call(1, 'POST', `rooms/${c}/me`, { d: { 99: 'ok', 5: 'zzz', 6: 'ok', __proto__: 1 }, f: ['없는것', '새우'], l: 'x', etc: '<b>' + 'ㅋ'.repeat(99) }); assert.deepEqual(v.me.d, { 6: 'ok' }); assert.deepEqual(v.me.f, ['새우']); assert.ok(v.me.etc.length <= 40 && !v.me.etc.includes('<'));
  assert.equal((await x.call(1, 'POST', `rooms/${c}/food`, { name: 'a', url: 'javascript:alert(1)' })).st, 400); assert.equal((await x.call(1, 'POST', `rooms/${c}/__proto__`, {})).st, 404); assert.equal((await x.call(1, 'GET', 'rooms/ZZZZZZ')).code, 'noroom'); assert.equal((await x.call(1, 'POST', 'rooms', { nick: '가', month: [2020, 1] })).st, 400);
  assert.equal((await x.call(1, 'POST', `rooms/${c}/me`, {}, { origin: 'http://evil.com' })).st, 403);
});
test('방장만 확정·내보내기, 내보내면 표도 빠짐', async () => {
  const x = setup(), c = await room(x, 3); await x.call(2, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' } }); await x.call(2, 'POST', `rooms/${c}/vote`, { kind: 'date', id: '9', on: true }); let v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.votes.date[9], 1); const two = v.members[1].id;
  for (const p of ['plan', 'find', 'final']) assert.equal((await x.call(2, 'POST', `rooms/${c}/${p}`, {})).st, 403); assert.equal((await x.call(2, 'POST', `rooms/${c}`, { kick: v.members[2].id })).st, 403);
  v = await x.call(1, 'POST', `rooms/${c}`, { kick: two }); assert.equal(v.members.length, 2); assert.deepEqual(v.votes.date, {}); assert.equal((await x.call(2, 'POST', `rooms/${c}/me`, {})).code, 'notmember');
});
test('방장이 나가면 다음 사람이 방장, 모두 나가면 방 삭제', async () => { const x = setup(), c = await room(x, 2); await x.call(1, 'POST', `rooms/${c}`, { leave: true }); assert.equal((await x.call(2, 'GET', 'rooms/' + c)).me.host, true); await x.call(2, 'POST', `rooms/${c}`, { leave: true }); assert.equal((await x.call(2, 'GET', 'rooms/' + c)).st, 404); });
test('실제 식당: 처음부터 최종까지, 표 받은 곳은 남고 나머지만 바뀜', async () => {
  const x = setup(), c = await planned(x); assert.equal((await x.call(1, 'POST', `rooms/${c}/ai`)).st, 409);
  let v = await x.call(1, 'POST', `rooms/${c}/find`); assert.equal(v.st, 200, v.error); assert.ok(v.foods.length >= 3); assert.ok(v.foods.every(f => f.src === 'gov' && f.address && f.m <= 900 && !f.name.includes('예시'))); assert.equal(x.jobs.length, 0);
  const keep = v.foods[1], old = v.foods.filter(f => f !== keep).map(f => f.name); await x.call(2, 'POST', `rooms/${c}/vote`, { kind: 'food', id: keep.id, on: true });
  v = await x.call(2, 'POST', `rooms/${c}/food`, { name: '우리가 아는 집', url: '여기 https://example.com/a' }); const f = v.foods.at(-1); assert.equal(v.votes.food[f.id], 1); assert.equal(f.url, 'https://example.com/a');
  v = await x.call(1, 'POST', `rooms/${c}/find`); assert.ok(v.foods.some(f => f.id === keep.id)); assert.equal(v.votes.food[keep.id], 1); assert.ok(v.foods.some(y => y.id === f.id)); if (v.found.more) assert.ok(!v.foods.some(f => old.includes(f.name)));
  await x.call(1, 'POST', `rooms/${c}/vote`, { kind: 'food', id: f.id, on: true }); v = await x.call(1, 'POST', `rooms/${c}/final`, { id: f.id }); assert.equal(v.final.votes, 2); assert.equal((await x.call(2, 'POST', `rooms/${c}/vote`, { kind: 'food', id: f.id, on: false })).st, 409); assert.equal((await x.call(1, 'POST', `rooms/${c}/find`)).st, 409);
});
test('네이버: 결과는 저장 안 함, 골라 올린 것만 저장, 21일 뒤 삭제, 거짓 항목 거절', async () => {
  const calls = [], x = setup({ naver: fakeNaver(calls) }), c = await room(x, 2, { month: [2027, 2] }); await x.call(1, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' } }); let v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.naver, true); assert.equal((await x.call(1, 'GET', `rooms/${c}/naver`)).st, 409);
  v = await x.call(1, 'POST', `rooms/${c}/plan`, { day: 9, place: '혜화', menus: [v.menus[0].n] }); assert.equal(v.st, 200, v.error); const n = await x.call(2, 'GET', `rooms/${c}/naver`); assert.equal(n.lists[0].items.length, 5); assert.equal((await x.call(9, 'GET', `rooms/${c}/naver`)).st, 403);
  const raw = async () => JSON.stringify((await x.store.get('room/' + c)).data); assert.ok(!(await raw()).includes('가짜')); assert.ok(calls.every(q => q.startsWith('혜화역 ')));
  const it = n.lists[0].items[1], body = { menu: n.lists[0].menu, name: it.name, address: it.address }; assert.equal((await x.call(2, 'POST', `rooms/${c}/pick`, { ...body, name: '지어낸 집' })).st, 409);
  await x.call(2, 'POST', `rooms/${c}/pick`, body); v = await x.call(1, 'POST', `rooms/${c}/pick`, body); assert.equal(v.foods.length, 1); assert.equal(v.votes.food[v.foods[0].id], 2); assert.ok(!(await raw()).includes('첫째집'));
  v = await x.call(1, 'POST', `rooms/${c}/find`); assert.ok(v.foods.some(f => f.src === 'gov') && v.foods.some(f => f.src === 'naver')); v = await x.call(1, 'POST', `rooms/${c}/final`, { id: v.foods.find(f => f.src === 'naver').id }); assert.equal(v.final.name, it.name);
  x.go(22 * 864e5); v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.final, null); assert.equal(v.expired, true); await x.s.purge(); assert.ok(!(await raw()).includes('가짜'));
});
test('뺀 식당은 그 방에서 다시 안 나옴', async () => { const x = setup(), c = await planned(x); let v = await x.call(1, 'POST', `rooms/${c}/find`); const g = v.foods[0]; assert.equal((await x.call(2, 'POST', `rooms/${c}/food`, { remove: g.id })).foods.length, v.foods.length); await x.call(1, 'POST', `rooms/${c}/food`, { remove: g.id }); for (let i = 0; i < 12; i++) { v = await x.call(1, 'POST', `rooms/${c}/find`); assert.ok(!v.foods.some(f => f.name === g.name)); } });
test('확정 뒤에 못 먹는 음식이 추가되면 알려 줌', async () => { const x = setup(), c = await planned(x); const v0 = await x.call(1, 'GET', 'rooms/' + c); const { MENU } = await import('../public/shared/menu.js'); const t = MENU.find(m => m.n === v0.plan.menus[0]).t[0]; const v = await x.call(2, 'POST', `rooms/${c}/me`, { f: [t], d: { 9: 'no' } }); assert.equal(v.planOld.length, 2); });
test('AI 연결: 검색에 없던 출처·없는 메뉴·중복은 버림, 이름과 역은 안 보냄', async () => {
  const calls = [], ai = makeAi({ client: fakeClient('ok', calls) }), x = setup({ kind: 'ok' }), c = await planned(x); await x.call(2, 'POST', `rooms/${c}/me`, { etc: '키위' }); let v = await x.call(1, 'POST', `rooms/${c}/ai`); assert.equal(v.ai.status, 'queued'); assert.equal((await x.call(1, 'POST', `rooms/${c}/ai`)).st, 409);
  await x.s.runJob(...x.jobs[0], ai); v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.ai.status, 'done'); assert.equal(v.foods.length, 3); assert.ok(v.foods.every(f => !['가상식당 3', '가상식당 4', '가상식당 5', '가상식당 7'].includes(f.name))); assert.ok(v.foods.every(f => f.checks.every(c => c.r === '?' ? !c.url : c.url.startsWith('https://blog.example.com/')))); assert.equal(v.ai.left, 2);
  const p = calls[0].messages[0].content; assert.ok(p.includes('키위') && p.includes('새우')); assert.ok(!p.includes('노원') && !p.includes('나나')); await assert.rejects(x.s.runJob(...x.jobs[0], ai)); assert.equal(calls.length, 1); await assert.rejects(x.s.runJob(c, undefined, ai));
});
test('AI 이어하기(pause)와 실패·거절·빈 결과', async () => {
  for (const [k, st] of [['pause', 'done'], ['fail', 'error'], ['refusal', 'error'], ['empty', 'empty']]) { const x = setup({ kind: k }), c = await planned(x); await x.call(1, 'POST', `rooms/${c}/food`, { name: '직접' }); await x.call(1, 'POST', `rooms/${c}/ai`); await x.s.runJob(...x.jobs[0], x.ai); const v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.ai.status, st, k); assert.ok(v.foods.some(f => f.name === '직접')); if (st === 'error') assert.ok(v.ai.msg); }
});
test('AI 횟수 제한과 멈춘 검색 풀기', async () => {
  const x = setup({ kind: 'ok', dailyMax: 4 }), c = await planned(x); for (let i = 0; i < 3; i++) { assert.equal((await x.call(1, 'POST', `rooms/${c}/ai`)).st, 200); x.go(6 * 60e3); assert.equal((await x.call(1, 'GET', 'rooms/' + c)).ai.status, 'error'); } assert.equal((await x.call(1, 'POST', `rooms/${c}/ai`)).st, 429);
  const d = await planned(x); assert.equal((await x.call(1, 'POST', `rooms/${d}/ai`)).st, 200); x.go(6 * 60e3); assert.equal((await x.call(1, 'POST', `rooms/${d}/ai`)).st, 429);
});
test('기간이 지난 방은 안 열리고 지워짐', async () => { const x = setup(), c = await room(x, 1); x.go(50 * 864e5); assert.equal((await x.call(1, 'GET', 'rooms/' + c)).st, 404); assert.equal(await x.s.purge(), 1); });
test('예시 방은 가상 인원으로 바로 결과가 나옴', async () => { const x = setup(); for (const region of ['seoul', 'daegu']) { const r = await x.call(1, 'POST', 'rooms', { nick: '나', month: [2027, 1], sample: true, region }); assert.equal(r.members.length, 5); assert.ok(r.days.length && r.places.length >= 3 && r.menus.length === 4); } });
test('메뉴 다시 뽑기: 표 받은 메뉴는 남고 나머지는 바뀜', async () => { const x = setup(), c = await room(x, 1); let v = await x.call(1, 'GET', 'rooms/' + c); const [a, b] = v.menus.map(m => m.n); await x.call(1, 'POST', `rooms/${c}/vote`, { kind: 'menu', id: a, on: true }); v = await x.call(1, 'POST', `rooms/${c}/reroll`); const n = v.menus.map(m => m.n); assert.ok(n.includes(a) && !n.includes(b) && n.length === 4); });
test('네이버: 결과가 없으면 넓은 말로 한 번 더 찾고, 쓴 검색어를 알려 줌', async () => { const x = setup({ naver: async q => q.endsWith(' 브런치') ? [{ name: 'ㄱ', cat: '양식', address: '주소', link: '' }] : [] }), c = await planned(x); const d = (await x.store.get('room/' + c)); d.data.plan.menus = ['감자 수프']; await x.store.set('room/' + c, d.data, { onlyIfMatch: d.etag }); const n = await x.call(2, 'GET', `rooms/${c}/naver`); assert.ok(n.lists[0].query.endsWith('브런치')); assert.equal((await x.call(2, 'POST', `rooms/${c}/pick`, { menu: '감자 수프', name: 'ㄱ', address: '주소' })).foods[0].kind, '감자 수프'); });

test('비워 둔 날은 안 되는 날로 세고, 모두 되는 날이 있으면 그중에서만 고름', async () => {
  const x = setup(), c = (await x.call(1, 'POST', 'rooms', { nick: '가', month: [2027, 1] })).code; await x.call(2, 'POST', `rooms/${c}/join`, { nick: '나' });
  let v = await x.call(1, 'POST', `rooms/${c}/me`, { d: { 9: 'ok', 16: 'ok', 20: 'ok' } }); assert.equal(v.days[0].all, false); assert.equal(v.days[0].none, 1);
  v = await x.call(2, 'POST', `rooms/${c}/me`, { d: { 16: 'ok', 20: 'ok', 23: 'ok', 9: 'no' } }); assert.deepEqual(v.days.map(d => d.d), [16, 20]); assert.deepEqual(v.tally[23], [1, 1]); assert.deepEqual(v.tally[24], [0, 2]);
  v = await x.call(2, 'POST', `rooms/${c}/me`, { d: { 16: '', 20: '' } }); assert.ok(!v.days.some(d => d.all)); assert.ok(v.days.every(d => d.none === 0 && d.no === 1));
});
test('AI 조사: 장소와 식당을 함께 고르고, 방장이 눌러야 확정됨', async () => {
  const x = setup({ kind: 'ok' }), c = await room(x, 5); for (let i = 1; i <= 5; i++) await x.call(i, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc: ['노원', '사당', '잠실', '부천', '혜화'][i - 1] });
  assert.equal((await x.call(2, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00' })).st, 403); assert.equal((await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9 })).st, 400);
  await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00', budget: 25000 }); await x.s.runJob(...x.jobs[0], x.ai); let v = await x.call(2, 'GET', 'rooms/' + c);
  const L = v.foods.filter(f => f.pick); assert.equal(v.plan, null); assert.equal(v.pick.by, 'ai'); assert.ok(L.length >= 2 && L.length <= 3 && L.every(f => v.places.some(p => p.n === f.place))); const f = L.find(i => i.name === '가상식당 1'), by = Object.fromEntries(f.checks.map(k => [k.what, k.r])); assert.deepEqual(by, { 가격: 'ok', 영업시간: 'ok', 단체석: '?' });
  v = await x.call(2, 'POST', `rooms/${c}/vote`, { kind: 'food', id: f.id, on: true }); assert.equal(v.votes.food[f.id], 1); assert.equal((await x.call(2, 'POST', `rooms/${c}/final`, { id: f.id })).st, 403);
  v = await x.call(1, 'POST', `rooms/${c}/final`, { id: f.id }); assert.equal(v.final.name, f.name); assert.deepEqual([v.plan.day, v.plan.place, v.plan.menus[0], v.set.time, v.set.budget], [9, f.place, f.kind, '19:00', 25000]);
  v = await x.call(1, 'POST', `rooms/${c}/final`, { undo: true }); assert.equal(v.plan, null); assert.equal(v.foods.filter(f => f.pick).length, L.length); v = await x.call(1, 'POST', `rooms/${c}/plan`, { day: 9, place: v.places[0].n, menus: [v.menus[0].n] }); assert.equal(v.foods.length, 0);
});
test('AI 조사: 체크가 바뀌면 추천을 숨기고, 후보에 없는 곳은 거절, 먼저 확정하면 버림', async () => {
  const go = async kind => { const x = setup({ kind }), c = await room(x, 2); for (let i = 1; i <= 2; i++) await x.call(i, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc: i === 1 ? '노원' : '사당' }); await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00' }); return [x, c]; };
  let [x, c] = await go('ok'); await x.s.runJob(...x.jobs[0], x.ai); let v = await x.call(1, 'GET', 'rooms/' + c); assert.ok(v.pick); const { MENU } = await import('../public/shared/menu.js'); const f0 = v.foods[0]; v = await x.call(2, 'POST', `rooms/${c}/me`, { f: [MENU.find(m => m.n === f0.kind).t[0]] }); assert.ok(!v.foods.some(f => f.id === f0.id)); assert.match(v.pickOld.join(), /못 먹는 사람이 생겨서/); assert.equal((await x.call(1, 'POST', `rooms/${c}/final`, { id: f0.id })).st, 409);
  [x, c] = await go('badplace'); await x.s.runJob(...x.jobs[0], x.ai); v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.ai.status, 'empty'); assert.equal(v.pick, null);
  const fix = async () => { v = await x.call(1, 'GET', 'rooms/' + c); return x.call(1, 'POST', `rooms/${c}/plan`, { day: 9, place: v.places[0].n, menus: [v.menus[0].n], time: '19:00' }); };
  [x, c] = await go('ok'); await x.s.runJob(...x.jobs[0], async q => { await fix(); return x.ai(q); }); v = await x.call(1, 'GET', 'rooms/' + c); assert.equal(v.foods.length, 0); assert.equal(v.pick, null); assert.equal(v.ai.status, 'idle');   // 조사하는 사이에 확정
  [x, c] = await go('ok'); await fix(); let q0; await x.s.runJob(...x.jobs[0], q => { q0 = q; return x.ai(q); }); assert.equal(q0.places.length, 1); assert.ok((await x.call(1, 'GET', 'rooms/' + c)).foods.length);   // 시작 전에 확정하면 정한 곳만 조사
});
test('AI 없이 추천 3곳: 딱 세 곳, 메뉴가 서로 다르고, 다시 누르면 다른 곳', async () => {
  const x = setup(), c = await room(x, 2); assert.equal((await x.call(1, 'POST', `rooms/${c}/three`, { day: 9 })).st, 400); for (let i = 1; i <= 2; i++) await x.call(i, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc: i === 1 ? '혜화' : '사당' }); assert.equal((await x.call(2, 'POST', `rooms/${c}/three`, { day: 9 })).st, 403);
  let v = await x.call(1, 'POST', `rooms/${c}/three`, { day: 9, budget: 25000 }), a = v.foods; assert.equal(a.length, 3); assert.equal(new Set(a.map(f => f.kind)).size, 3); assert.ok(a.every(f => f.pick && f.src === 'gov' && f.address)); v = await x.call(1, 'POST', `rooms/${c}/three`, { day: 9 }); assert.equal(v.foods.length, 3); assert.ok(v.foods.every(f => !a.some(g => g.name === f.name)));
  v = await x.call(1, 'POST', `rooms/${c}/final`, { id: v.foods[0].id }); assert.equal(v.st, 200, v.error); assert.equal(v.final.name, v.foods[0].name); assert.equal(v.final.at, v.foods[0].at); assert.equal(typeof v.final.at, 'string');   // 지도 검색에 쓰는 동네 이름이 확정 뒤에도 그대로
});
test('AI 예산: 한도를 넘지 않고, 쓴 만큼만 남고, 실패하면 돌려줌', async () => {
  const usage = async x => (await x.store.get('spend/total'))?.data;
  let x = setup({ kind: 'ok', aiBudget: 5, aiHold: 2, dailyMax: 99 }), c = await planned(x); await x.call(1, 'POST', `rooms/${c}/ai`); assert.equal((await usage(x)).usd, 2); await x.s.runJob(...x.jobs[0], x.ai);
  let u = await usage(x); assert.ok(Math.abs(u.usd - (10 * 4 + 5 * 20) / 1e6 - .01) < 1e-9); assert.equal(u.n, 1);
  const rooms = []; for (let i = 0; i < 6; i++) rooms.push(await planned(x)); const st = (await Promise.all(rooms.map(r => x.call(1, 'POST', `rooms/${r}/ai`)))).map(r => r.st); assert.equal(st.filter(s => s === 200).length, 2); assert.equal(st.filter(s => s === 429).length, 4); assert.ok((await usage(x)).usd <= 5);
  const no = rooms[st.indexOf(429)]; assert.equal((await x.call(1, 'GET', 'rooms/' + no)).ai.left, 0);
  x = setup({ kind: 'fail' }); c = await planned(x); await x.call(1, 'POST', `rooms/${c}/ai`); await x.s.runJob(...x.jobs[0], x.ai); assert.equal((await usage(x)).usd, 0);
  x = setup({ kind: 'ok' }); c = await planned(x); await x.call(1, 'POST', `rooms/${c}/ai`); await x.s.runJob(...x.jobs[0], async () => { throw new Error('끊김'); }); assert.equal((await usage(x)).usd, .5);
  const r = await x.s.handle(new Request('http://t/api/usage')), j = await r.json(); assert.equal(j.쓴_돈_달러, .5); assert.equal(j.한도_달러, 20);
});
test('다시 찾기: 이유를 반영하고, 보여 준 식당은 다시 안 나오고, 이상한 이유는 버림', async () => {
  const L = ['노원', '사당', '잠실', '부천', '혜화'], mk = async kind => { const x = setup({ kind }), c = await room(x, 5); await Promise.all(L.map((loc, i) => x.call(i + 1, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc }))); return [x, c]; };
  let [x, c] = await mk('ok'), qs = []; const go = async why => { const r = await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00', budget: 25000, why }); assert.equal(r.st, 200, r.error); await x.s.runJob(...x.jobs.at(-1), q => { qs.push(q); return x.ai(q); }); return x.call(1, 'GET', 'rooms/' + c); };
  const v = await go(['price']), one = v.foods.filter(f => f.pick); assert.deepEqual(qs[0].why, []); assert.equal(qs[0].budget, 25000); assert.deepEqual(v.pick.why, []);   // 첫 추천에는 이유가 없다
  const w = await go(['price', 'menu', 'far', 'zzz']), q = qs[1]; assert.deepEqual(q.why, ['price', 'far', 'menu']); assert.equal(q.budget, 13000); assert.ok(!q.menus.some(m => one.some(f => f.kind === m)) && q.menus.length);
  const far = Math.max(...v.places.filter(p => one.some(f => f.place === p.n)).map(p => p.max)), near = Math.min(...v.places.map(p => p.max)); assert.ok(q.places.every(p => p.max < far || p.max === near)); assert.ok(one.every(f => q.skip.includes(f.name)));
  assert.equal(w.ai.status, 'empty'); assert.deepEqual(w.foods.map(f => f.id), v.foods.map(f => f.id));   // 같은 식당뿐이면 지난 추천을 그대로 둔다
  const { promptFor } = await import('../lib/ai.js'), t = promptFor(q); assert.ok(t.includes('13,000원 이하') && t.includes('비쌌음') && t.includes(one[0].name)); assert.ok(!promptFor(qs[0]).includes('마음에 안 든'));
  [x, c] = await mk(); const a = await x.call(1, 'POST', `rooms/${c}/three`, { day: 9, budget: 30000 }), b = await x.call(1, 'POST', `rooms/${c}/three`, { day: 9, budget: 30000, why: ['menu', 'price'] }); assert.equal(b.st, 200, b.error);
  assert.deepEqual(b.pick.why, ['price', 'menu']); assert.ok(b.pick.cap < 30000); assert.equal(b.set.budget, 30000); assert.ok(b.foods.every(f => !a.foods.some(g => g.kind === f.kind || g.name === f.name)));
});
test('캘린더: 한국 시간을 맞게 바꾸고, 시간이 없으면 하루 종일, 특수문자와 긴 줄 처리', async () => {
  const { calSpan, calUrl, calFile } = await import('../public/shared/cal.js'), e = { uid: 'ABC', month: [2027, 1], day: 31, time: '08:30', title: '모임, 끝', where: '가'.repeat(60), memo: '첫줄\n둘째' };
  assert.deepEqual(calSpan([2027, 1], 31, '19:00'), { all: false, a: '20270131T100000Z', b: '20270131T120000Z' }); assert.equal(calSpan([2027, 1], 31, '08:30').a, '20270130T233000Z'); assert.deepEqual(calSpan([2027, 12], 31, ''), { all: true, a: '20271231', b: '20280101' });
  const t = calFile(e, new Date(0)); assert.ok(t.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); const u = t.replace(/\r\n /g, ''); assert.ok(u.includes('SUMMARY:모임\\, 끝') && u.includes('DESCRIPTION:첫줄\\n둘째') && u.includes('DTSTAMP:19700101T000000Z') && u.includes('가'.repeat(60))); assert.ok(calFile({ ...e, time: '' }).includes('DTEND;VALUE=DATE:20270201'));
  assert.equal(new URL(calUrl(e)).searchParams.get('dates'), '20270130T233000Z/20270131T013000Z');
});
test('백년가게: AI 후보로 넘기고, 뽑히면 표시가 붙고, 못 먹는 음식과 싫다고 한 메뉴는 안 넘김', async () => {
  const { makePlaces } = await import('../lib/places.js'), P = makePlaces(), names = ['서울역', '신촌', '혜화'];
  const g = await P.best({ region: 'seoul', stations: names, menus: ['삼겹살'], more: ['소고기 소금구이', '장어덮밥', '갈비탕'], budget: 0 }); assert.ok(g.length && g[0].baek && g[0].tags.includes('백년가게')); assert.ok(g.every(x => x.tags.some(t => t !== '체인점') && x.address)); assert.ok(!(await P.best({ region: 'seoul', stations: names, menus: ['삼겹살'], more: ['소고기 소금구이'], skip: [g[0].name] })).some(x => x.name === g[0].name));
  const seen = [], best = async o => { seen.push(o); return [{ name: '가상식당 1', kind: o.more[0], place: o.stations[0], baek: true, tags: ['백년가게', '체인점'], address: '시험로 1' }]; }, x = setup({ kind: 'ok', places: Object.assign(async () => ({ items: [], more: 0 }), { best }) }), c = await room(x, 2);
  await x.call(1, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc: '혜화', f: ['새우'] }); await x.call(2, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc: '사당' }); await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00' }); let q; await x.s.runJob(...x.jobs[0], async z => { q = z; const r = await x.ai(z); r.items[0] = { ...r.items[0], name: '가상식당 1 본점', place: z.best[0].place, kind: z.best[0].kind }; return r; });
  const { allowedMenus } = await import('../public/shared/core.js'); assert.ok(seen[0].more.every(n => allowedMenus(['새우']).some(m => m.n === n))); assert.ok(q.menus.includes(q.best[0].kind)); const v = await x.call(1, 'GET', 'rooms/' + c), f = v.foods.find(f => f.name === '가상식당 1 본점'); assert.ok(v.pick, '추천이 숨겨지지 않음'); assert.deepEqual(f.tags, ['백년가게']);
  const { promptFor } = await import('../lib/ai.js'); assert.ok(promptFor(q).includes('백년가게') && !promptFor(q).includes('체인점')); assert.ok(!promptFor({ ...q, best: [] }).includes('백년가게'));
});
test('후보 역: 고른 역에서만 찾고, 없는 역은 버리고, 다시 찾을 때도 이어짐', async () => {
  const x = setup({ kind: 'ok' }), c = await room(x, 5); await Promise.all(['노원', '사당', '잠실', '부천', '혜화'].map((loc, i) => x.call(i + 1, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc }))); let v = await x.call(1, 'GET', 'rooms/' + c); const two = v.places.slice(1, 3).map(p => p.n), qs = [], cut = n => n.replace(/역$/, '');
  const go = async b => { const r = await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00', ...b }); assert.equal(r.st, 200, r.error); await x.s.runJob(...x.jobs.at(-1), q => { qs.push(q); return x.ai(q); }); };
  await go({ spots: [...two, '없는역', 3] }); assert.deepEqual(qs[0].places.map(p => p.n).sort(), two.map(cut).sort()); v = await x.call(2, 'GET', 'rooms/' + c); assert.deepEqual([...v.spots].sort(), [...two].sort()); assert.ok(v.foods.filter(f => f.pick).every(f => two.includes(f.place)));
  await go({ why: ['menu'] }); assert.deepEqual(qs[1].places.map(p => p.n).sort(), two.map(cut).sort()); await go({ spots: ['없는역'] }); assert.equal(qs[2].places.length, v.places.length);
  const y = setup(), d = await room(y, 2); for (let i = 1; i <= 2; i++) await y.call(i, 'POST', `rooms/${d}/me`, { d: { 9: 'ok' }, loc: i === 1 ? '혜화' : '사당' }); const p = (await y.call(1, 'GET', 'rooms/' + d)).places.at(-1).n, w = await y.call(1, 'POST', `rooms/${d}/three`, { day: 9, spots: [p] }); assert.equal(w.st, 200, w.error); assert.ok(w.foods.every(f => f.place === p));
});
test('AI가 이름 뒤에 붙인 주소는 떼고, 같은 집으로 알아봄', async () => {
  const { checkItems } = await import('../lib/ai.js'), q = { count: 2, cond: [], budget: 0, places: [{ n: '종로3가' }], menus: ['설렁탕'], skip: [] }, it = name => ({ place: '종로3가', name, menu_kind: '설렁탕', checks: [{ what: '가격', result: '맞음', found: '1만 4천 원', url: 'https://a.example.com/1' }] }), go = (n, o) => checkItems({ items: n.map(it) }, new Map([['https://a.example.com/1', 't']]), { ...q, ...o }).items.map(x => x.name);
  assert.deepEqual(go(['이문설농탕 (종로구 견지동, 종각역 인근)', '이문설농탕', '하나로 종로점']), ['이문설농탕', '하나로 종로점']); assert.deepEqual(go(['(주소만)']), []); assert.deepEqual(go(['이문설농탕 (견지동)'], { skip: ['이문설농탕'] }), []);
});
test('AI가 두 곳만 찾으면 정부 자료로 채우되, AI가 뺀 곳은 다시 넣지 않음', async () => {
  const x = setup({ kind: 'ok' }), c = await room(x, 2); for (let i = 1; i <= 2; i++) await x.call(i, 'POST', `rooms/${c}/me`, { d: { 9: 'ok' }, loc: i === 1 ? '혜화' : '사당' }); let offered = [], first;
  const go = async note => { await x.call(1, 'POST', `rooms/${c}/ai`, { day: 9, time: '19:00' }); await x.s.runJob(...x.jobs.at(-1), async q => { offered = q.best.map(b => b.name); const r = await x.ai(q); r.items = r.items.slice(0, 1).map(i => ({ ...i, name: '가상 ' + x.jobs.length })); r.note = note; return r; }); return (await x.call(1, 'GET', 'rooms/' + c)).foods.filter(f => f.pick); };
  first = await go(''); assert.equal(first.length, 3); assert.deepEqual(first.map(f => f.src), ['ai', 'gov', 'gov']); assert.ok(first.slice(1).every(f => !offered.includes(f.name) && f.address)); assert.equal(new Set(first.map(f => f.name)).size, 3);
  const v = await x.call(1, 'POST', `rooms/${c}/final`, { id: first[1].id }); assert.equal(v.st, 200, v.error); assert.equal(v.final.name, first[1].name);
});
const MO = [2027, 1];
test('추천이 나온 뒤 늦게 온 사람이 체크해도 추천과 표가 남고, 달라진 점을 알려 줌', async () => {
  const x = setup(), { code: c } = await x.call(1, 'POST', 'rooms', { nick: '가', month: MO }); await x.call(2, 'POST', `rooms/${c}/join`, { nick: '나' });
  for (const [n, loc] of [[1, '혜화'], [2, '노원']]) await x.call(n, 'POST', `rooms/${c}/me`, { d: { 9: 'ok', 16: 'ok' }, loc, done: ['food'] });
  let v = await x.call(1, 'POST', `rooms/${c}/three`, { day: 9, time: '19:00' }); const id = v.foods[0].id; assert.deepEqual(v.pickOld, []); await x.call(2, 'POST', `rooms/${c}/vote`, { kind: 'food', id, on: true });
  await x.call(3, 'POST', `rooms/${c}/join`, { nick: '다' }); v = await x.call(3, 'POST', `rooms/${c}/me`, { loc: '수원', d: { 16: 'ok' } });
  assert.ok(v.pick); assert.equal(v.foods.length, 3); assert.equal(v.votes.food[id], 1); assert.match(v.pickOld.join(), /1명 생겼어요/); assert.match(v.pickOld.join(), /출발역이 바뀌어서/);
  v = await x.call(1, 'POST', `rooms/${c}/final`, { id }); assert.equal(v.st, 200); assert.equal(v.plan.day, 9); assert.deepEqual(v.pickOld, []);
  await x.call(1, 'POST', `rooms/${c}/final`, { undo: true }); v = await x.call(1, 'POST', `rooms/${c}`, { month: [MO[0], MO[1] + 1] }); assert.equal(v.pick, null); assert.equal(v.foods.length, 0);   // 달을 바꾸면 지난 추천은 지운다
});
test('안 되는 날만 찍은 사람은 아직 체크 중이고, 비워 둔 날은 모름으로 셈', async () => {
  const x = setup(), { code: c } = await x.call(1, 'POST', 'rooms', { nick: '가', month: MO }); await x.call(2, 'POST', `rooms/${c}/join`, { nick: '나' }); await x.call(1, 'POST', `rooms/${c}/me`, { d: { 9: 'ok', 16: 'ok' } });
  let v = await x.call(2, 'POST', `rooms/${c}/me`, { d: { 9: 'no' } }); assert.equal(v.members[1].date, false); assert.deepEqual(v.days.map(d => [d.d, d.ok, d.no, d.none]), [[16, 1, 0, 1], [9, 1, 1, 0]]);
  v = await x.call(2, 'POST', `rooms/${c}/me`, { d: { 16: 'ok' } }); assert.equal(v.members[1].date, true); assert.deepEqual(v.days.map(d => d.d), [16]);
  v = await x.call(2, 'POST', `rooms/${c}/me`, { d: Object.fromEntries(Array.from({ length: 31 }, (_, i) => [i + 1, 'no'])) }); assert.equal(v.members[1].date, true);
});
test('방장 넘기기: 방장만, 앉아 있는 진짜 사람에게만. 넘기면 권한이 바뀜', async () => {
  const x = setup(), r = await x.call(1, 'POST', 'rooms', { nick: '가', month: MO, sample: true }), c = r.code; let v = await x.call(2, 'POST', `rooms/${c}/join`, { nick: '나' }); const me = v.me.id;
  assert.equal((await x.call(2, 'POST', `rooms/${c}`, { host: me })).st, 403); assert.equal((await x.call(1, 'POST', `rooms/${c}`, { host: 'bot0' })).st, 400); assert.equal((await x.call(1, 'POST', `rooms/${c}`, { host: 'x' })).st, 409);
  v = await x.call(1, 'POST', `rooms/${c}`, { host: me }); assert.equal(v.me.host, false); assert.deepEqual(v.members.filter(m => m.host).map(m => m.id), [me]); assert.equal(v.members.length, 6);
  assert.equal((await x.call(1, 'POST', `rooms/${c}/reroll`)).st, 403); assert.equal((await x.call(2, 'POST', `rooms/${c}/reroll`)).st, 200);
});
