// 방 하나 = 저장소 문서 하나. 여러 명이 동시에 저장해도 덮어쓰지 않도록 etag가 맞을 때만 쓰고, 어긋나면 다시 읽어 적용한다.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { ALG, DIS, LIKE, COND, BUDGET, WHY, MAX, dateDone, daysIn, ymd, dayText, seoulToday, rankDays, allowedMenus, pickMenus, leaders } from '../public/shared/core.js';
import { REGION, hasStation, rankPlaces, stName } from '../public/shared/subway.js';
import { makePlaces, sameName } from './places.js';
import { wider } from './match.js';

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', DAY = 864e5, KINDS = ['date', 'place', 'menu', 'food'];
const AI_ROOM_MAX = 3, AI_STALE = 5 * 60e3;
class Bad extends Error { constructor(status, msg, code) { super(msg); this.status = status; this.code = code; } }
const bad = (s, m, c) => { throw new Bad(s, m, c); };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const idOf = (tok, code) => createHash('sha256').update(code + ':' + tok).digest('hex').slice(0, 12);
const clean = (v, n) => typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Cf}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const only = (v, list) => Array.isArray(v) ? list.filter(x => v.includes(x)) : [];
const newMember = (id, n) => ({ id, n, d: {}, f: [], l: [], etc: '', loc: '', done: {} });
const endOf = mo => Date.UTC(mo[0], mo[1], 1) - 9 * 36e5 + 7 * DAY;  // 그 달이 끝나고 7일 뒤 삭제

const FAKE = [['민서(가상)', ['새우'], ['고기'], '노원'], ['도윤(가상)', ['매운 음식'], ['국물'], '부천'], ['하린(가상)', [], ['고기', '밥'], '잠실'], ['준호(가상)', ['오이', '고수'], ['면'], '수원']];
const FAKE_D = ['영남대', '상인', '동천', '하양'];
const fakes = (mo, region) => FAKE.map(([n, f, l, loc], i) => {
  const m = { ...newMember('bot' + i, n), f, l, loc: region === 'daegu' ? FAKE_D[i] : loc, done: { food: true, loc: true }, bot: true };
  for (let d = 1; d <= daysIn(mo); d++) { const w = new Date(Date.UTC(mo[0], mo[1] - 1, d)).getUTCDay(), r = (d * 7 + i * 5 + w * 3) % 11; if (w === 0 || w > 4) m.d[d] = r < 2 ? 'no' : 'ok'; else if (r < 6) m.d[d] = 'no'; else if (r < 9) m.d[d] = 'ok'; }
  return m;
});

// ---- 계산: 방 상태 → 후보
export function compute(r, today) {
  // 날짜를 체크한 사람이 비워 둔 날은 안 되는 날로 센다. 아직 체크하지 않았거나 안 되는 날만 몇 개 찍은 사람은 나머지 날이 '아직 모름'이다.
  const tally = {}; for (const m of r.members) { const end = dateDone(m.d, r.month, today); for (let d = 1; d <= daysIn(r.month); d++) if (end || m.d[d]) { const t = tally[d] ||= [0, 0]; t[m.d[d] === 'ok' ? 0 : 1]++; } }
  const ranked = rankDays(r.month, tally, r.members.length, today), days = ranked.some(d => d.all) ? ranked.filter(d => d.all) : ranked;   // 모두 되는 날이 있으면 그중에서만 고른다
  const badList = [...ALG, ...DIS].filter(x => r.members.some(m => m.f.includes(x)));
  const likes = r.members.map(m => m.l), pool = allowedMenus(badList), byName = new Map(pool.map(m => [m.n, m]));
  let menus = (r.menus || []).filter(n => byName.has(n)).map(n => ({ n, k: byName.get(n).k, like: likes.filter(l => l.some(k => byName.get(n).k.includes(k))).length }));
  if (menus.length < 4) menus = [...menus, ...pickMenus(badList, likes, { n: 4 - menus.length, skip: menus.map(m => m.n) })];
  const people = r.members.filter(m => m.loc).map(m => ({ id: m.id, loc: m.loc }));
  return { tally, bad: badList, etc: [...new Set(r.members.map(m => m.etc).filter(Boolean))], menuCount: pool.length, menus, days, places: rankPlaces(r.region, people), located: people.length };
}
const ids = (c, r, k) => k === 'date' ? c.days.map(d => String(d.d)) : k === 'place' ? c.places.map(p => p.n) : k === 'menu' ? c.menus.map(m => m.n) : r.foods.map(f => f.id);
// 아직 메뉴 투표가 없으면 새로 들어온 취향에 맞춰 후보를 다시 뽑는다
const freshMenus = r => { if (!Object.values(r.votes.menu).some(v => v.length)) r.menus = []; };
const count = (r, k) => { const o = {}; for (const m of r.members) for (const id of r.votes[k][m.id] || []) o[id] = (o[id] || 0) + 1; return o; };
// 네이버에서 골라 올린 식당은 21일이 지나면 지운다(검색 API 약관 1.4의 서버 보관 한도)
const KEEP = 21 * DAY, old = (f, now) => f?.src === 'naver' && now - f.at0 > KEEP;
const expire = (r, now) => { if (!r.foods.some(f => old(f, now)) && !old(r.final, now)) return false; r.foods = r.foods.filter(f => !old(f, now)); if (old(r.final, now)) { r.final = null; r.expired = true; } trimVotes(r); return true; };
const trimVotes = r => { const ok = new Set(r.foods.map(f => f.id)); for (const k in r.votes.food) r.votes.food[k] = r.votes.food[k].filter(x => ok.has(x)); };
const spotOf = r => (r.region === 'daegu' ? '대구 ' : '') + stName(r.plan.place);
const aiState = (r, now) => { const a = r.ai || {}; return (a.status === 'queued' || a.status === 'running') && now - a.at > AI_STALE ? { ...a, status: 'error', msg: '시간이 너무 오래 걸려 멈췄어요. 다시 눌러 주세요.' } : a; };

function view(r, me, now, mode, naver) {
  const c = compute(r, seoulToday(now)), v = {}, mine = {}, names = new Map(r.members.map(m => [m.id, m.n]));
  for (const k of KINDS) { const ok = new Set(ids(c, r, k)); v[k] = Object.fromEntries(Object.entries(count(r, k)).filter(([id]) => ok.has(id))); mine[k] = (r.votes[k][me.id] || []).filter(id => ok.has(id)); }
  const a = aiState(r, now), pk = pickNow(r, c, seoulToday(now));
  return {
    code: r.code, rev: r.rev, title: r.title, month: r.month, region: r.region, sample: !!r.sample, ends: endOf(r.month), mode, naver: !!naver,
    members: r.members.map(m => ({ id: m.id, n: m.n, host: m.id === r.host, bot: !!m.bot, date: dateDone(m.d, r.month, seoulToday(now)), food: !!m.done.food, loc: !!m.done.loc, voted: ['date', 'place', 'menu'].some(k => r.votes[k][m.id]?.length) })),
    me: { id: me.id, n: me.n, host: me.id === r.host, d: me.d, f: me.f, l: me.l, etc: me.etc, loc: me.loc, done: me.done },
    tally: c.tally, bad: c.bad, etc: c.etc, menuCount: c.menuCount, days: c.days, located: c.located,
    menus: c.menus, places: c.places.map(p => ({ ...p, per: p.per.map(x => ({ n: names.get(x.id), min: x.min, tr: x.tr })) })),
    votes: v, mine, set: r.set, plan: r.plan || null, planOld: r.plan ? staleOf(r, c) : [],
    foods: r.foods.filter(f => !f.pick || r.plan || pk.list.includes(f)).map(f => ({ ...f, by: undefined, mine: f.by === me.id })), final: r.final || null, found: r.found || null, expired: !!r.expired,
    pick: r.plan || !pk.list.length ? null : r.pick, pickOld: r.plan ? [] : pk.old,
    ai: { status: a.status || 'idle', msg: a.msg || '', note: a.note || '', left: Math.max(0, AI_ROOM_MAX - (r.aiCount || 0)) }, spots: r.ask?.spots || [],
  };
}
// 확정한 뒤 누가 체크를 바꿔서 확정 내용과 어긋나면 알려 준다
function staleOf(r, c) {
  const out = [], more = (c.tally[r.plan.day]?.[1] || 0) - (r.plan.no || 0);   // 정할 때 이미 안 되던 사람은 빼고 센다
  if (more > 0) out.push('이 날 안 되는 사람이 ' + more + '명 생겼어요');
  const no = r.plan.menus.filter(n => !allowedMenus(c.bad).some(m => m.n === n)); if (no.length) out.push(no.join(', ') + '을(를) 못 먹는 사람이 있어요');
  return out;
}

// 확정 전에 나온 추천 3곳. 늦게 온 사람이 체크했다고 통째로 없애지 않고, 못 먹는 메뉴가 된 곳만 빼고 무엇이 달라졌는지 알려 준다
function pickNow(r, c, today) {
  const k = r.pick, all = k ? r.foods.filter(f => f.pick) : [], old = []; if (!all.length || ymd(r.month, k.day) < today) return { list: [], old };
  const eat = new Set(allowedMenus(c.bad).map(m => m.n)), list = all.filter(f => eat.has(f.kind)), more = (c.tally[k.day]?.[1] || 0) - (k.no || 0);
  if (list.length < all.length) old.push('못 먹는 사람이 생겨서 ' + (list.length ? all.length - list.length + '곳을 뺐어요' : '추천받은 곳을 모두 뺐어요'));
  if (list.length && more > 0) old.push('이 날 안 되는 사람이 ' + more + '명 생겼어요'); if (list.some(f => !c.places.some(p => p.n === f.place))) old.push('출발역이 바뀌어서 더 가까운 곳이 있을 수 있어요');
  return { list, old };
}

export function makeServer({ store, mode = 'basic', kick, places = makePlaces(), naver = null, now = Date.now, dailyMax = 20, aiBudget = 20, aiHold = .5 }) {
  const key = code => 'room/' + code;
  async function load(code) {
    if (!/^[A-HJKMNP-Z2-9]{6}$/.test(code)) bad(404, '방 코드를 다시 확인해 주세요.', 'noroom');
    const x = await store.get(key(code)); if (!x || endOf(x.data.month) < now()) bad(404, '없는 방이에요. 코드를 확인하거나 새로 만들어 주세요.', 'noroom'); expire(x.data, now());
    return x;
  }
  async function update(code, fn) {
    for (let i = 0; i < 12; i++) {
      const { data: r, etag } = await load(code), out = await fn(r); r.rev++;
      if (await store.set(key(code), r, { onlyIfMatch: etag })) return { r, out };
      await new Promise(s => setTimeout(s, 20 + Math.random() * 60 * (i + 1)));
    }
    bad(503, '여러 명이 한꺼번에 저장하는 중이에요. 잠시 뒤에 다시 눌러 주세요.');
  }
  const who = (r, id) => r.members.find(m => m.id === id) || bad(403, '이 방에 아직 앉지 않았어요.', 'notmember');
  const hostOnly = (r, id) => r.host === id || bad(403, '방장만 할 수 있어요.');
  // AI에 쓴 돈(달러). 부르기 전에 한 번 최대치를 먼저 잡아 두고, 끝나면 실제 쓴 만큼만 남긴다. 그래서 여럿이 동시에 눌러도 한도를 넘지 않는다
  const spent = async () => (await store.get('spend/total'))?.data || { usd: 0, n: 0 };
  async function spend(usd, n = 0) {
    for (let i = 0; i < 12; i++) { const x = await store.get('spend/total'), d = x?.data || { usd: 0, n: 0 }; if (n > 0 && d.usd + usd > aiBudget) return false; if (await store.set('spend/total', { usd: Math.max(0, d.usd + usd), n: d.n + n }, x ? { onlyIfMatch: x.etag } : { onlyIfNew: true })) return true; await new Promise(s => setTimeout(s, 20 + Math.random() * 60 * (i + 1))); }
    if (n > 0) bad(503, '잠시 뒤에 다시 눌러 주세요.'); return false;
  }
  async function takeDaily() {
    const k = 'quota/' + seoulToday(now());
    for (let i = 0; i < 8; i++) { const x = await store.get(k), n = x?.data.n || 0; if (n >= dailyMax) bad(429, '오늘 쓸 수 있는 AI 검색을 다 썼어요. 식당을 직접 추가하거나 내일 다시 해 주세요.'); if (await store.set(k, { n: n + 1 }, x ? { onlyIfMatch: x.etag } : { onlyIfNew: true })) return; }
    bad(503, '잠시 뒤에 다시 눌러 주세요.');
  }
  const monthOk = (v, t) => { const mo = Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) && v[1] >= 1 && v[1] <= 12 ? v : bad(400, '달을 다시 골라 주세요.'), d = (mo[0] - Math.floor(t / 1e4)) * 12 + mo[1] - Math.floor(t / 100) % 100; if (d < 0 || d > 11) bad(400, '이번 달부터 1년 안에서 골라 주세요.'); return mo; };
  const nickOk = (v, list = []) => { const n = clean(v, 8); if (!n) bad(400, '이름을 적어 주세요.'); if (list.some(m => m.n === n)) bad(409, '같은 이름이 이미 앉아 있어요. 다른 이름을 적어 주세요.', 'dupname'); return n; };

  // 메뉴 이름으로 찾고, 하나도 없으면 넓은 말로 한 번 더 찾는다. 화면에는 실제로 쓴 검색어를 보여 준다
  const nvFind = async (r, menu) => { let query = spotOf(r) + ' ' + menu, items = await naver(query); if (!items.length) { const q = spotOf(r) + ' ' + wider(menu), more = await naver(q); if (more.length) { query = q; items = more; } } return { menu, query, items }; };
  const routes = {
    async 'POST rooms'({ body, tok }) {
      const today = seoulToday(now()), month = monthOk(body.month, today), region = REGION[body.region] ? body.region : 'seoul';
      for (let i = 0; i < 5; i++) {
        const code = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join(''), id = idOf(tok, code);
        const r = { v: 1, code, rev: 1, created: now(), title: clean(body.title, 20), month, region, host: id, sample: !!body.sample, members: [newMember(id, nickOk(body.nick)), ...(body.sample ? fakes(month, region) : [])], votes: { date: {}, place: {}, menu: {}, food: {} }, set: { time: '', budget: 0, cond: [] }, menus: [], seen: [], foods: [], aiCount: 0 };
        if (await store.set(key(code), r, { onlyIfNew: true })) return view(r, r.members[0], now(), mode, naver);
      }
      bad(503, '방을 만들지 못했어요. 다시 눌러 주세요.');
    },
    async 'GET room'({ code, tok, q }) {
      const { data: r } = await load(code), m = r.members.find(m => m.id === idOf(tok, code));
      if (!m) return { join: true, code, title: r.title, month: r.month, region: r.region, count: r.members.length, full: r.members.length >= MAX };
      if (+q.get('rev') === r.rev && !['queued', 'running'].includes(r.ai?.status)) return { same: true };
      return view(r, m, now(), mode, naver);
    },
    async 'POST join'({ code, tok, body }) {
      const id = idOf(tok, code);
      const { r } = await update(code, r => { if (r.members.some(m => m.id === id)) return; if (r.members.length >= MAX) bad(409, '여덟 자리가 다 찼어요.', 'full'); r.members.push(newMember(id, nickOk(body.nick, r.members))); });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST me'({ code, id, body }) {
      const { r } = await update(code, r => {
        const m = who(r, id);
        if (body.d && typeof body.d === 'object') { const n = daysIn(r.month); for (const k in body.d) { const d = +k; if (!Number.isInteger(d) || d < 1 || d > n) continue; const v = body.d[k]; if (v === 'ok' || v === 'no') m.d[d] = v; else delete m.d[d]; } }
        if (body.f) m.f = only(body.f, [...ALG, ...DIS]);
        if (body.l) m.l = only(body.l, LIKE);
        if ('etc' in body) m.etc = clean(body.etc, 40);
        if ('loc' in body) { if (body.loc && !hasStation(r.region, body.loc)) bad(400, '목록에 있는 역을 골라 주세요.'); m.loc = body.loc || ''; }
        const dn = [].concat(body.done || []); if (dn.includes('food') || body.f || body.l || 'etc' in body) m.done.food = true;
        if ('loc' in body || dn.includes('loc')) m.done.loc = !!m.loc || dn.includes('loc');
        freshMenus(r);
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST vote'({ code, id, body }) {
      const { r } = await update(code, r => {
        const m = who(r, id), k = KINDS.includes(body.kind) ? body.kind : bad(400, '투표 종류가 이상해요.');
        if (r.final) bad(409, '이미 정해진 약속이에요.'); if (k !== 'food' && r.plan) bad(409, '날짜와 장소는 이미 정해졌어요.');
        const c = compute(r, seoulToday(now())), ok = ids(c, r, k), v = String(body.id); if (!ok.includes(v)) bad(409, '후보가 바뀌었어요. 다시 골라 주세요.', 'stale');
        if (k === 'menu') r.menus = c.menus.map(x => x.n);
        const cur = new Set((r.votes[k][m.id] || []).filter(x => ok.includes(x))); body.on ? cur.add(v) : cur.delete(v); r.votes[k][m.id] = [...cur];
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST reroll'({ code, id }) {
      const { r } = await update(code, r => {
        hostOnly(r, id); if (r.plan) bad(409, '메뉴는 이미 정해졌어요.');
        const c = compute(r, seoulToday(now())), v = count(r, 'menu'), keep = c.menus.map(m => m.n).filter(n => v[n]);
        if (keep.length >= 4) bad(409, '네 메뉴 모두 표를 받아서 더 뽑지 않았어요.');
        r.seen = [...new Set([...(r.seen || []), ...c.menus.map(m => m.n)])]; if (r.seen.length > c.menuCount - 4) r.seen = c.menus.map(m => m.n);
        const next = pickMenus(c.bad, r.members.map(m => m.l), { seen: r.seen, skip: keep, n: 4 - keep.length }).map(m => m.n); r.menus = [...keep, ...next];
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST plan'({ code, id, body }) {      // 방장이 날짜·장소·메뉴를 확정
      const { r } = await update(code, r => {
        hostOnly(r, id);
        if (body.undo) { r.plan = null; r.final = null; r.foods = r.foods.filter(f => !f.src); r.votes.food = {}; r.ai = r.found = r.pick = null; r.shown = []; return; }
        const c = compute(r, seoulToday(now()));
        const day = +body.day, menus = only(body.menus, c.menus.map(m => m.n));
        if (!c.days.some(d => d.d === day)) bad(400, '날짜를 골라 주세요.'); if (!menus.length || menus.length > 2) bad(400, '메뉴를 한두 개 골라 주세요.');
        const place = body.place && c.places.some(p => p.n === body.place) ? body.place : hasStation(r.region, body.place) ? body.place : bad(400, '만날 곳을 골라 주세요.');
        r.set = setOf(body);
        r.plan = { day, place, menus, no: c.tally[day]?.[1] || 0 }; r.foods = r.foods.filter(f => !f.pick); r.pick = null; trimVotes(r);
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST three'({ code, id, body }) {     // AI 없이 추천 3곳: 가장 앞선 역부터, 메뉴가 겹치지 않게 정부 자료에서 고른다
      const { data: cur } = await load(code), ok = r => { hostOnly(r, id); if (r.plan) bad(409, '이미 확정했어요.'); return ready(r, body); }; const c = ok(cur), set = setOf(body), w = whyOf(cur, c, body.why, set.budget, spotsOf(body, cur, c));
      const by = (k, l) => { const v = count(cur, k); return [...l].sort((a, b) => (v[b] || 0) - (v[a] || 0)); }, menus = by('menu', w.menus), spots = by('place', w.places.map(p => p.n));
      const look = async seen => { const out = []; for (const place of spots) for (const list of [...menus.map(m => [m]), menus]) { if (out.length >= 3) return out; if (list.length === 1 && out.some(x => x.kind === list[0])) continue; const g = await places({ region: cur.region, station: place, menus: list, budget: w.budget, bad: c.bad, skip: [...seen, ...out.map(x => x.name)], n: list.length === 1 ? 1 : 3 - out.length }); out.push(...g.items.map(x => ({ ...x, place }))); } return out.slice(0, 3); };
      let items = await look(cur.shown3 || []); if (items.length < 3 && cur.shown3?.length) items = await look([]); if (!items.length) bad(409, '걸어갈 거리에서 맞는 식당을 찾지 못했어요. 예산이나 못 먹는 음식을 다시 확인해 주세요.');
      const { r } = await update(code, r => { ok(r); r.set = set; putPicks(r, items, 'gov', +body.day, w); r.ask = { ...r.ask, spots: spotsOf(body, r, c) }; });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST find'({ code, id }) {            // 실제 식당 찾기. 표를 받은 곳은 남기고 나머지를 아직 안 보여 준 곳으로 바꾼다
      const { data: cur } = await load(code), ok = r => { hostOnly(r, id); if (!r.plan) bad(409, '날짜, 만날 곳, 메뉴를 먼저 정해 주세요.'); if (r.final) bad(409, '이미 정해진 약속이에요.'); }; ok(cur);
      const plan = JSON.stringify([cur.plan, cur.set.budget]), v = count(cur, 'food'), gov = cur.foods.filter(f => f.src === 'gov'), kept = gov.filter(f => v[f.id]);
      if (kept.length >= 5) bad(409, '다섯 곳 모두 표를 받아서 더 찾지 않았어요.');
      let seen = cur.shown || [], ask = () => places({ region: cur.region, station: cur.plan.place, menus: cur.plan.menus, budget: cur.set.budget, bad: compute(cur, seoulToday(now())).bad, skip: [...(cur.gone || []), ...seen, ...kept.map(f => f.name)], n: 5 - kept.length }), got = await ask();
      if (!got.items.length && seen.length) { seen = []; got = await ask(); }
      const { r } = await update(code, r => {
        ok(r); if (JSON.stringify([r.plan, r.set.budget]) !== plan) bad(409, '약속 내용이 바뀌었어요. 다시 눌러 주세요.');
        const v = count(r, 'food'); r.foods = [...r.foods.filter(f => f.src !== 'gov' || v[f.id]), ...got.items.map(x => ({ id: 'p' + randomBytes(4).toString('hex'), ...x }))]; trimVotes(r);
        r.shown = [...new Set([...seen, ...got.items.map(x => x.name)])].slice(-200); r.found = { n: got.items.length, more: got.more };
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'GET naver'({ code, id }) {            // 받은 그대로 보여 주기만 하고 저장하지 않는다
      const { data: r } = await load(code); who(r, id); if (!naver) bad(404, '네이버 검색이 꺼져 있어요.'); if (!r.plan) bad(409, '날짜, 만날 곳, 메뉴를 먼저 정해 주세요.');
      try { return { lists: await Promise.all(r.plan.menus.map(m => nvFind(r, m))) }; }
      catch (e) { console.error('naver', e?.status, e?.message); bad(502, e?.status === 429 ? '오늘 쓸 수 있는 네이버 검색을 다 썼어요.' : '네이버 검색에 연결하지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); }
    },
    async 'POST pick'({ code, id, body }) {      // 네이버 결과에서 한 곳을 투표 후보로 올린다
      const { data: cur } = await load(code); who(cur, id); if (!naver || !cur.plan) bad(409, '메뉴를 먼저 정해 주세요.'); const menu = cur.plan.menus.includes(body.menu) ? body.menu : bad(400, '메뉴가 바뀌었어요. 다시 찾아 주세요.', 'stale');
      let hit; try { hit = (await nvFind(cur, menu)).items.find(x => x.name === body.name && x.address === body.address); } catch { bad(502, '네이버 검색에 연결하지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); } if (!hit) bad(409, '네이버 결과가 바뀌었어요. 다시 찾아 주세요.', 'stale');
      const { r } = await update(code, r => {
        const m = who(r, id); if (r.final) bad(409, '이미 정해진 약속이에요.'); if (!r.plan?.menus.includes(menu)) bad(409, '메뉴가 바뀌었어요. 다시 찾아 주세요.', 'stale');
        let f = r.foods.find(f => f.src === 'naver' && f.name === hit.name && f.address === hit.address); if (!f) { if (r.foods.filter(f => f.src === 'naver').length >= 10) bad(409, '후보는 10곳까지 올릴 수 있어요.'); f = { id: 'n' + randomBytes(4).toString('hex'), src: 'naver', at0: now(), kind: menu, ...hit, by: m.id, who: m.n }; r.foods.unshift(f); }
        const v = r.votes.food[m.id] ||= []; if (!v.includes(f.id)) v.push(f.id); r.expired = false;
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST ai'({ code, id, body }) {      // 확정 전: 만날 곳과 식당을 함께 고름 / 확정 뒤: 정한 곳의 식당만
      if (mode !== 'live') bad(409, '지금은 AI 검색이 꺼져 있어요.');
      const job = randomBytes(12).toString('hex'); const { data: cur } = await load(code); hostOnly(cur, id); check(cur);
      if (!await spend(aiHold, 1)) { await update(code, r => { r.aiCount = AI_ROOM_MAX; }); bad(429, 'AI에 정해 둔 예산을 다 썼어요. AI 없이 추천받아 주세요.'); }
      try { await takeDaily(); } catch (e) { await spend(-aiHold, -1); throw e; }
      function check(r) { if (!r.plan) { ready(r, body); if (!timeOk(body.time)) bad(400, '몇 시에 만날지 골라 주세요. 그 시간에 여는지 확인해야 해요.'); } if (r.final) bad(409, '이미 정해진 약속이에요.'); if ((r.aiCount || 0) >= AI_ROOM_MAX) bad(429, '이 방에서 쓸 수 있는 AI 검색 3번을 다 썼어요.'); if (['queued', 'running'].includes(aiState(r, now()).status)) bad(409, '이미 찾는 중이에요.'); }
      try { await update(code, r => { hostOnly(r, id); check(r); r.aiCount = (r.aiCount || 0) + 1; r.ai = { status: 'queued', at: now(), job }; if (!r.plan) { r.set = setOf(body); r.ask = { day: +body.day, why: only(body.why, Object.keys(WHY)), spots: spotsOf(body, r, compute(r, seoulToday(now()))) }; } }); } catch (e) { await spend(-aiHold, -1); throw e; }
      try { await kick(code, job); } catch { await spend(-aiHold, -1); await update(code, r => { if (r.ai?.job === job) { r.ai = { status: 'error', at: now(), msg: '검색을 시작하지 못했어요. 다시 눌러 주세요.' }; r.aiCount--; } }); }
      const { data: r } = await load(code); return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST food'({ code, id, body }) {      // 식당 직접 추가·삭제
      const { r } = await update(code, r => {
        const m = who(r, id); if (r.final) bad(409, '이미 정해진 약속이에요.');
        if (body.remove) { const f = r.foods.find(f => f.id === body.remove); if (f && (f.by === id || r.host === id)) { r.foods = r.foods.filter(x => x !== f); if (f.src === 'gov') r.gone = [...(r.gone || []), f.name].slice(-100); for (const k in r.votes.food) r.votes.food[k] = r.votes.food[k].filter(x => x !== f.id); } return; }
        const name = clean(body.name, 30) || bad(400, '식당 이름을 적어 주세요.'); if (r.foods.filter(f => !f.src).length >= 8) bad(409, '직접 추가는 8곳까지예요.'); if (r.foods.some(f => f.name === name)) bad(409, '이미 있는 식당이에요.');
        let url = ''; if (body.url) { try { const u = new URL(String(body.url).match(/https?:\/\/\S+/)?.[0] || ''); url = u.href.slice(0, 400); } catch { bad(400, '링크는 http로 시작하는 주소를 넣어 주세요.'); } }
        const fid = 'm' + randomBytes(4).toString('hex'); r.foods.push({ id: fid, name, memo: clean(body.memo, 60), url, by: m.id, who: m.n }); (r.votes.food[m.id] ||= []).push(fid);
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST final'({ code, id, body }) {
      const { r } = await update(code, r => {
        hostOnly(r, id); if (body.undo) { r.final = null; if (r.plan?.auto) r.plan = null; return; }
        const f = r.foods.find(f => f.id === body.id) || bad(400, '식당을 골라 주세요.');
        if (!r.plan) { const c = compute(r, seoulToday(now())), k = f.pick && pickNow(r, c, seoulToday(now())).list.includes(f) && r.pick || bad(409, '체크가 바뀌어서 추천이 맞지 않아요. 다시 추천받아 주세요.', 'stale'); r.plan = { day: k.day, place: f.place, menus: [f.kind], no: c.tally[k.day]?.[1] || 0, auto: true }; }
        const v = count(r, 'food')[f.id] || 0;
        r.final = { ...f, by: undefined, votes: v, tie: leaders(r.foods.map(f => f.id), count(r, 'food')).length > 1, doneAt: now() };   // at에는 지도 검색에 쓰는 동네 이름이 들어 있어서 덮어쓰지 않는다
      });
      return view(r, who(r, id), now(), mode, naver);
    },
    async 'POST room'({ code, id, body }) {      // 방장: 달 바꾸기, 방장 넘기기, 내보내기 / 누구나: 나가기
      const { r } = await update(code, r => {
        who(r, id);
        if (body.month) { hostOnly(r, id); if (r.plan) bad(409, '확정을 풀고 바꿔 주세요.'); r.month = monthOk(body.month, seoulToday(now())); const f = r.sample ? fakes(r.month, r.region) : []; r.members.forEach(m => { m.d = f.find(x => x.id === m.id)?.d || {}; }); r.votes.date = {}; r.foods = r.foods.filter(f => !f.pick); r.pick = null; trimVotes(r); if (['queued', 'running'].includes(r.ai?.status)) r.ai = { status: 'idle' }; }   // 추천은 지난 달 날짜로 나온 것이라 같이 지운다
        if (body.host) { hostOnly(r, id); const m = r.members.find(m => m.id === body.host) || bad(409, '이미 나간 사람이에요.'); if (m.bot) bad(400, '가상 인원에게는 넘길 수 없어요.'); r.host = m.id; return; }
        const out = body.leave ? id : body.kick; if (!out) return;
        if (body.kick) { hostOnly(r, id); if (body.kick === id) bad(400, '방장은 내보낼 수 없어요.'); }
        r.members = r.members.filter(m => m.id !== out); KINDS.forEach(k => delete r.votes[k][out]);
        if (out === r.host) r.host = r.members.find(m => !m.bot)?.id || '';
        freshMenus(r);
      });
      if (!r.members.some(m => !m.bot)) { await store.delete(key(code)); return { left: true }; }
      return body.leave ? { left: true } : view(r, who(r, id), now(), mode, naver);
    },
  };
  // 날짜, 만날 곳, 메뉴 후보가 있어야 추천할 수 있다
  function ready(r, body) { const c = compute(r, seoulToday(now())); if (!c.days.some(d => d.d === +body.day)) bad(400, '날짜를 골라 주세요.'); if (!c.places.length) bad(409, '두 명 이상이 출발역을 골라야 추천할 수 있어요.'); if (!c.menus.length) bad(409, '모두가 먹을 수 있는 메뉴가 없어요.'); return c; }
  // 마음에 안 든 이유를 반영한다. 비싸다 → 지난 추천의 평균보다 싸게, 멀다 → 더 가까운 역만, 메뉴 → 지난 메뉴는 빼고
  function spotsOf(b, r, c) { return only(Array.isArray(b.spots) ? b.spots : r.ask?.spots, c.places.map(p => p.n)).slice(0, 3); }   // 방장이 고른 후보 역. 안 골랐으면 전부
  function whyOf(r, c, why, budget, spots = []) {
    const last = r.foods.filter(f => f.pick), w = last.length ? only(why, Object.keys(WHY)) : [], o = { why: w, places: !w.includes('far') && c.places.some(p => spots.includes(p.n)) ? c.places.filter(p => spots.includes(p.n)) : c.places, menus: c.menus.map(m => m.n), budget };
    if (w.includes('price')) { const p = last.map(f => +(String(f.price || '').match(/[\d,]{4,}/)?.[0] || '').replace(/,/g, '')).filter(Boolean), avg = p.reduce((a, b) => a + b, 0) / p.length || budget || 20000; o.budget = Math.min(budget || Infinity, Math.max(8000, Math.floor(avg * .9 / 1000) * 1000)); }
    if (w.includes('far')) { const m = Math.max(...c.places.filter(p => last.some(f => f.place === p.n)).map(p => p.max)), l = c.places.filter(p => p.max < m); o.places = l.length ? l : [[...c.places].sort((a, b) => a.max - b.max)[0]]; }
    if (w.includes('menu')) { const no = last.map(f => f.kind), l = o.menus.filter(n => !no.includes(n)), more = pickMenus(c.bad, r.members.map(m => m.l), { n: 4 - l.length, skip: [...no, ...l] }).map(m => m.n); if (l.length + more.length) o.menus = [...l, ...more]; }
    return o;
  }
  function putPicks(r, items, src, day, w) { r.shown3 = [...new Set([...(r.shown3 || []), ...items.map(x => x.name)])].slice(-60); r.foods = [...items.slice(0, 3).map(x => ({ src, ...x, id: 'k' + randomBytes(4).toString('hex'), pick: true })), ...r.foods.filter(f => !f.pick)]; r.pick = { day, no: compute(r, seoulToday(now())).tally[day]?.[1] || 0, by: src, why: w?.why || [], cap: w?.why.includes('price') ? w.budget : 0 }; trimVotes(r); }
  const timeOk = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || ''), setOf = b => ({ time: timeOk(b.time) ? b.time : '', budget: BUDGET.includes(b.budget) ? b.budget : 0, cond: only(b.cond, COND) });
  // AI에게 보내는 것. 이름과 출발역은 없고, 역마다 가장 먼 사람과 평균 시간만 있다
  function question(r) {
    const c = compute(r, seoulToday(now())), P = r.plan, w = whyOf(r, c, P ? [] : r.ask.why, r.set.budget, P ? [] : r.ask.spots), vp = count(r, 'place'), clean1 = n => n.replace(/역$/, '');
    return { free: !P, region: REGION[r.region], places: P ? [{ n: clean1(P.place) }] : w.places.map(p => ({ n: clean1(p.n), max: p.max, avg: p.avg, v: vp[p.n] || 0 })), date: r.month[0] + '년 ' + dayText(r.month, P ? P.day : r.ask.day), time: r.set.time, count: r.members.length, menus: P ? P.menus : w.menus, why: w.why, w, skip: P ? [] : (r.shown3 || []).slice(-12), votes: count(r, 'menu'), budget: w.budget, cond: r.set.cond, bad: c.bad, etc: c.etc };
  }
  function putFoods(r, items) { r.foods = [...items.map((x, i) => ({ id: 'a' + (r.aiCount || 0) + i, src: 'ai', ...x })), ...r.foods.filter(f => f.src !== 'ai')]; trimVotes(r); }

  async function handle(req) {
    try {
      const u = new URL(req.url); if (req.method === 'GET' && u.pathname === '/api/usage') { const d = await spent(); return json({ 쓴_돈_달러: +d.usd.toFixed(3), 한도_달러: aiBudget, AI_추천_횟수: d.n, 참고: '토큰 수로 계산한 값이에요. 찾는 중인 추천은 끝날 때까지 ' + aiHold + '달러로 잡혀 있어요.' }); }
      const p = u.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean), tok = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!/^[\w-]{20,64}$/.test(tok)) bad(401, '브라우저 저장 공간을 쓸 수 없어요. 시크릿 창이라면 일반 창에서 열어 주세요.');
      const origin = req.headers.get('origin'); if (origin && new URL(origin).host !== u.host) bad(403, '다른 사이트에서 온 요청이에요.');
      let body = {}; if (req.method === 'POST') { const t = await req.text(); if (t.length > 6000) bad(413, '내용이 너무 길어요.'); try { body = JSON.parse(t || '{}'); } catch { bad(400, '요청을 읽지 못했어요.'); } if (!body || typeof body !== 'object' || Array.isArray(body)) bad(400, '요청을 읽지 못했어요.'); }
      if (p[0] !== 'rooms' || p.length > 3) bad(404, '없는 주소예요.');
      const code = (p[1] || '').toUpperCase(), name = req.method + ' ' + (!code ? 'rooms' : p[2] || 'room'), f = Object.hasOwn(routes, name) ? routes[name] : bad(404, '없는 주소예요.');
      return json(await f({ code, tok, id: code && idOf(tok, code), body, q: u.searchParams }));
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.message, code: e.code }, e.status);
      console.error('api', e?.name, e?.message); return json({ error: '서버에 문제가 생겼어요. 잠시 뒤에 다시 해 주세요.' }, 500);
    }
  }
  // 뒤에서 도는 검색. job 번호가 맞는 요청만, 한 번만 실행한다.
  async function runJob(code, job, ai) {
    let q; await update(code, r => { if (!job || r.ai?.job !== job || r.ai.status !== 'queued') bad(409, '이미 처리한 요청이에요.'); r.ai = { ...r.ai, status: 'running' }; q = question(r); q.region1 = r.region; q.spots = r.plan ? [r.plan.place] : q.w.places.map(p => p.n); q.last = r.foods.filter(f => f.pick).map(f => f.kind); });
    const gov = await places.best?.({ region: q.region1, stations: q.spots, menus: q.menus, more: q.free ? allowedMenus(q.bad).map(m => m.n).filter(n => !q.menus.includes(n) && !(q.why.includes('menu') && q.last.includes(n))) : [], budget: q.budget, bad: q.bad, skip: q.skip }).catch(e => { console.error('best', e?.message); }) || []; for (const x of gov) x.place = x.place.replace(/역$/, '');
    for (const x of gov.filter(x => x.baek)) if (!q.menus.includes(x.kind) && q.menus.length < 6) q.menus = [...q.menus, x.kind];   // 백년가게 메뉴는 후보에 넣어 준다
    q.best = gov.filter(x => q.menus.includes(x.kind)).slice(0, 8);
    let res, msg; try { res = await ai(q); res.items = res.items.map(x => { const g = gov.find(g => g.place === x.place && sameName(g.name, x.name)); return g ? { ...x, tags: g.tags.filter(t => t !== '체인점'), address: x.address || g.address } : x; }); await spend(res.usd - aiHold); } catch (e) { if (e?.usd >= 0) await spend(e.usd - aiHold);   // 얼마 썼는지 모르면 최대치를 그대로 둔다
      console.error('ai', e?.name, e?.status, e?.message?.slice(0, 200)); msg = e?.constructor?.name === 'AiError' ? e.message + '. 다시 눌러 주세요.' : 'AI 검색에 연결하지 못했어요. 잠시 뒤에 다시 눌러 주세요.'; }
    // AI가 세 곳을 못 채우면 정부 자료로 채운다. AI가 보고 뺀 곳(넘긴 후보, 메모에 나온 곳)은 다시 넣지 않는다
    if (q.free && res?.items.length && res.items.length < 3) try {
      for (const place of q.spots) {
        const left = 3 - res.items.length; if (!left) break; const other = q.menus.filter(m => !res.items.some(x => x.kind === m));
        const g = await places({ region: q.region1, station: place, menus: other.length ? other : q.menus, budget: q.budget, bad: q.bad, skip: [...q.skip, ...gov.map(x => x.name), ...res.items.map(x => x.name)], n: left + 3 });
        res.items.push(...g.items.filter(x => !res.note.includes(x.name)).slice(0, left).map(x => ({ ...x, place: place.replace(/역$/, '') })));
      }
    } catch (e) { console.error('fill', e?.message); }
    await update(code, r => { if (r.ai?.job !== job) return; if (msg) { r.ai = { status: 'error', at: now(), msg }; return; }
      if (q.free && !r.plan) { const real = new Map(q.spots.map(n => [n.replace(/역$/, ''), n])), l = res.items.filter(x => real.has(x.place)); if (l.length) putPicks(r, l.map(x => ({ ...x, place: real.get(x.place) })), 'ai', r.ask.day, q.w); }
      else if (q.free) { r.ai = { status: 'idle' }; return; }   // 기다리는 사이 방장이 직접 확정했으면 버린다
      else if (res.items.length && !r.final) putFoods(r, res.items); r.ai = { status: res.items.length ? 'done' : 'empty', at: now(), note: res.note, use: res.use }; });
  }
  async function purge() { let n = 0; for (const k of await store.list('room/')) { const x = await store.get(k); if (!x) continue; if (endOf(x.data.month) < now()) { await store.delete(k); n++; } else if (expire(x.data, now())) await store.set(k, x.data, { onlyIfMatch: x.etag }); } for (const k of await store.list('quota/')) if (+k.slice(6) < seoulToday(now()) - 1) await store.delete(k); return n; }
  return { handle, runJob, purge };
}
