import { ALG, DIS, LIKE, COND, BUDGET, WHY, MAX, W, dateDone, daysIn, dow, ymd, dayText, seoulToday, leaders } from './shared/core.js'; import { calUrl, calFile } from './shared/cal.js';
import { makeTable, sound, calm } from './table.js';
import { dish, dishFor } from './dish.js';
import { pixelate, face } from './pixel.js';
import { makeMap } from './map.js';
import { nearest, REGION, stations, stName, lines, linesAt } from './shared/subway.js';
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LS = 'yaksok-v1', today = seoulToday(), nowMo = [Math.floor(today / 1e4), Math.floor(today / 100) % 100];
const addMo = ([y, m], n) => { const k = y * 12 + m - 1 + n; return [Math.floor(k / 12), k % 12 + 1]; }, moText = ([y, m]) => y + '년 ' + m + '월', moIdx = ([y, m]) => y * 12 + m;
const EASY = ['매운 음식', '날음식(회)', '내장류', '오이', '고수', '새우', '땅콩', '우유'];

const LOCAL = globalThis.yakLocal;   // 깃허브 페이지 체험판이면 서버 대신 브라우저 안에서 돈다
let L = { rooms: {}, nick: '', snd: false }; try { L = { ...L, ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(LS, JSON.stringify(L)); } catch {} };
const newTok = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => b.toString(16).padStart(2, '0')).join('');
let R = null, J = null, tab = 'date', code = '', pend = {}, sending = false, timer, saveT, lastAct = Date.now(), fails = 0, epoch = 0, vq = Promise.resolve(), vn = 0, vbad = false;
const D = { dmode: 'ok', nick: L.nick, title: '', month: today % 100 > 15 ? addMo(nowMo, 1) : nowMo, region: 'seoul', code: '', msg: '', q: '', fn: '', fu: '', fm: '', host: null, busy: '' };

// ---- 서버와 이야기하기
async function api(method, path, body, tok) {
  let r; try { r = await (LOCAL || fetch)('/api/rooms' + path, { method, headers: { authorization: 'Bearer ' + (tok || L.rooms[code]?.t || newTok()), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) }); }
  catch { throw Object.assign(new Error('인터넷 연결을 확인해 주세요.'), { net: true }); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || (r.status === 429 ? '요청이 너무 많아요. 1분 뒤에 다시 해 주세요.' : '서버에 연결하지 못했어요.')), { code: j.code, status: r.status }); return j;
}
const toast = (() => { let t; return m => { const e = $('toast'); e.textContent = m; e.hidden = false; clearTimeout(t); t = setTimeout(() => e.hidden = true, 3500); }; })();
// 도트 아이콘
const IC = { pin: 'M3 1h3v1h-3zM2 2h5v1h-5zM1 3h2v1h-2zM6 3h2v1h-2zM1 4h2v1h-2zM6 4h2v1h-2zM2 5h5v1h-5zM3 6h3v1h-3zM4 7h1v1h-1zM4 8h1v1h-1z', prev: 'M5 1h2v1h-2zM4 2h2v1h-2zM3 3h2v1h-2zM2 4h2v1h-2zM3 5h2v1h-2zM4 6h2v1h-2zM5 7h2v1h-2z', next: 'M2 1h2v1h-2zM3 2h2v1h-2zM4 3h2v1h-2zM5 4h2v1h-2zM4 5h2v1h-2zM3 6h2v1h-2zM2 7h2v1h-2z', check: 'M7 1h1v1h-1zM6 2h2v1h-2zM5 3h2v1h-2zM0 4h2v1h-2zM4 4h2v1h-2zM1 5h4v1h-4zM2 6h2v1h-2z', x: 'M1 1h2v1h-2zM6 1h2v1h-2zM2 2h2v1h-2zM5 2h2v1h-2zM3 3h3v1h-3zM3 4h3v1h-3zM3 5h3v1h-3zM2 6h2v1h-2zM5 6h2v1h-2zM1 7h2v1h-2zM6 7h2v1h-2z', o: 'M3 1h3v1h-3zM2 2h1v1h-1zM6 2h1v1h-1zM1 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM7 5h1v1h-1zM2 6h1v1h-1zM6 6h1v1h-1zM3 7h3v1h-3z' }, ic = k => '<svg class="ic" viewBox="0 0 9 9" aria-hidden="true"><path d="' + IC[k] + '"/></svg>';
// ---- AI가 찾는 동안 다른 탭에 가거나 나갔다 와도 결과를 알려 준다. 찾는 일은 서버에서 계속 돈다
const finding = v => ['queued', 'running'].includes(v?.ai?.status), title = () => { document.title = (D.news ? '● 추천이 나왔어요 | ' : '') + (R ? (R.title || '약속 방') + ' | 약속 메뉴 합의기' : '약속 메뉴 합의기'); };
function news(v) {
  const ok = v.ai.status === 'done', m = ok ? 'AI가 갈 만한 곳을 골랐어요.' : 'AI가 추천을 끝내지 못했어요. 눌러서 확인해 주세요.'; D.news = document.hidden; title();
  if (document.hidden) { D.say = m; try { if (Notification.permission === 'granted') { const n = new Notification(v.title || '약속 메뉴 합의기', { body: m, tag: 'yaksok' + v.code, icon: 'icon.svg' }); n.onclick = () => { focus(); if (R?.code !== v.code) openRoom(v.code); n.close(); }; } } catch {} } else toast(m);
}
function heard(v) {      // 방 상태를 받을 때마다: 찾는 중이면 적어 두고, 끝났으면 한 번만 알린다
  const w = L.wait ||= {}; if (finding(v)) { if (!w[v.code]) { w[v.code] = Date.now(); keep(); } return false; }
  if (!w[v.code]) return false; delete w[v.code]; keep(); if (v.code === code) D.why = []; if (v.ai.status === 'idle') return false; news(v); return true;
}
setInterval(async () => {      // 첫 화면이나 다른 방에 있을 때
  for (const [c, at] of Object.entries(L.wait || {})) { if (c === code) continue; if (!L.rooms[c] || Date.now() - at > 9e5) { delete L.wait[c]; keep(); continue; }
    try { const v = await api('GET', '/' + c, null, L.rooms[c].t); if (v.join) { delete L.wait[c]; keep(); } else if (c !== code && heard(v)) { L.rooms[c].news = true; keep(); } else continue; if (!R && !J) draw(); } catch (x) { if (x.code === 'noroom') { delete L.wait[c]; keep(); } } }
}, 6000);
function applyView(v) {      // 아직 서버에 안 보낸 내 체크는 지우지 않고 위에 얹는다
  if (R && R.code === v.code && !R.me.host && v.me.host) toast('이제 내가 방장이에요. 추천을 받고 확정할 수 있어요.');
  if (vn && R) { v.mine = R.mine; v.votes = R.votes; } if (R && !R.plan && v.plan && tab === 'vote') tab = 'eat'; if (heard(v) && !document.activeElement?.matches('input,select')) { tab = v.plan ? 'eat' : 'vote'; D.side = tab; } R = v; const p = pend; if (p.d) for (const k in p.d) { if (p.d[k]) R.me.d[k] = p.d[k]; else delete R.me.d[k]; }
  for (const k of ['f', 'l', 'etc', 'loc']) if (k in p) R.me[k] = p[k];
  const x = L.rooms[v.code]; if (x && (x.title !== v.title || x.m?.[1] !== v.month[1])) { x.title = v.title; x.m = v.month; keep(); }
}
function edit(patch) {
  if (patch.d) { patch.d = { ...pend.d, ...patch.d }; } if (patch.done) patch.done = [...(pend.done || []), patch.done]; Object.assign(pend, patch); applyView(R); saving('저장 중…'); clearTimeout(saveT); saveT = setTimeout(flush, 500); draw();
}
async function flush() {
  if (sending || !Object.keys(pend).length || !R) return; sending = true; const p = pend, c = code, e = epoch; pend = {};
  const back = () => { const d = { ...p.d, ...pend.d }; pend = { ...p, ...pend, ...(p.d || pend.d ? { d } : {}), ...(p.done || pend.done ? { done: [...(p.done || []), ...(pend.done || [])] } : {}) }; };
  try { const v = await api('POST', '/' + c + '/me', p); if (e !== epoch) return; applyView(v); fails = 0; saving(Object.keys(pend).length ? '저장 중…' : '저장했어요'); draw(); }
  catch (x) { if (e !== epoch) return; if (x.net || x.status >= 500 || x.status === 429) { back(); applyView(R); fails++; saving('연결이 끊겼어요. 자동으로 다시 저장할게요.', 1); } else gone(x) || (toast(x.message), refresh(true)); }
  finally { sending = false; if (e === epoch && Object.keys(pend).length) { clearTimeout(saveT); saveT = setTimeout(flush, fails ? Math.min(15000, 2000 * fails) : 100); } }
}
const saving = (t, bad) => { clearTimeout(saving.t); if (t === '저장했어요') saving.t = setTimeout(() => saving(''), 2500); D.saved = t; for (const i of ['save', 'wSave']) if ($(i)) { $(i).textContent = t; $(i).className = bad ? 'err' : ''; } };
function gone(x) { if (x.code === 'noroom' || x.code === 'notmember') { const t = x.code === 'noroom' ? x.message : '방장이 자리를 정리했거나 이미 나온 방이에요.'; delete L.rooms[code]; keep(); goHome(); D.msg = t; draw(); return true; } }
async function act(path, body, busy) {
  if (D.busy) return; D.busy = busy || path; draw(); const e = epoch;
  try { if (Object.keys(pend).length) await flush(); await vq; const v = await api('POST', '/' + code + path, body || {}); if (e !== epoch) return; if (v.left) { delete L.rooms[code]; keep(); goHome(); return true; } applyView(v); return true; }
  catch (x) { if (e === epoch && !gone(x)) { if (path === '/ai' && x.status === 429) D.noai = true; toast(x.message); refresh(true); } }
  finally { D.busy = ''; draw(); }
}
async function refresh(force) {
  clearTimeout(timer); if (!R) return; const e = epoch;
  if ((!document.hidden || finding(R)) && !sending) try { const v = await api('GET', '/' + code + (force ? '' : '?rev=' + R.rev)); if (e !== epoch) return; if (v.join) gone({ code: 'notmember' }); else if (!v.same && !sending) { applyView(v); draw(); } if (fails) { fails = 0; saving(''); } }
  catch (x) { if (e !== epoch) return; if (!gone(x) && x.net) { fails++; saving('연결이 끊겼어요. 다시 연결하는 중이에요.', 1); } }
  if (R && e === epoch) { clearTimeout(timer); timer = setTimeout(refresh, Date.now() - lastAct > 6e5 ? 30000 : 5000); }
}
function goHome() { $('dlg').open && $('dlg').close(); stageKey = ''; epoch++; clearTimeout(timer); clearTimeout(saveT); if (Object.keys(pend).length && code) api('POST', '/' + code + '/me', pend).catch(() => {}); R = J = null; pend = {}; sending = false; code = ''; D.msg = ''; D.host = null; D.why = []; D.line = D.q = ''; D.noai = false; history.replaceState(null, '', location.pathname); draw(); scrollTo(0, 0); }
async function openRoom(c, tok) {
  epoch++; const e = epoch; R = J = null; pend = {}; code = c.toUpperCase(); if (tok) L.rooms[code] = { ...L.rooms[code], t: tok };
  D.busy = 'open'; D.msg = ''; D.host = null; D.why = []; D.line = D.q = ''; D.noai = false; draw(); const t = L.rooms[code]?.t || newTok();
  try { const v = await api('GET', '/' + code, null, t); if (e !== epoch) return; if (v.join) { delete L.rooms[code]; J = v; J.t = t; } else enter(v, t); }
  catch (x) { if (e !== epoch) return; if (x.code === 'noroom') delete L.rooms[code]; code = ''; D.msg = LOCAL && x.code === 'noroom' ? '이 기기에서 만든 방이 아니에요. 체험판에서는 이 기기에서 만든 방만 열려요.' : x.message; history.replaceState(null, '', location.pathname); }
  keep(); D.busy = ''; draw(); scrollTo(0, 0);
}
function enter(v, t) { const back = L.wait?.[v.code] || L.rooms[v.code]?.news || finding(v); J = null; code = v.code; L.rooms[code] = { t, title: v.title, m: v.month, at: Date.now() }; L.nick = v.me.n; keep(); applyView(v); saving(''); tab = v.final || v.plan ? 'eat' : !dateDone(v.me.d, v.month, today) ? 'date' : !v.me.done.food ? 'food' : !v.me.done.loc ? 'loc' : 'vote'; if (v.sample && !LOCAL) tab = 'vote'; if (back) { tab = v.plan ? 'eat' : 'vote'; D.side = tab; } if (location.hash !== '#' + code) history.replaceState(null, '', '#' + code); clearTimeout(timer); timer = setTimeout(refresh, 5000); }

// ---- 그리기. 글자를 입력하는 중인 칸은 다시 그리지 않아서 한글이 끊기지 않는다.
let late = false;
function paint(el, html) {
  if (el._h === html) return; const a = document.activeElement;
  if (el.contains(a) && a.matches('input:not([type=checkbox]),select') && !el._force) { late = true; return; }
  const sel = el.contains(a) && a.dataset.k ? '[data-k="' + CSS.escape(a.dataset.k) + '"]' : ''; const open = [...el.querySelectorAll('details[open][id]')].map(d => d.id);
  el.innerHTML = el._h = html; open.forEach(i => { const d = document.getElementById(i); if (d) d.open = true; }); if (sel) el.querySelector(sel)?.focus({ preventScroll: true });
}
const HOME = ['삼겹살', '초밥', '피자', '라멘', '부대찌개', '치킨', '해물탕', '비빔밥', '햄버거', '떡볶이', '김밥', '타코', '딤섬', '폭립', '물냉면', '오므라이스', '타코야키', '크림 파스타'], TB = {}, tableOf = id => TB[id] ||= makeTable($(id)), seatsOf = () => R.members.map(m => ({ id: m.id, n: m.n.replace('(가상)', ''), me: m.id === R.me.id, k: [m.date, m.food, m.loc], ...(wide() ? { w: 1 } : {}) }));
// 폭 900px부터는 컴퓨터 화면(왼쪽 입력, 가운데 식탁과 지도, 오른쪽 결과). 그보다 좁으면 단계별 휴대폰 화면
const WIDE = matchMedia('(min-width:900px)'), wide = () => WIDE.matches; WIDE.addEventListener('change', () => { for (const i of ['tab', 'wL', 'wR']) $(i)._force = true; draw(); for (const i of ['tab', 'wL', 'wR']) $(i)._force = false; });
let stageKey = '', ticketOn = false, finalOn = '';
const chips = (g, list, sel, label = x => x) => list.map(x => '<button data-a="chip" data-g="' + g + '" data-c="' + esc(x) + '" data-k="' + g + esc(x) + '" aria-pressed="' + sel.includes(x) + '">' + esc(label(x)) + '</button>').join('');
const mapq = f => { const s = (f.place || R.plan?.place || '').replace(/역$/, ''); return f.src === 'ai' && s && f.name.includes(s) ? f.name : mapq0(f); };   // 가게 이름에 동네가 있으면 역 이름을 덧붙이지 않는다
const mapq0 = f => f.name + ' ' + (f.place && !R.plan ? stName(f.place) : f.src === 'naver' ? f.address.split(' ').slice(1, 4).join(' ') : f.src === 'gov' && typeof f.at === 'string' ? f.at : spot());
const PHONE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), nmap = e => PHONE ? 'https://m.map.naver.com/search?query=' + e : 'https://map.naver.com/p/search/' + e, kmap = e => PHONE ? 'https://m.map.kakao.com/actions/searchView?q=' + e : 'https://map.kakao.com/?q=' + e;   // 폰에서 컴퓨터용 주소를 열면 앱 연결 화면에서 멈춘다
const maps = (q, dir, only) => { const e = encodeURIComponent(q); return '<div class="' + (dir ? 'go' : 'maps') + '">' + [['네이버 지도', nmap(e)], ['카카오맵', kmap(e)], dir ? ['구글 길찾기', 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + e] : ['구글 지도', 'https://www.google.com/maps/search/?api=1&query=' + e]].filter(a => !only || a[0] === '네이버 지도').map(a => '<a target="_blank" rel="noopener noreferrer" href="' + a[1] + '">' + a[0] + '</a>').join('') + '</div>'; };
const opt = (v, t, s) => '<option value="' + esc(v) + '"' + (String(v) === String(s) ? ' selected' : '') + '>' + esc(t) + '</option>';
const spot = () => (R.region === 'daegu' && !['경산', '하양', '영남대'].includes(R.plan.place) ? '대구 ' : '') + stName(R.plan.place);

function drawHome() {
  const mine = Object.entries(L.rooms).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 5);
  paint($('homeSheet'), `${mine.length ? '<h2>내 방</h2><div class="mine-list">' + mine.map(([c, x]) => '<button data-a="open" data-c="' + c + '"><span>' + esc(x.title || '약속 방') + '</span><small>' + (x.news ? '<b>추천 나왔어요</b>' : L.wait?.[c] ? 'AI가 찾는 중…' : (x.m ? x.m[1] + '월 · ' : '') + c) + '</small></button>').join('') + '</div><div class="sec">' : '<div>'}<h2>방 만들기</h2><label for="nick">내 이름</label><input id="nick" maxlength="8" placeholder="예: 지우" autocomplete="off" value="${esc(D.nick)}">
<label for="title">약속 이름 <small>(안 적어도 돼요)</small></label><input id="title" maxlength="20" placeholder="예: 종강 파티" autocomplete="off" value="${esc(D.title)}">
<div class="two"><div><span class="lab">언제쯤</span><div class="row" style="flex-wrap:nowrap"><button data-a="hm" data-n="-1" data-k="hm-" aria-label="이전 달" ${moIdx(D.month) <= moIdx(nowMo) ? 'disabled' : ''}>${ic('prev')}</button><b class="grow" style="text-align:center">${moText(D.month)}</b><button data-a="hm" data-n="1" data-k="hm+" aria-label="다음 달" ${moIdx(D.month) >= moIdx(nowMo) + 11 ? 'disabled' : ''}>${ic('next')}</button></div></div>
<div><span class="lab">어디서</span><div class="chips like" style="margin-top:0">${chips('reg', Object.keys(REGION), [D.region], x => REGION[x])}</div></div></div>
<button class="main wide mt" data-a="make" ${D.busy ? 'disabled' : ''}>${D.busy === 'make' ? '식탁 차리는 중…' : '합의 시작!'}</button></div>
<div class="sec"><h3>코드로 입장</h3><div class="row" style="margin-top:12px;flex-wrap:nowrap"><input id="code" maxlength="300" placeholder="방 코드나 초대 링크" aria-label="방 코드나 초대 링크" autocomplete="off" autocapitalize="characters" value="${esc(D.code)}"><button class="ent" data-a="enter" ${D.busy ? 'disabled' : ''} style="flex:none">입장</button></div>
<p role="status" class="note err">${esc(D.busy === 'open' ? '' : D.msg)}</p>${D.busy === 'open' ? '<p class="note"><span class="spin"></span>방을 여는 중이에요</p>' : ''}${LOCAL ? '' : `<button class="link" data-a="sample" ${D.busy ? 'disabled' : ''}>가상 인원 4명이 있는 예시 방 구경하기</button>`}</div><footer>AI 도움으로 제작 · 개강함 · <a href="about.html">만든 방법과 한계</a></footer>`);
  if (!drawHome.on) { drawHome.on = true; intro(); }
}
// 첫 화면: 가상 인원이 앉고, 장전되고, 탕! 그다음부터는 2초마다 다른 음식이 나온다
async function intro() {
  const t = tableOf('homeTable'), N = ['민서', '도윤', '하린', '준호', '서아'].map((n, i) => ({ id: i, n, k: [0, 0, 0] })), z = ms => new Promise(r => setTimeout(r, ms)), off = () => R || J, foods = [...HOME].sort(() => Math.random() - .5), full = N.map(x => ({ ...x, k: [1, 1, 1] })); let at = 0, open = false; t.sync([N[0]], { food: foods[0] });
  const cycle = () => { if (calm) return; setInterval(() => { if (off() || document.hidden) return; const food = foods[at = (at + 1) % foods.length]; t.sync(full, { open: true, still: !open, food }); open = true; }, 2000); };
  const show = async () => { await (document.fonts?.ready || 0); for (let i = 2; i <= 5; i++) { await z(500); if (off()) return; t.sync(N.slice(0, i)); } await z(700);
    for (let i = 1; i <= 5; i++) { if (off()) return; t.sync(N.map((x, j) => j < i ? full[j] : x)); await z(260); } await t.idle(); await z(500); if (off()) return; open = true; await t.fire({ spin: false }); };
  await show(); cycle();
}
function drawJoin() {
  tableOf('joinTable').sync(Array.from({ length: J.count }, (_, i) => ({ id: i, n: '친구', k: [0, 0, 0] })), { still: true });
  paint($('joinSheet'), `<h2>${esc(J.title || '약속')}에 초대받았어요</h2><p>${moText(J.month)}에 만날 날을 정하는 방이에요. 지금 ${J.count}명이 앉아 있어요.</p>
${J.full ? '<p class="err">여덟 자리가 다 찼어요. 방장에게 물어봐 주세요.</p>' : `<label for="jnick">내 이름</label><input id="jnick" maxlength="8" placeholder="예: 지우" autocomplete="off" value="${esc(D.nick)}"><p class="err note" role="alert">${esc(D.msg)}</p><button class="main wide" data-a="join" ${D.busy ? 'disabled' : ''}>자리에 앉기</button><p class="note mt">가입도 전화번호도 필요 없어요. 못 먹는 음식과 출발역은 이름 없이 합쳐서만 보여 줘요. 방은 약속 달이 끝나고 7일 뒤에 지워져요.</p><p class="note">다른 기기에서 이미 앉았다면, 그 기기의 방 관리에서 이어하기 링크를 복사해 여세요.</p>`}<button class="link" data-a="home">처음으로</button>`);
}
const nameList = l => l.length > 3 ? l.slice(0, 3).join(', ') + ' 외 ' + (l.length - 3) + '명' : l.join(', ');
function drawStage() {      // 새 상태를 식탁에 전한다. 확정되는 순간을 봤다면 탕! 하고 나서 티켓이 나온다.
  const t = tableOf('roomTable'), first = stageKey !== R.code, open = !!R.plan, l = seatsOf(), food = open ? dishFor(R.plan, R.final) : '';
  if (first) { drawStage.busy = ''; stageKey = R.code; ticketOn = open; t.clear(); t.sync(l, { open, still: true, food }); }
  else if (open && !ticketOn && drawStage.busy !== R.code) { const c = drawStage.busy = R.code; D.view = 'table'; scrollTo(0, 0); t.sync(l, { food }); Promise.race([t.fire().then(() => 1), new Promise(k => setTimeout(k, 7000))]).then(ok => { if (drawStage.busy !== c) return; drawStage.busy = ''; if (R?.code !== c) return; ticketOn = !!R.plan; if (!ok) t.sync(seatsOf(), { open: ticketOn, still: true, food }); drawTicket(true); }); }
  else if (!open && ticketOn) { ticketOn = false; t.sync(l, { still: true }); } else if (!drawStage.busy) t.sync(l, { open, food });
  const fid = R.final?.id || '', again = !first && ticketOn && !drawStage.busy && fid && fid !== finalOn; finalOn = fid; if (again) { D.view = 'table'; scrollTo(0, 0); } drawTicket(again);   // 식당까지 정해지면 영수증을 새로 뽑는다
}
const clock = t => { if (!t) return '시간은 아직 안 정했어요'; const [h, m] = t.split(':').map(Number); return (h < 12 ? '오전 ' + h : (h === 12 ? '낮 ' : h < 18 ? '오후 ' : '저녁 ') + (h === 12 ? 12 : h - 12)) + '시' + (m ? ' ' + m + '분' : ''); };
// 방 코드를 진짜 바코드(코드39)로 찍는다. 1은 굵은 줄, 0은 가는 줄이고 막대와 빈칸이 번갈아 나온다
const C39 = Object.fromEntries('A100001001 B001001001 C101001000 D000011001 E100011000 F001011000 G000001101 H100001100 I001001100 J000011100 K100000011 L001000011 M101000010 N000010011 O100010010 P001010010 Q000000111 R100000110 S001000110 T000010110 U110000001 V011000001 W111000000 X010010001 Y110010000 Z011010000 0000110100 1100100001 2001100001 3101100000 4000110001 5100110000 6001110000 7000100101 8100100100 9001100100 *010010100'.split(' ').map(x => [x[0], x.slice(1)]));
function bars(t) { let x = 0, d = ''; for (const c of '*' + t + '*') { [...C39[c]].forEach((b, i) => { const w = b === '1' ? 3 : 1; if (i % 2 === 0) d += `M${x} 0h${w}v40h-${w}z`; x += w; }); x += 1; } return `<svg class="bar" viewBox="0 0 ${x - 1} 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" shape-rendering="crispEdges"/></svg>`; }
// 영수증 뽑기: 투입구가 열리고, 종이가 한 번에 지이잉 밀려 나오면서 식탁을 아래로 밀고, 뜯기면서 살짝 흔들린다
const PRINT = { slot: .3, start: .4, roll: 2.3, swing: 1.5 };   // 초. 숫자를 바꾸면 빠르기가 바뀐다
function print(box) {
  if (calm || document.hidden || !box) return; const [slot, win, tail] = box.children, pp = win.firstElementChild, h = pp.offsetHeight, t0 = performance.now(), P = PRINT, cl = v => Math.max(0, Math.min(1, v));
  const end = () => { for (const e of [slot, win, pp, tail]) e.removeAttribute('style'); };
  const step = now => {
    if (!box.isConnected) return; if (document.hidden) return end(); const t = (now - t0) / 1000, k = cl((t - P.start) / P.roll), g = cl((t - P.start - P.roll) / P.swing);
    const z = k < .06 ? k * k / .1128 : k > .94 ? 1 - (1 - k) ** 2 / .1128 : (k - .03) / .94;
    slot.style.transform = `scaleX(${1 - (1 - cl(t / P.slot)) ** 3})`; win.style.height = z * h + 'px'; win.style.visibility = k ? '' : 'hidden';
    pp.style.transform = `translate(${k > 0 && k < 1 ? Math.sin(t * 140) * .35 : 0}px,${-(1 - z) * h - 9 * (1 - cl(g * 5))}px) rotate(${g > 0 ? Math.sin(g * 15) * (1 - g) ** 2 * 1.6 : 0}deg)`; tail.style.opacity = cl(g * 4); tail.style.pointerEvents = g > .2 ? '' : 'none';
    g < 1 ? requestAnimationFrame(step) : end();
  }; step(t0);
}
function drawTicket(pop) {
  const n = R.members.length, f = R.final, p = R.plan, no = [...R.bad, ...R.etc], show = ticketOn && p; $('stage').classList.toggle('open', !!show); $('rTitle').textContent = R.title || R.month[1] + '월 약속'; paint($('codeBar'), '<span>방 코드</span><b>' + R.code + '</b><button data-a="code">복사</button>' + (n < MAX && !LOCAL ? '<button class="' + (n < 2 ? 'main' : '') + '" data-a="invite">초대</button>' : ''));
  $('codeBar').hidden = !!show; $('stage').classList.toggle('mini', !wide() && !show && !drawStage.busy && (['date', 'food', 'loc'].includes(tab) || tab === 'eat' || !!R.pick || finding(R)));      // 영수증에 방 코드가 같이 찍힌다
  const dn = show ? dishFor(p, f) : '', links = f ? maps(mapq(f), true, f.src === 'naver') : '', row = (t, a, b) => `<div class="rl"><span>${t}</span><p><b>${a}</b>${b ? '<small>' + b + '</small>' : ''}</p></div>`;
  paint($('ticket'), show ? `<div class="rcw"><div class="rslot"></div><div class="rwin"><div class="rpp"><div class="rc"><h2>약속 영수증</h2><p class="rn">${esc(R.members.map(m => m.n.replace('(가상)', '')).join(', '))} · ${n}명</p>
${row('날짜', dayText(R.month, p.day), clock(R.set.time))}${row('장소', esc(f ? f.name : spot()), esc(f ? spot() + ' 근처' + (f.address ? ', ' + f.address : '') : '식당은 아직 고르는 중이에요'))}
<div class="rl rm"><span>메뉴</span><p><b>${esc(p.menus.join(' / '))}</b></p><svg viewBox="-74 -74 148 148" data-dish="${esc(dn)}" aria-hidden="true"></svg></div>
<div class="rx"><p>${f ? n + '명 중 ' + f.votes + '명이 고른 식당 · ' + esc(p.menus.join(', ')) : '식당은 아직 고르는 중이에요'}${R.sample ? ' · 예시 방' : ''}</p>${no.length ? '<p>식당에 꼭 확인: ' + esc(no.join(', ')) + '</p>' : ''}${R.planOld.length ? '<p class="warn"><b>' + esc(R.planOld.join('. ')) + '</b></p>' : ''}${links}</div>
<div class="rb">${bars(R.code)}<p>방 코드 <b>${R.code}</b><button data-a="code">복사</button></p></div></div></div></div>
<div class="rtail">${f ? '<button class="main wide" data-a="share">단톡방에 보내기</button><button class="wide" style="margin-top:10px" data-a="cal">' + (APPLE ? '캘린더에 넣기' : '구글 캘린더에 넣기') + '</button>' + (R.me.host ? '<button class="link" data-a="unfinal">식당 다시 정하기</button>' : '') : (tab !== 'eat' && !wide() ? '<button class="main wide" data-v="eat">식당 고르러 가기</button>' : '') + (R.me.host ? '<button class="link" data-a="unplan">확정 풀기</button>' : '')}</div></div>` : '');
  if (pop && show) print($('ticket').firstElementChild);
  const pic = $('ticket').querySelector('[data-dish]'); if (pic && !pic.innerHTML && dn) pixelate(dish(dn).h).then(h => pic.innerHTML = h);
  const left = R.members.filter(m => !(m.date && m.food && m.loc)).map(m => m.id === R.me.id ? '나' : m.n);
  const late = R.members.filter(m => m.id !== R.me.id && !m.n.endsWith('(가상)') && !(m.date && m.food && m.loc)), poke = late.length && !LOCAL ? '<button data-a="poke">독촉 보내기</button>' : '';
  const W = wide(), invite = n < MAX && !LOCAL ? '<div class="acts"><button class="' + (n < 2 ? 'main' : 'card') + '" data-a="invite">초대 링크 보내기</button>' + poke + '</div>' : poke && '<div class="acts">' + poke + '</div>';
  if (W && n > 1) return paint($('status'), show ? '' : (left.length ? '' : '<p class="do say">모두 장전 완료!</p><p class="note">' + (D.side === 'vote' ? '오른쪽에서 갈 곳을 골라 주세요.' : R.me.host ? '추천 보기를 누르면 갈 만한 곳을 골라 줘요.' : R.pick ? '추천 보기에서 투표해 주세요. 방장이 확정해요.' : '방장이 추천을 받으면 세 곳이 나와요.') + '</p>') + invite);
  paint($('status'), show ? '' : `<p class="do say">${n < 2 ? '친구를 불러 앉혀 주세요' : left.length ? n + '명 중 ' + (n - left.length) + '명 장전' : '모두 장전 완료!'}</p><p class="note">${n < 2 ? '링크를 받은 사람이 들어오면 접시가 놓여요.' : left.length ? '아직 체크 중: ' + esc(nameList(left)) : R.me.host ? (R.pick ? '정하기에서 표를 보고 확정하세요.' : '정하기에서 추천을 받아 보세요.') : R.pick ? '정하기에서 투표해 주세요. 방장이 확정해요.' : '방장이 추천을 받으면 세 곳이 나와요.'}</p><div class="acts">${n > 1 && !left.length && tab !== 'vote' ? '<button class="main" data-v="vote">정하러 가기</button>' : ''}${poke}</div>`);
}
const dayOk = () => dateDone(R.me.d, R.month, today), restBtn = () => { const v = Object.values(R.me.d); return v.includes('no') && !dayOk() ? '<button class="main wide mt" data-a="rest" data-k="rest">나머지 날은 다 돼요</button>' : ''; };   // 안 되는 날만 찍은 사람이 한 번에 끝낼 수 있게
const mk = v => v ? '✓' : '–';
function drawRoom() {
  const w = wide(); for (const i of ['wHead', 'wBar', 'wL', 'wR', 'wFoot']) $(i).hidden = !w; $('steps').hidden = w; if (!w) { $('map').hidden = true; $('stage').classList.remove('mapon'); }
  drawStage(); if (w) { paint($('tab'), ''); if ($('dlg').open) drawMenu(); return drawDesk(); } paint($('wL'), ''); paint($('wR'), ''); const has = [dayOk(), R.me.done.food, R.me.done.loc, R.plan, R.final];
  document.querySelectorAll('nav button').forEach((b, i) => { b.dataset.v === tab ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.classList.toggle('done', !!has[i]); });
  if ($('dlg').open) drawMenu(); paint($('tab'), { date: tDate, food: tFood, loc: tLoc, vote: tVote, eat: tEat }[tab]()); if (tab === 'loc') drawFind();
}
function drawMenu() {
  paint($('dlgIn'), `<div class="top"><h2>방 관리</h2><button data-a="close" style="background:var(--tint)">닫기</button></div><p>방 코드 <b class="do" style="font-size:24px;letter-spacing:2px" id="rCode">${R.code}</b><br><small>${moText(R.month)} · ${REGION[R.region]}</small></p>
<ul class="who" aria-label="체크한 사람">${R.members.map(m => '<li><span><b>' + esc(m.n) + '</b>' + (m.host ? ' (방장)' : '') + '<br><small>날짜 ' + mk(m.date) + ' 음식 ' + mk(m.food) + ' 역 ' + mk(m.loc) + '</small></span>' + (R.me.host && m.id !== R.me.id ? '<span class="hb">' + (m.bot ? '' : '<button data-a="give" data-id="' + m.id + '" data-n="' + esc(m.n) + '">방장 넘기기</button>') + '<button data-a="kick" data-id="' + m.id + '" data-n="' + esc(m.n) + '">내보내기</button></span>' : '') + '</li>').join('')}</ul>
<div class="row"><button data-a="sound" aria-pressed="${L.snd}">식탁 소리 ${L.snd ? '끄기' : '켜기'}</button><button data-a="resume">이어하기 링크 복사</button></div><p class="note">이어하기 링크는 다른 기기에서 내 자리로 들어올 때 써요. 나만 써야 해요.</p>
${R.me.host && !R.plan ? '<p class="lab">약속 달 바꾸기</p><p class="note">모두의 날짜 체크가 지워져요.</p><div class="row"><button data-a="month" data-n="-1" ' + (moIdx(R.month) <= moIdx(nowMo) ? 'disabled' : '') + '>' + addMo(R.month, -1)[1] + '월로</button><button data-a="month" data-n="1">' + addMo(R.month, 1)[1] + '월로</button></div>' : ''}<button class="link err" data-a="leave">방 나가기</button>`);
}
const next = (v, t) => '<button class="main wide mt" data-v="' + v + '">' + t + '</button>';
function calBox() {      // 달력. 휴대폰과 컴퓨터 화면이 같이 쓴다
  const d = R.me.d, mo = R.month; let h = [...W].map((x, i) => '<button class="wd" data-a="col" data-w="' + i + '" data-k="w' + i + '" aria-label="' + x + '요일 모두 바꾸기">' + x + '</button>').join('') + '<span></span>'.repeat(dow(mo, 1));
  for (let n = 1; n <= daysIn(mo); n++) { const s = d[n] || ''; h += '<button data-a="day" data-d="' + n + '" data-k="d' + n + '" class="day ' + s + '" ' + (ymd(mo, n) < today ? 'disabled' : '') + ' aria-label="' + n + '일 ' + (s === 'ok' ? '되는 날' : s === 'no' ? '안 되는 날' : '비어 있음, 안 되는 날로 봐요') + '">' + n + (s ? '<small>' + (s === 'ok' ? '○' : '✕') + '</small>' : '') + '</button>'; }
  const ok = freeDays().filter(n => d[n] === 'ok').length, seg = (k, t) => '<button class="' + (k === 'ok' ? 'o' : 'x') + '" data-a="dmode" data-m="' + k + '" data-k="dm' + k + '" aria-pressed="' + (D.dmode === k) + '">' + t + '</button>';
  return { ok, h: `<div class="seg" role="group" aria-label="체크할 종류">${seg('ok', ic('o') + '되는 날')}${seg('no', ic('x') + '안 되는 날')}</div><div class="cal">${h}</div>` };
}
function tDate() {
  const d = R.me.d, mo = R.month, { ok, h } = calBox();
  return `<h2>되는 날을 골라요</h2>${R.plan ? '<p class="note">날짜는 이미 ' + dayText(mo, R.plan.day) + '로 정해졌어요. 사정이 바뀌면 여기서 고쳐 주세요.</p>' : '<p class="note">모두가 고른 되는 날 중에서 가장 괜찮은 날을 뽑아요. <b>비워 둔 날은 안 되는 날로 봐요.</b></p>'}${h}
<p class="note">${ok ? '되는 날 ' + ok + '일을 골랐어요. ' : ''}다시 누르면 지워지고, 요일을 누르면 한 줄이 바뀌어요.</p>${ok ? (R.me.done.food && R.me.done.loc && !R.plan ? next('vote', '날짜 체크 끝') : next('food', '다음: 음식')) : restBtn() || (dayOk() ? next('food', '다음: 음식') : '<button class="main wide mt" disabled>되는 날을 하나 이상 골라 주세요</button>')}${Object.keys(d).length ? '<button class="link" data-a="dclear" data-k="dclear">날짜 체크 모두 지우기</button>' : ''}`;
}
function foodMore() {
  const m = R.me, more = m.f.filter(x => !EASY.includes(x)).length + (m.etc ? 1 : 0), rest = l => l.filter(x => !EASY.includes(x));
  return `<details class="more" id="fMore"><summary>알레르기 더 보기, 직접 적기${more ? ' (' + more + '개 골랐어요)' : ''}</summary><h3 class="mt">알레르기</h3><div class="chips">${chips('f', rest(ALG), m.f)}</div><h3 style="margin-top:24px">그 밖에 못 먹는 것</h3><div class="chips">${chips('f', rest(DIS), m.f)}</div><label for="etc" style="margin-top:24px">목록에 없는 것</label><input id="etc" maxlength="40" placeholder="예: 키위, 가지" autocomplete="off" value="${esc(m.etc)}"><p class="note">여기 적은 것은 메뉴 계산에서 자동으로 빠지지 않아요. ${R.mode === 'live' ? 'AI가 식당을 찾을 때 참고하고, ' : ''}모두에게 “확인할 것”으로 보여요.</p></details>`;
}
function tFood() {
  const m = R.me; return `<h2>못 먹는 게 있어요?</h2><p class="note">누가 골랐는지는 보여 주지 않아요. 인원이 적으면 짐작할 수는 있어요.</p><div class="chips">${chips('f', EASY, m.f)}</div>
${foodMore()}
<h3 style="margin-top:28px">오늘 당기는 건? <small>(안 골라도 돼요)</small></h3><div class="chips like">${chips('l', LIKE, m.l)}</div>${m.done.loc && dayOk() && !R.plan ? next('vote', m.f.length || m.etc ? '음식 체크 끝' : '다 잘 먹어요') : next('loc', m.f.length || m.etc ? '다음: 출발역' : '다 잘 먹어요')}`;
}
const lb = (l, big) => '<span class="lb' + (l.short.length > 1 ? ' w' : '') + '" style="--c:' + l.color + ';--t:' + l.text + '">' + l.short + (big ? '' : '<span class="sr">' + (l.short.length > 1 ? '' : '호선') + '</span>') + '</span>';
function tLoc() {
  const m = R.me; return `<h2>어디서 출발해요?</h2>${m.loc ? '<div class="mine-st"><span><small>내 출발역</small><b class="do">' + esc(stName(m.loc)) + '</b></span><span class="lbs">' + linesAt(R.region, m.loc).map(l => lb(l)).join('') + '</span></div>' + next('vote', '다음: 정하기') + '<p class="note" style="margin:22px 0 0">다른 역으로 바꾸려면</p>' : ''}<button class="wide geo" data-a="geo" data-k="geo" ${D.geo ? 'disabled' : ''}>${ic('pin')}${D.geo ? '위치 확인하는 중…' : '내 위치로 자동 선택'}</button><input id="q" style="margin-top:12px" placeholder="역 이름 찾기 (예: 한성대입구)" aria-label="역 이름 찾기" autocomplete="off" value="${esc(D.q)}"><div id="found"></div>${m.loc ? '' : '<button class="link" data-a="noloc">출발역 없이 넘어가기</button>'}`;
}
function drawFind() {
  const e = $('found'); if (!e) return; const r = R.region, q = D.q.trim().replace(/역$/, ''), all = lines(r), one = (n, l) => { const o = linesAt(r, n), x = l || o[0]; return '<button data-a="chip" data-g="loc" data-c="' + esc(n) + '" data-k="loc' + esc(n) + '" aria-pressed="' + (R.me.loc === n) + '" style="--c:' + x.color + ';--t:' + x.text + '">' + (l ? '' : '<span class="lbs">' + o.map(y => lb(y)).join('') + '</span>') + esc(n) + (l && o.length > 1 ? '<span class="dots" aria-hidden="true">' + o.filter(y => y !== l).map(y => '<i style="background:' + y.color + '"></i>').join('') + '</span>' : '') + '</button>'; };
  if (q) { const l = stations(r).filter(n => n.includes(q)).sort((a, b) => b.startsWith(q) - a.startsWith(q) || a.length - b.length).slice(0, 12); return paint(e, l.length ? '<div class="sts">' + l.map(n => one(n)).join('') + '</div>' : '<p class="note">찾는 역이 없어요. 가까운 다른 역 이름을 적어 보세요.</p>'); }
  const cur = all.find(l => l.label === D.line) || (R.me.loc ? linesAt(r, R.me.loc)[0] : null);
  paint(e, '<div class="lines" role="group" aria-label="호선 고르기">' + [all.filter(l => l.short.length < 2), all.filter(l => l.short.length > 1)].map((g, i) => g.length ? '<div class="' + (i ? 'ws' : 'ns') + '">' + g.map(l => '<button data-a="line" data-l="' + l.label + '" data-k="ln' + l.label + '" aria-label="' + l.label + '" aria-pressed="' + (l === cur) + '">' + lb(l, true) + '</button>').join('') + '</div>' : '').join('') + '</div>' + (cur ? '<h3 class="mt">' + cur.label + '</h3>' + cur.parts.map((p, i) => (i ? '<p class="note" style="margin:14px 0 0">' + esc(p[0]) + (p.length > 1 ? ' ~ ' + esc(p.at(-1)) : '') + '</p>' : '') + '<div class="sts">' + p.map(n => one(n, cur)).join('') + '</div>').join('') : '<p class="note">호선을 누르면 역이 순서대로 나와요.</p>'));
}
for (const e of ['keydown', 'pointerdown']) addEventListener(e, x => { if (e === 'pointerdown' || x.key === 'Tab') document.documentElement.classList.toggle('kb', e === 'keydown'); }, true);
const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && !/KAKAOTALK|Instagram|NAVER/i.test(navigator.userAgent);   // 앱 안의 브라우저는 파일을 못 받는다
// ---- 컴퓨터 화면
let mapDraw;
function drawDesk() {
  const n = R.members.length, m = R.me, ready = R.members.filter(x => x.date && x.food && x.loc).length, side = R.plan ? 'eat' : D.side || 'sum', map = D.view === 'map', sec = (id, t, body) => '<section id="w_' + id + '"><h2>' + t + '</h2>' + body + '</section>', nm = x => x.n.replace('(가상)', '');
  paint($('wHead'), '<h1><button data-a="home">약속 메뉴 합의기</button></h1><span>방 코드</span><b>' + R.code + '</b><button data-a="code">복사</button><button data-a="menu">방 관리</button>');
  const tb = (k, t) => '<button data-a="view" data-m="' + k + '" data-k="vw' + k + '" aria-pressed="' + ((D.view || 'table') === k) + '">' + t + '</button>';
  paint($('wBar'), '<p><b>' + esc(R.title || moText(R.month) + ' 약속') + '</b>' + (R.title ? ', ' + moText(R.month) : '') + ', ' + n + '명 중 ' + ready + '명 체크 완료</p><span id="wSave" role="status"></span><div role="group" aria-label="가운데 화면">' + tb('table', '식탁') + tb('map', '지도') + '</div>'); saving(D.saved || '', $('save').className);
  // 왼쪽: 입력 칸을 한 번에
  const c = calBox(), done = dayOk() && m.done.food && m.done.loc, ln = m.loc ? linesAt(R.region, m.loc) : [];
  paint($('wL'), sec('date', '되는 날', c.h + '<p class="note">비워 둔 날은 안 되는 날로 봐요.</p>' + restBtn()) + sec('food', '못 먹는 음식', '<div class="chips">' + chips('f', EASY, m.f) + '</div>' + foodMore()) + sec('like', '당기는 것', '<div class="chips like">' + chips('l', LIKE, m.l) + '</div>')
    + sec('loc', '가까운 역', '<details class="locbox" id="wLocBox"><summary><span>' + (m.loc ? esc(stName(m.loc)) : m.done.loc ? '출발역 없이 할게요' : '역을 골라 주세요') + '</span><span class="lbs">' + ln.map(l => lb(l)).join('') + '</span></summary><button class="wide geo" data-a="geo" data-k="geo" ' + (D.geo ? 'disabled' : '') + '>' + ic('pin') + (D.geo ? '위치 확인하는 중…' : '내 위치로 자동 선택') + '</button><input id="q" placeholder="역 이름 찾기" aria-label="역 이름 찾기" autocomplete="off" value="' + esc(D.q) + '"><div id="found"></div>' + (m.loc ? '' : '<button class="link" data-a="noloc">출발역 없이 할래요</button>') + '</details>')
    + '<button class="wide" id="wDone" data-a="alldone" data-k="alldone" ' + (done ? 'disabled' : '') + '>' + (done ? ic('check') + '체크 다 했어요' : '체크 다 했어요') + '</button>'); drawFind();
  // 오른쪽: 지금 1등 약속, 모인 사람, 만날 곳 후보. 추천 보기를 누르면 같은 자리에 추천이 나온다
  if (side === 'eat') paint($('wR'), tEat()); else if (side === 'vote') paint($('wR'), '<button class="back" data-a="side" data-m="sum" data-k="back">' + ic('prev') + '돌아가기</button>' + tVote());
  else { const T = topPicks(), d = R.days.find(x => String(x.d) === T.date), sp = D.focus && R.places.some(p => p.n === D.focus) ? D.focus : R.places[0]?.n;
    paint($('wR'), doneCard() + '<div class="best"><small>지금 1등 약속</small><p>' + (d ? dayText(R.month, d.d) : '<i>날짜 모으는 중</i>') + '<br>' + (T.place ? esc(stName(T.place)) + ' 근처' : '<i>출발역 모으는 중</i>') + '<br>' + (!R.plan && !R.members.some(x => x.food) ? '<i>메뉴 모으는 중</i>' : T.menu ? esc(T.menu) : '<i>같이 먹을 메뉴 없음</i>') + '</p><span class="pg"><i style="width:' + (d ? d.ok / n * 100 : 0) + '%"></i></span><small>' + (d ? n + '명 중 ' + d.ok + '명 가능' : '되는 날을 고르면 바로 계산해요') + '</small></div>'
      + '<section><h2>모인 사람</h2><ul class="ppl">' + R.members.map((x, i) => '<li><svg viewBox="-17 -17 34 34" aria-hidden="true">' + face(i, x.date && x.food && x.loc, 2) + '</svg><span>' + (x.id === m.id ? '나' : esc(nm(x))) + '</span><span class="sr">' + (x.date && x.food && x.loc ? '체크 완료' : '체크 중') + '</span></li>').join('') + '</ul></section>'
      + '<section><h2>만날 곳 후보</h2>' + (R.places.length ? '<ol class="spots">' + R.places.map((p, i) => '<li><button data-a="spot" data-n="' + esc(p.n) + '" data-k="sp' + esc(p.n) + '" aria-pressed="' + (map && p.n === sp) + '"><i>' + (i + 1) + '</i><b>' + esc(stName(p.n)) + '</b><small>가장 먼 사람 약 ' + p.max + '분</small></button></li>').join('') + '</ol>' : '<p class="note">두 명 이상이 출발역을 고르면 나와요. 지금은 ' + R.located + '명이 골랐어요.</p>') + '</section>'
      + '<button class="main wide" data-a="side" data-m="vote" data-k="gosee">추천 보기</button>'); }
  paint($('wFoot'), '<p>' + (R.bad.length || R.etc.length ? '제외한 재료: ' + esc([...R.bad, ...R.etc].join(', ')) + '. ' : '') + '누가 체크했는지는 나오지 않아요.</p><p>AI 도움으로 제작 · 개강함 · <a href="about.html">만든 방법과 한계</a></p>');
  $('stage').classList.toggle('mapon', map); $('map').hidden = !map;
  if (map) (mapDraw ||= makeMap($('map')))({ region: R.region, me: m.loc, seat: Math.max(0, R.members.findIndex(x => x.id === m.id)), focus: R.plan ? R.plan.place : D.focus, places: R.plan ? [{ n: R.plan.place }] : R.places, msg: R.plan || R.places.length ? '' : '두 명 이상이 출발역을 고르면 만날 곳이 지도에 나와요.', pick: x => { D.focus = x; draw(); } });
}
const press = (kind, id, on) => 'data-a="vote" data-g="' + kind + '" data-id="' + esc(id) + '" data-k="v' + kind + esc(id) + '" aria-pressed="' + R.mine[kind].includes(String(id)) + '" ' + (on ? '' : 'disabled');
const vt = (k, id) => { const v = R.votes[k][id] || 0; return '<span class="vt">' + (v ? '<span class="tk">' + '<i></i>'.repeat(v) + '</span>' : '') + v + '표</span>'; };
const topPicks = () => { const t = (k, ids) => R.plan ? '' : leaders(ids, R.votes[k])[0] || ids[0] || '', d = R.days.map(d => String(d.d)), p = R.places.map(p => p.n), m = R.menus.map(m => m.n), P = R.plan; return P ? { date: String(P.day), place: P.place, menu: P.menus[0] } : { date: t('date', d), place: t('place', p), menu: t('menu', m) }; };
const meDone = () => !!(dayOk() && R.me.done.food && R.me.done.loc), fin = () => { D.fin = Date.now(); toast('내 체크 끝! 저장했어요.'); draw(); if (!wide()) scrollTo(0, 0); };
function doneCard() {      // 내 할 일이 끝났다는 것과 누구를 기다리는지
  if (R.plan || !meDone()) return ''; const l = R.members.filter(m => !(m.date && m.food && m.loc)).map(m => m.n), n = R.members.length, k = n - l.length, host = R.me.host;
  const wait = R.pick ? '이제 추천받은 곳 중에 마음에 드는 곳을 골라 주세요.' : n < 2 ? '친구를 초대해 주세요.' : l.length ? '아직 체크 중: ' + esc(nameList(l)) : host ? '모두 끝났어요. 이제 추천을 받아 보세요.' : '모두 끝났어요. 방장이 추천을 받으면 여기에 나와요.';
  return '<div class="fin' + (Date.now() - (D.fin || 0) < 2000 ? ' pop' : '') + '" role="status"><i>' + ic('check') + '</i><div><b>내 체크 끝!</b><p>' + wait + '</p>' + (R.pick || n < 2 ? '' : '<span class="finb">' + R.members.map(m => '<u class="' + (m.date && m.food && m.loc ? 'y' : '') + '"></u>').join('') + '<small>' + n + '명 중 ' + k + '명 끝</small></span>') + (host || R.pick ? '' : '<p class="sm">창을 닫아도 저장돼 있어요. 바꿀 게 있으면 언제든 고치면 돼요.</p>') + '</div></div>';
}
function tVote() {
  const n = R.members.length, open = !R.plan, left = f => R.members.filter(m => !m[f]).map(m => m.n), wait = (f, t) => { const l = left(f); return l.length ? '<p class="note">' + t + ' 아직: ' + esc(nameList(l)) + '</p>' : ''; };
  const days = R.days.map(d => `<button class="opt" ${press('date', d.d, open)}><span class="tok"></span><b>${dayText(R.month, d.d)}</b>${vt('date', d.d)}<span class="sub"><span class="av">${'<i class="y"></i>'.repeat(d.ok) + '<i></i>'.repeat(d.none) + '<i class="n"></i>'.repeat(d.no)}</span>${d.all ? '모두 되는 날이에요' : d.ok + '명 가능' + (d.no ? ', ' + d.no + '명 안 됨' : '') + (d.none ? ', ' + d.none + '명 아직 모름' : '')}</span></button>`).join('');
  const far = Math.max(1, ...R.places.map(p => p.max)), pl = R.places.map(p => { const t = p.per.map(x => x.min), lo = Math.min(...t); return `<button class="opt" ${press('place', p.n, open)}><span class="tok"></span><b>${esc(stName(p.n))}</b>${vt('place', p.n)}<span class="sub">${p.tag.map(t => '<span class="tag">' + t + '</span>').join('')}<span class="ax" aria-hidden="true"><u style="left:${lo / far * 100}%;width:${(p.max - lo) / far * 100}%"></u>${p.per.map(x => '<i class="' + (x.n === R.me.n ? 'me' : '') + '" style="left:' + x.min / far * 100 + '%"></i>').join('')}</span>${p.per.map(x => esc(x.n.replace('(가상)', '')) + ' ' + (x.min ? x.min + '분' : '바로 그 역')).join(' · ')}<br><small>가장 먼 사람 약 ${p.max}분, 평균 약 ${p.avg}분, 환승 모두 ${p.tr}번</small></span></button>`; }).join('');
  const me = R.menus.map(m => `<button class="tile" ${press('menu', m.n, open)}><span class="hd"><span class="tok"></span>${vt('menu', m.n)}</span><span><b>${esc(m.n)}</b><br><small>${m.like ? m.like + '명이 당기는 종류' : '모두 먹을 수 있어요'}</small></span></button>`).join('');
  const T = topPicks(), box = (k, name, val, sub, body) => `<details class="pickbox" id="b_${k}"><summary><small>${name}</small><b class="do">${val}</b>${sub ? '<span class="note">' + sub + '</span>' : ''}</summary>${body}</details>`, votes = (k, id) => (R.votes[k][id] ? ' · ' + R.votes[k][id] + '표' : '');
  const D1 = R.days.find(d => String(d.d) === T.date), P1 = R.places.find(p => p.n === T.place), M1 = R.menus.find(m => m.n === T.menu), all = Object.entries(T).filter(x => x[1]), done = all.length && all.every(([k, id]) => R.mine[k].includes(id));
  return `${doneCard()}<h2>${!open ? '확정된 약속이에요' : R.pick ? (R.foods.filter(f => f.pick).length > 2 ? '세 곳 중에 골라요' : '추천받은 곳이에요') : '갈 곳을 추천받아요'}</h2>${open ? aiPick() + '<details class="more fold" id="byHand"><summary>직접 고르기</summary>' : ''}
${D1 ? box('date', '날짜', dayText(R.month, D1.d), (D1.all ? '모두 되는 날' : D1.ok + '명 가능' + (D1.no ? ', ' + D1.no + '명 안 됨' : '')) + votes('date', T.date), (n > 1 && !R.days.some(d => d.all) ? '<p class="note">모두 되는 날은 아직 없어요. 안 되는 사람이 적은 날부터 보여 줄게요.</p>' : '<p class="note">' + (R.days.some(d => d.all) ? '모두가 되는 날만 모았어요. 그중 금요일과 주말을 먼저 보여 줘요.' : '사정이 같으면 금요일과 주말을 먼저 보여 줘요.') + '</p>') + days) : '<p>아직 되는 날이 없어요.</p><button class="wide" data-v="date">날짜 체크하러 가기</button>'}
${P1 ? box('place', '만날 곳', esc(stName(P1.n)), '가장 먼 사람 약 ' + P1.max + '분' + votes('place', T.place), '<p class="note">점 하나가 한 사람이에요. 점이 모여 있을수록 공평하고, 빨간 점이 나예요. 급행, 막차, 걷는 시간은 뺀 예상 시간이에요.</p>' + pl) : '<p class="note">두 명 이상이 출발역을 고르면 만날 곳이 나와요. 지금은 ' + R.located + '명이 골랐어요.</p>'}
${M1 ? box('menu', '메뉴', esc(M1.n), (M1.like ? M1.like + '명이 당기는 종류' : '모두 먹을 수 있어요') + votes('menu', T.menu), '<div class="tiles">' + me + '</div>' + (open && R.me.host && R.menuCount > 4 ? '<button class="link" data-a="reroll" data-k="reroll" ' + (D.busy ? 'disabled' : '') + '>다른 메뉴 뽑기</button>' : '')) : '<p>모두가 먹을 수 있는 메뉴가 없어요. 각자 고르는 푸드코트는 어때요?</p>'}
${open && all.length ? '<button class="' + (done ? '' : 'main ') + 'wide mt" data-a="yes" data-k="yes" ' + (done ? 'disabled' : '') + '>' + (done ? ic('check') + '좋다고 했어요' : '다 좋아요') + '</button><p class="note">다른 게 좋으면 칸을 눌러서 고르세요.</p>' : ''}${R.bad.length || R.etc.length ? '<p class="note">' + (R.bad.length ? '메뉴에서 뺀 것: ' + esc(R.bad.join(', ')) + '. ' : '') + (R.etc.length ? '따로 확인할 것: ' + esc(R.etc.join(', ')) + '. ' : '') + '가게마다 재료가 달라서 알레르기는 식당에 꼭 물어보세요.</p>' : ''}` + (open ? hostPanel() + '</details>' : '');
}
const SHOP = i => '<g transform="translate(' + (6 + i * 26) + ' 16)"><g class="rf" style="animation-delay:' + (i * .9).toFixed(1) + 's"><path d="M0 0h18v6h-18z"/></g><path class="sh" d="M0 0h18v2h-18zM0 0h2v20h-2zM16 0h2v20h-2zM0 18h18v2h-18zM0 6h18v1h-18z' + ['M4 10h4v8h-4z', 'M10 10h4v8h-4z', 'M4 10h10v4h-10z', 'M7 10h4v8h-4z', 'M4 10h3v3h-3zM10 10h4v8h-4z'][i] + '"/></g>';
const SEEK = '<div class="aibox seek" role="status"><svg class="hunt" viewBox="0 0 134 46" aria-hidden="true">' + [0, 1, 2, 3, 4].map(SHOP).join('') + '<path class="sh" d="M0 36h134v1h-134z"/><g class="lens"><path class="gl" d="M4 2h8v2h2v8h-2v2h-8v-2h-2v-8h2z"/><path class="sh" d="M4 0h8v2h-8zM2 2h2v2h-2zM12 2h2v2h-2zM0 4h2v8h-2zM14 4h2v8h-2zM2 12h2v2h-2zM12 12h2v2h-2zM4 14h8v2h-8zM14 14h3v3h-3zM17 17h3v3h-3zM20 20h3v3h-3z"/></g></svg><b>AI가 식당을 찾아보고 있어요</b><p class="seekw" aria-hidden="true"><span>가격</span><span>영업시간</span><span>자리</span></p><p class="note">보통 40초쯤 걸려요. 다른 탭에 가거나 나갔다 와도 돼요.</p></div>';
// AI가 확인한 근거: 조건마다 맞는지, 어디서 봤는지
const proof = f => '<ul class="proof">' + (f.checks || []).map(c => '<li class="' + (c.r === 'ok' ? 'y' : c.r === 'no' ? 'n' : 'q') + '"><b>' + esc(c.what) + '</b><span>' + esc(c.found) + (c.what === '가격' && f.price ? ' (' + esc(f.price) + (f.over ? ', 많이 시키면 예산을 넘어요' : '') + ')' : '') + (c.url ? ' <a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">근거 보기</a>' : '') + '</span></li>').join('') + '</ul>' + (f.address ? '<p class="note">' + esc(f.address) + '</p>' : '');
// AI가 고른 만날 곳과 식당. 방장이 눌러야 확정된다
function aiPick() {
  const a = R.ai, k = R.pick, host = R.me.host, busy = D.busy ? 'disabled' : '', live = R.mode === 'live' && !D.noai, run = ['queued', 'running'].includes(a.status);
  if (run) return SEEK;
  const old = R.pickOld?.length ? '<p class="fixed" role="status"><b>추천받은 뒤에 체크가 바뀌었어요.</b> ' + esc(R.pickOld.join('. ')) + '.' + (host ? ' 필요하면 ' + (k ? '아래에서 ' : '') + '다시 추천받아 주세요.' : '') + '</p>' : '';
  const msg = !live || k ? '' : a.status === 'error' ? a.msg : a.status === 'empty' ? 'AI가 조건에 맞는 곳을 찾지 못했어요. ' + a.note : '';
  if (!k) {
    if (!R.days.length || !R.places.length || !R.menus.length) return '<p>' + (!R.days.length ? '되는 날이 아직 없어요.' : !R.places.length ? '두 명 이상이 출발역을 고르면 추천할 수 있어요. 지금은 ' + R.located + '명이 골랐어요.' : '모두가 먹을 수 있는 메뉴가 없어요. 각자 고르는 푸드코트는 어때요?') + '</p>';
    if (!host) return old + '<p>방장이 추천을 받으면 여기에 갈 만한 곳 3개가 나와요.</p>';
    const h = hostNow(); return `${old}${msg ? '<p role="alert">' + esc(msg) + '</p>' : ''}<div class="aibox"><label for="h_day" style="margin-top:0">날짜</label><select id="h_day">${R.days.map(d => opt(d.d, dayText(R.month, d.d) + ' (' + d.ok + '명 가능)', h.day)).join('')}</select><div class="two"><div><label for="h_time">시간</label>${h.timeSel}</div><div><label for="h_bud">1인당 예산</label>${h.budSel}</div></div><span class="lab">어느 역 근처에서 찾을까요? <small>(3곳까지)</small></span><div class="chips spotp">${R.places.map(p => '<button data-a="chip" data-g="spots" data-c="' + esc(p.n) + '" data-k="spots' + esc(p.n) + '" aria-pressed="' + spotSel().includes(p.n) + '">' + esc(stName(p.n)) + '<small>가장 먼 사람 약 ' + p.max + '분</small></button>').join('')}</div>
<button class="main wide mt" style="min-height:60px;font-size:19px" data-a="${live && a.left ? 'aigo' : 'three'}" data-k="go3" ${busy}>${D.busy === '/three' ? '찾는 중…' : live && a.left ? 'AI에게 3곳 추천받기' : '3곳 추천받기'}</button>${live && a.left ? (msg ? '<button class="link" data-a="three">AI 없이 3곳 추천받기</button>' : '<p class="note">이름과 출발역은 AI에게 보내지 않아요.</p>') : ''}</div>`;
  }
  const L = R.foods.filter(f => f.pick), top = leaders(L.map(f => f.id), R.votes.food), dot = f => (f.checks || []).map(c => '<span class="' + (c.r === 'ok' ? 'y' : 'q') + '">' + esc(c.what) + (c.r === 'ok' ? ic('check') : ' ?') + '</span>').join('') || (f.tags || []).map(t => '<span>' + esc(t) + '</span>').join('');
  return `${old}${live && ['error', 'empty'].includes(a.status) && k.by === 'ai' ? '<p role="alert"><b>새로운 곳을 찾지 못해서 지난 추천을 그대로 보여 줘요.</b></p>' : ''}${k.why?.length ? '<p class="fixed">말한 대로 바꿨어요: ' + k.why.map(w => ({ price: '1인 ' + k.cap.toLocaleString() + '원 이하', far: '더 가까운 역', menu: '새 메뉴' })[w]).join(', ') + '</p>' : ''}<p class="note">${dayText(R.month, k.day)}${R.set.time ? ' ' + R.set.time : ''} · ${k.by === 'ai' ? 'AI가 웹에서 조사했어요' : '정부 자료에서 골랐어요. 지도에서 한번 확인해 주세요'}</p>${L.map(f => { const v = R.votes.food[f.id] || 0, my = R.mine.food.includes(f.id); return `<article class="three"><div class="hd"><h3>${esc(f.name)}</h3>${vt('food', f.id)}</div><p>${esc(stName(f.place))} · ${esc(f.kind)}${f.price && f.src === 'ai' ? ' · ' + esc(f.price) : ''}</p>${f.src === 'ai' && f.tags?.length ? '<p class="certs">' + f.tags.map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</p>' : ''}${f.src === 'gov' && k.by === 'ai' ? '<p class="note">정부 자료에서 채운 곳이에요. AI가 아직 확인하지 않았어요.</p>' : ''}${dot(f) ? '<p class="dotr">' + dot(f) + '</p>' : ''}<div class="row"><button class="grow vb" ${press('food', f.id, true)}><span class="tok"></span>${my ? '골랐어요' : '여기 좋아요'}</button>${host && v && top.includes(f.id) ? '<button class="main" data-a="final" data-id="' + f.id + '" data-n="' + esc(f.name) + '" ' + busy + '>확정</button>' : ''}</div>
<details class="more" id="m_${f.id}"><summary>자세히</summary>${f.reason ? '<p>' + esc(f.reason) + '</p>' : ''}${f.src === 'ai' ? proof(f) + (f.unsure ? '<p class="note">확인할 점: ' + esc(f.unsure) + '</p>' : '') : '<p class="note">' + esc([f.address, f.price && f.price + ' (2026년 9월 정부 자료)', stName(f.place) + '에서 걸어서 ' + Math.max(1, Math.round(f.m * 1.3 / 67)) + '분쯤', f.unsure].filter(Boolean).join('. ')) + '</p>'}</details>${maps(mapq(f), false, f.src === 'naver')}</article>`; }).join('')}${host ? `<details class="more" id="again"><summary>마음에 드는 곳이 없어요</summary><p class="note">왜 별로인지 고르면 그걸 반영해서 다시 찾아요. 안 골라도 돼요.</p><div class="chips">${chips('why', Object.keys(WHY), D.why || [], x => WHY[x])}</div>${live && a.left && !R.set.time ? '<label for="h_time">시간</label>' + hostNow().timeSel : ''}<button class="main wide mt" data-a="${live && a.left ? 'aigo' : 'three'}" data-k="go3" ${busy}>${D.busy === '/three' ? '찾는 중…' : live && a.left ? 'AI로 다시 찾기 (' + a.left + '번 남음)' : '다른 3곳 찾기'}</button></details>` : '<p class="note">표를 보고 방장이 확정해요.</p>'}`;
}
// 방장이 고른 날짜, 시간, 예산. 화면에 칸이 하나만 있도록 추천 칸과 직접 고르기가 같이 쓴다
function hostNow() {
  const h = D.host || {}, T = []; for (let t = 11; t <= 21; t += .5) T.push(String(Math.floor(t)).padStart(2, '0') + ':' + (t % 1 ? '30' : '00'));
  return { day: R.days.some(d => String(d.d) === h.day) ? h.day : topPicks().date, timeSel: `<select id="h_time">${opt('', '아직 안 정함', h.time ?? R.set.time)}${T.map(t => opt(t, t, h.time ?? R.set.time)).join('')}</select>`, budSel: `<select id="h_bud">${BUDGET.map(b => opt(b, b ? b.toLocaleString() + '원 이하' : '상관없음', h.bud ?? R.set.budget)).join('')}</select>` };
}
function hostPanel() {
  if (!R.me.host) return '<p class="pad">투표가 모이면 방장이 발사해요. 그러면 모두의 화면에 결과가 나와요.</p>';
  if (!R.days.length || !R.menus.length) return '';
  const top = (k, ids) => leaders(ids.map(String), R.votes[k])[0] || ids[0], h = D.host || {}, day = R.days.some(d => String(d.d) === h.day) ? h.day : top('date', R.days.map(d => d.d)), names = R.places.map(p => p.n), place = h.place && (names.includes(h.place) || h.place === '*') ? h.place : top('place', names) || '*', ms = R.menus.map(m => m.n), m1 = ms.includes(h.m1) ? h.m1 : top('menu', ms), m2 = ms.includes(h.m2) && h.m2 !== m1 ? h.m2 : '';
  const tie = [['date', R.days.map(d => String(d.d)), '날짜'], ['place', names, '만날 곳'], ['menu', ms, '메뉴']].filter(([k, i]) => leaders(i, R.votes[k]).length > 1).map(x => x[2]);
  const H = hostNow(), dup = R.pick || !R.places.length;   // 추천 칸이 안 보일 때만 날짜, 시간, 예산을 여기에 둔다
  return `<div class="pad" id="hostPanel"><h3>직접 확정하기</h3><p class="note">${tie.length ? '<b>' + tie.join(', ') + ' 표가 같아요.</b> 앞에 있는 걸로 넣어 뒀어요.' : '1등을 그대로 넣어 뒀어요.'} 식당은 확정한 뒤에 골라요.</p>${dup ? `<label for="h_day">날짜</label><select id="h_day">${R.days.map(d => opt(d.d, dayText(R.month, d.d) + ' (' + d.ok + '명 가능)', day)).join('')}</select><label for="h_time">시간</label>${H.timeSel}<label for="h_bud">1인당 예산</label>${H.budSel}` : ''}
<details class="more" id="${names.length ? 'hMore' : 'hMore0" open data-x="'}"><summary>바꾸기 (장소, 메뉴, 조건)</summary><div class="two"><div><label for="h_place">만날 곳</label><select id="h_place">${names.map(x => opt(x, stName(x), place)).join('')}${opt('*', '다른 역 직접 적기', place)}</select><div id="h_ownBox" ${place === '*' ? '' : 'hidden'}><label for="h_own">역 이름</label><input id="h_own" list="stl" autocomplete="off" placeholder="예: 혜화" value="${esc(h.own || '')}"><datalist id="stl">${stations(R.region).map(s => '<option value="' + esc(s) + '">').join('')}</datalist></div></div>
<div><label for="h_m1">메뉴</label><select id="h_m1">${ms.map(x => opt(x, x, m1)).join('')}</select></div><div><label for="h_m2">같이 찾을 메뉴</label><select id="h_m2">${opt('', '없음', m2)}${ms.filter(x => x !== m1).map(x => opt(x, x, m2)).join('')}</select></div></div><span class="lab">필요한 조건</span><div class="chips like" style="margin-top:0">${chips('cond', COND, h.cond || R.set.cond)}</div></details>
<button class="wide mt" data-a="plan" ${D.busy ? 'disabled' : ''}>이대로 발사!</button></div>`;
}
// 네이버 결과는 이 화면에만 잠깐 둔다(저장하지 않음). 약속이 바뀌거나 1시간이 지나면 다시 받는다
let NV = {};
function nav() { const k = code + JSON.stringify(R.plan); if (NV.k !== k || Date.now() - NV.t > 36e5) { const o = NV = { k, t: Date.now() }; if (R.naver && !R.final) api('GET', '/' + code + '/naver').then(v => { o.lists = v.lists; }, x => { o.err = x.message; }).then(() => { if (NV === o && R && tab === 'eat') draw(); }); } return NV; }
function tEat() {
  if (!R.plan) { const n = R.members.length, k = R.members.filter(m => m.date && m.food && m.loc).length, me = [dayOk(), R.me.done.food, R.me.done.loc], at = ['date', 'food', 'loc'][me.findIndex(x => !x)], st = [[!at, '내 체크', me.filter(Boolean).length + '/3'], [n > 1 && k === n, '모두 체크', k + '/' + n + '명'], [!!R.pick, '세 곳 추천받기', ''], [false, '방장이 한 곳 확정', '']], now = st.findIndex(x => !x[0]);
    return `<h2>식당은 마지막에 정해져요</h2><ol class="todo">${st.map(([ok, t, x], i) => `<li class="${ok ? 'ok' : i === now ? 'now' : ''}"><i aria-hidden="true">${ok ? ic('check') : i + 1}</i><b>${t}${ok ? '<span class="sr"> 끝남</span>' : ''}</b><span>${x}</span></li>`).join('')}</ol>${at ? next(at, '내 체크 마저 하기') : next('vote', '정하기로 가기')}`; }
  const p = R.plan, a = R.ai, run = a.status === 'queued' || a.status === 'running', live = R.mode === 'live', s = R.set, ex = [s.budget ? s.budget.toLocaleString() + '원 이하' : '', ...s.cond].filter(Boolean), q = m => spot() + ' ' + m, top = leaders(R.foods.map(f => f.id), R.votes.food);
  const got = R.foods.filter(f => f.src === 'gov').length, found = R.found, busy = D.busy ? 'disabled' : '', kept = R.foods.filter(f => f.src === 'gov' && R.votes.food[f.id]).length;
  const find = R.final ? '' : `<div class="pad" style="margin-top:16px"><h3>${got ? '여기에 마음에 드는 곳이 없나요?' : '정부 자료에서 찾기'}</h3><p class="note">모범음식점, 백년가게, 착한가격업소처럼 정부와 시·구청이 고른 집을 먼저 보여 줘요. 후기 순서는 아니고, 지도에 안 뜨는 집도 있어요.</p>${R.me.host ? `<button class="${got || R.naver ? '' : 'main '}wide" data-a="find" data-k="find" ${busy || (kept >= 5 ? 'disabled' : '')}>${got ? '표 없는 곳만 바꾸기' : '정부 자료에서 5곳 찾기'}</button>` : got ? '' : '<p class="note">찾기는 방장이 눌러요.</p>'}${found && !found.n ? '<p role="alert"><b>' + (got ? '더 보여 줄 곳이 없어요.' : '걸어갈 거리에서 맞는 곳을 찾지 못했어요.') + '</b> 확정을 풀고 메뉴나 만날 곳을 바꾸거나, 아래에 직접 추가해 주세요.</p>' : ''}
${live ? (run ? SEEK : R.me.host ? '<button class="wide mt" data-a="ai" data-k="ai" ' + (busy || (a.left ? '' : 'disabled')) + '>AI에게 후기 비교 맡기기 (' + a.left + '번 남음)</button><p class="note">고른 조건과 못 먹는 음식만 AI에게 보내요. 이름과 출발역은 보내지 않아요.</p>' : '') + (a.status === 'error' ? '<p class="err" role="alert">' + esc(a.msg) + '</p>' : a.status === 'empty' ? '<p role="alert"><b>AI가 조건에 맞는 곳을 찾지 못했어요.</b> ' + esc(a.note) + '</p>' : a.note && !run ? '<p class="note">' + esc(a.note) + '</p>' : '') : ''}</div>`;
  const tags = f => (f.src === 'gov' ? [] : f.src === 'naver' ? [f.who + ' 추천', '네이버 검색'] : f.src === 'ai' ? ['AI 추천'] : [f.who + ' 추가']).concat(f.tags || []).map(t => '<span class="tag demo">' + esc(t) + '</span>').join('');
  const dl = l => '<dl>' + l.filter(x => x[1]).map(([t, x]) => '<dt>' + t + '</dt><dd>' + esc(x) + '</dd>').join('') + '</dl>', no = '확인하지 못했어요';
  const card = f => { const my = R.mine.food.includes(f.id), v = R.votes.food[f.id] || 0, won = R.final?.id === f.id; return `<article class="food ${won ? 'won' : ''}"><div class="hd"><div>${won ? '<span class="tag">확정</span>' : v && top.includes(f.id) ? '<span class="tag">' + (top.length > 1 ? '공동 1위' : '1위') + '</span>' : ''}${tags(f)}<h3>${esc(f.name)}</h3></div>${vt('food', f.id)}</div>
${f.src === 'ai' ? '<p>' + esc(f.reason) + '</p>' + proof(f) : f.src === 'naver' ? dl([['업종', f.cat], ['주소', f.address]]) + '<p class="note">네이버 검색에서 가져온 정보라 ' + ((d => (d.getMonth() + 1) + '월 ' + d.getDate() + '일')(new Date(f.at0 + 21 * 864e5))) + '에 지워져요.</p>' : f.src ? (f.reason ? '<p>' + esc(f.reason) + '</p>' : '') + dl([['메뉴', f.menu], ['업종', !f.menu && f.cat], ['가격', f.price && f.price + ' (2026년 9월 정부 자료)'], ['주소', f.address], ['거리', stName(p.place) + '에서 걸어서 ' + Math.max(1, Math.round(f.m * 1.3 / 67)) + '분쯤']]) : f.memo ? '<p>' + esc(f.memo) + '</p>' : ''}${f.unsure ? '<p class="note"><b>확인할 점:</b> ' + esc(f.unsure) + '</p>' : ''}${f.sources?.length ? '<p class="note" style="margin-bottom:0">참고한 글</p><ul class="src">' + f.sources.map(x => '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title) + '</a></li>').join('') + '</ul>' : ''}${f.url ? '<p class="note"><a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">추가한 사람이 올린 링크</a></p>' : ''}
${maps(mapq(f), false, true)}${R.final ? '' : `<div class="row"><button class="grow vb" ${press('food', f.id, true)}><span class="tok"></span>${my ? '골랐어요' : '여기 좋아요'}</button>${R.me.host && v && top.includes(f.id) ? '<button data-a="final" data-id="' + f.id + '" data-n="' + esc(f.name) + '">여기로 확정</button>' : ''}${((!f.src || f.src === 'naver') && f.mine) || R.me.host ? '<button class="link" data-a="unfood" data-id="' + f.id + '">' + '빼기' + '</button>' : ''}</div>`}</article>`; };
  const N = nav(), row = (x, l) => { const have = R.foods.find(f => f.src === 'naver' && f.name === x.name && f.address === x.address); return `<li><div><a class="nm" target="_blank" rel="noopener noreferrer" href="https://map.naver.com/p/search/${encodeURIComponent(mapq({ ...x, src: 'naver' }))}">${esc(x.name)}</a><small>${esc(x.cat)}</small><small>${esc(x.address)}</small><span class="maps">${x.link ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(x.link) + '">가게 페이지</a>' : ''}</span></div><button data-a="pick" data-k="pick${esc(l.menu + x.name)}" data-m="${esc(l.menu)}" data-n="${esc(x.name)}" data-d="${esc(x.address)}" ${have || D.busy ? 'disabled' : ''}>${have ? '후보에 있어요' : '여기 좋아요'}</button></li>`; };
  const nbox = !R.naver || R.final ? '' : `<section class="nv" aria-label="네이버 검색 결과">${N.lists ? N.lists.map(l => `<h3>네이버 검색 결과</h3><p class="note">“${esc(l.query)}” 카페·블로그 리뷰 많은 순. 이름을 누르면 지도가 열려요.</p>${l.items.length ? '<ol>' + l.items.map(x => row(x, l)).join('') + '</ol>' : '<p>네이버 검색 결과가 없어요. 아래에서 찾거나 메뉴를 바꿔 보세요.</p>'}`).join('') : N.err ? '<h3>네이버 검색 결과</h3><p role="alert">' + esc(N.err) + '</p><button data-a="renav">다시 찾기</button>' : '<h3>네이버 검색 결과</h3><p><span class="spin"></span>리뷰 많은 식당을 찾는 중이에요.</p>'}</section>`;
  const group = (t, l, tail = '') => l.length || tail ? `<div class="sec"><h3>${t}</h3>${l.map(card).join('')}${tail}</div>` : '', F = R.foods, warn = ex.length && F.length ? '<p class="note"><b>' + esc(ex.join(', ')) + '</b>' + '은(는) 자료에 없는 경우가 많아요. 고른 식당에 전화로 확인해 주세요.</p>' : '';
  const vt1 = f => f.src !== 'gov' || R.votes.food[f.id], gov = F.filter(f => !vt1(f)), fold = (id, t, body) => `<details class="more fold" id="${id}"><summary>${t}</summary>${body}</details>`;
  return `<h2>${R.final ? '식당까지 정해졌어요' : '어느 식당으로 갈까요?'}</h2><p class="note">${esc(spot())} 근처, ${esc(p.menus.join(', '))}${ex.length ? ' · ' + esc(ex.join(', ')) : ''}</p>${R.expired ? '<p role="alert"><b>정했던 식당의 네이버 정보가 보관 기한이 지나 지워졌어요.</b> 다시 골라 주세요.</p>' : ''}${R.final ? F.filter(f => f.id === R.final.id).map(card).join('') : warn + group('투표할 식당', F.filter(vt1)) + nbox + (R.naver ? fold('govMore', '정부 자료에서 더 찾기', gov.map(card).join('') + find) : group('정부 자료에서 찾은 식당', gov, find)) + fold('addMore', '아는 식당 직접 추가', p.menus.map(m => maps(q(m), false, true).replace('네이버 지도', '“' + esc(q(m)) + '” 지도에서 찾기')).join('') + `<label for="fn">식당 이름</label><input id="fn" maxlength="30" autocomplete="off" value="${esc(D.fn)}"><label for="fu">지도 링크 <small>(없어도 돼요)</small></label><input id="fu" inputmode="url" autocomplete="off" placeholder="https://" value="${esc(D.fu)}"><button class="wide mt" data-a="addfood" ${D.busy ? 'disabled' : ''}>추가하고 투표하기</button>`)}`;
}
function draw() { late = false; $('home').hidden = !!(R || J); $('join').hidden = !J; $('room').hidden = !R; title(); R ? drawRoom() : J ? drawJoin() : drawHome(); }

// ---- 동작
async function copy(t, ok = '복사했어요. 단톡방에 붙여 넣으세요.') { try { await navigator.clipboard.writeText(t); toast(ok); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const g = document.execCommand('copy'); a.remove(); g ? toast(ok) : prompt('아래 글을 길게 눌러 복사하세요.', t); } }
const send = async (text, url) => { if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text, ...(url ? { url } : {}) }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(url ? text + '\n' + url : text); };
const link = () => location.origin + location.pathname + '#' + R.code;
const hostVals = () => { const g = i => $(i)?.value; return $('h_day') ? { ...D.host, day: g('h_day'), place: g('h_place'), own: g('h_own'), m1: g('h_m1'), m2: g('h_m2'), time: g('h_time'), bud: +g('h_bud') } : D.host; };
const spotSel = () => { const l = R.places.map(p => p.n), s = (D.host?.spots || R.spots || []).filter(n => l.includes(n)); return s.length ? s : l.slice(0, 3); };
const askBody = () => { const h = hostVals() || {}; D.host = h; return { day: +([h.day, R.pick?.day, topPicks().date].find(x => R.days.some(d => String(d.d) === String(x))) || 0), time: $('h_time')?.value || h.time || R.set.time, budget: h.bud ?? R.set.budget, cond: h.cond || R.set.cond, spots: spotSel(), why: R.pick ? D.why || [] : [] }; };
const freeDays = () => { const a = []; for (let n = 1; n <= daysIn(R.month); n++) if (ymd(R.month, n) >= today) a.push(n); return a; };
const setDays = f => { const d = {}; for (let n = 1; n <= daysIn(R.month); n++) if (ymd(R.month, n) >= today) { const v = f(n, R.me.d[n]); if (v !== undefined) d[n] = v; } edit({ d }); };
const A = {
  home: goHome, hm(b) { D.month = addMo(D.month, +b.dataset.n); draw(); },
  async make(b, sample) { if (!D.nick.trim() && !sample) { toast('내 이름을 먼저 적어 주세요.'); $('nick').focus(); return; } D.busy = sample ? 'open' : 'make'; D.msg = ''; draw(); const t = newTok(); try { enter(await api('POST', '', { nick: D.nick.trim() || '나', title: sample ? '예시 약속' : D.title, month: D.month, region: D.region, sample }, t), t); if (!sample) toast('방 코드는 ' + R.code + (LOCAL ? '예요. 가상 친구 4명이 앉았어요.' : '예요. 친구에게 코드나 초대 링크를 보내세요.')); scrollTo(0, 0); } catch (x) { D.msg = x.message; toast(x.message); } D.busy = ''; draw(); },
  sample: b => A.make(b, true),
  enter() { const s = D.code.trim(), m = s.match(/#([A-Za-z0-9]{6})(?:\.([a-f0-9]{40}))?(?![A-Za-z0-9])/i) || s.match(/^([A-Za-z0-9]{6})$/); if (!m) { D.msg = '방 코드 6자리나 초대 링크를 넣어 주세요.'; return draw(); } openRoom(m[1], m[2]); }, open: b => openRoom(b.dataset.c),
  async join() { if (!D.nick.trim()) { D.msg = '이름을 적어 주세요.'; return draw(); } D.busy = 'join'; D.msg = ''; draw(); const t = J.t; try { enter(await api('POST', '/' + J.code + '/join', { nick: D.nick }, t), t); scrollTo(0, 0); } catch (x) { D.msg = x.message; if (x.code === 'full') J.full = true; } D.busy = ''; draw(); },
  invite: () => send((R.title ? '[' + R.title + '] ' : '') + R.month[1] + '월에 만날 날이랑 메뉴 정해요! 링크에서 체크해 주세요.', link()),
  poke() { const l = R.members.filter(m => m.id !== R.me.id && !(m.date && m.food && m.loc)).map(m => m.n); send((R.title ? '[' + R.title + '] ' : '') + '아직 체크 안 한 사람: ' + l.join(', ') + '\n링크 열고 되는 날, 못 먹는 음식, 출발역만 체크해 주세요!', link()); },
  code: () => copy(R.code, '방 코드를 복사했어요.'),
  resume: () => copy(link() + '.' + L.rooms[code].t, '복사했어요. 나에게만 보내세요.'),
  kick(b) { if (confirm(b.dataset.n + ' 님을 내보낼까요? 체크한 내용과 표도 지워져요.')) act('', { kick: b.dataset.id }); },
  async give(b) { if (confirm(b.dataset.n + ' 님에게 방장을 넘길까요? 이제 추천받기와 확정은 ' + b.dataset.n + ' 님이 해요.') && await act('', { host: b.dataset.id })) toast(b.dataset.n + ' 님이 방장이 됐어요.'); },
  leave() { if (confirm('방에서 나갈까요? 내 체크와 표가 지워져요.')) act('', { leave: true }); },
  month(b) { if (confirm('달을 바꾸면 모두의 날짜 체크가 지워져요. 바꿀까요?')) act('', { month: addMo(R.month, +b.dataset.n) }); },
  dmode(b) { D.dmode = b.dataset.m; draw(); }, dclear: () => setDays(() => ''), rest: () => setDays((n, v) => v === 'no' ? undefined : 'ok'),
  day(b) { const n = b.dataset.d; edit({ d: { [n]: R.me.d[n] === D.dmode ? '' : D.dmode } }); },
  col(b) { const w = +b.dataset.w, all = freeDays().filter(n => dow(R.month, n) === w), off = all.every(n => R.me.d[n] === D.dmode); setDays(n => all.includes(n) ? (off ? '' : D.dmode) : undefined); },
  line(b) { D.line = b.dataset.l; drawFind(); },
  yes() { for (const [k, id] of Object.entries(topPicks())) if (id && !R.mine[k].includes(id)) A.vote({ dataset: { g: k, id } }); },
  menu() { drawMenu(); $('dlg').showModal(); }, close: () => $('dlg').close(), sound() { L.snd = !L.snd; keep(); sound(L.snd); drawMenu(); },
  chip(b) { const { g, c } = b.dataset; if (g === 'reg') { D.region = c; return draw(); } if (g === 'spots') { const l = spotSel(), on = l.includes(c); if (on && l.length < 2) return toast('한 곳은 있어야 찾을 수 있어요.'); if (!on && l.length > 2) return toast('3곳까지 고를 수 있어요. 하나를 먼저 빼 주세요.'); D.host = { ...hostVals(), spots: on ? l.filter(x => x !== c) : [...l, c] }; return draw(); } if (g === 'why') { const l = D.why || []; D.why = l.includes(c) ? l.filter(x => x !== c) : [...l, c]; return draw(); } if (g === 'cond') { const h = hostVals(), l = h.cond || R.set.cond; D.host = { ...h, cond: l.includes(c) ? l.filter(x => x !== c) : [...l, c] }; return draw(); } if (g === 'loc') { if (R.me.loc === c) return edit({ loc: '' }); D.q = ''; D.line = ''; edit({ loc: c, done: 'loc' }); toast(stName(c) + '에서 출발해요.'); if (wide()) { $('wLocBox').open = false; return; } go(R.plan ? 'eat' : dayOk() ? 'vote' : 'date'); if (!R.plan && meDone()) fin(); return; } const l = R.me[g]; edit({ [g]: l.includes(c) ? l.filter(x => x !== c) : [...l, c] }); },
  geo() {      // 좌표는 이 기기에서만 쓰고, 서버에는 가장 가까운 역 이름만 보낸다
    if (!navigator.geolocation) return toast('이 브라우저는 위치를 쓸 수 없어요. 역을 골라 주세요.'); const e = epoch; D.geo = true; draw(); const end = m => { D.geo = false; if (e !== epoch || !R) return; draw(); if (m) toast(m); };
    navigator.geolocation.getCurrentPosition(p => { const n = nearest(R.region, p.coords.latitude, p.coords.longitude); D.geo = false; if (e !== epoch || !R) return; if (!n || n.m > 5000) return end('가까운 역을 못 찾았어요. 역을 직접 골라 주세요.'); if (R.me.loc !== n.n) A.chip({ dataset: { g: 'loc', c: n.n } }); else draw(); toast('가장 가까운 ' + stName(n.n) + '으로 골랐어요.'); },
      x => end(x.code === 1 ? '위치 권한이 꺼져 있어요. 역을 직접 골라 주세요.' : '위치를 확인하지 못했어요. 역을 직접 골라 주세요.'), { timeout: 10000, maximumAge: 300000 });
  },
  noloc() { R.me.done.loc = true; edit({ loc: '', done: 'loc' }); if (wide()) { $('wLocBox').open = false; return; } go(dayOk() ? 'vote' : 'date'); if (!R.plan && meDone()) fin(); },
  view(b) { D.view = b.dataset.m; draw(); }, spot(b) { D.focus = b.dataset.n; D.view = 'map'; draw(); }, side(b) { D.side = b.dataset.m; draw(); $('wR').scrollTop = 0; if ($('wR').getBoundingClientRect().top < 0) $('wR').scrollIntoView(); },
  alldone() {
    if (!dayOk()) return toast('되는 날을 하나 이상 골라 주세요.'); if (!R.me.loc && !R.me.done.loc) { $('wLocBox').open = true; $('q').focus(); return toast('가까운 역을 골라 주세요.'); }
    R.me.done.food = R.me.done.loc = true; D.view = 'table'; edit({ done: 'food' }); edit({ done: 'loc' }); $('wR').scrollTop = 0; fin();
  },
  vote(b) {      // 누르자마자 화면에 반영하고, 서버에는 순서대로 보낸다
    if (D.busy) return; const { g, id } = b.dataset, on = !R.mine[g].includes(id), e = epoch, c = code; R.mine[g] = on ? [...R.mine[g], id] : R.mine[g].filter(x => x !== id); R.votes[g][id] = Math.max(0, (R.votes[g][id] || 0) + (on ? 1 : -1)); vn++; draw();
    vq = vq.then(async () => { let v; try { for (let i = 0; e === epoch; i++) try { v = await api('POST', '/' + c + '/vote', { kind: g, id, on }); break; } catch (x) { if (i > 2 || !(x.net || x.status >= 500)) throw x; await new Promise(k => setTimeout(k, 1000 * (i + 1))); } } catch (x) { if (e === epoch && !gone(x)) { vbad = true; toast(x.message); } } vn--; if (e !== epoch || !R) return; if (v) applyView(v); if (!vn) { if (vbad) { vbad = false; refresh(true); } draw(); } });
  },
  reroll: () => act('/reroll'),
  async plan() { const h = hostVals(); D.host = h; const place = h.place === '*' ? (h.own || '').trim().replace(/\s/g, '') : h.place, all = stations(R.region), p = all.includes(place) ? place : place.replace(/역$/, ''); if (!all.includes(p)) { toast('목록에 있는 역 이름을 적어 주세요.'); $('h_own')?.focus(); return; } if (await act('/plan', { day: +h.day, place: p, menus: [h.m1, h.m2].filter(Boolean), time: h.time, budget: h.bud, cond: h.cond || R.set.cond })) { tab = 'eat'; draw(); } },
  unplan() { if (confirm('확정을 풀까요? 찾은 식당과 식당 투표가 지워져요.')) A.undo('/plan'); },
  renav() { NV = {}; draw(); }, async pick(b) { const { m, n, d } = b.dataset; if (await act('/pick', { menu: m, name: n, address: d })) toast('투표할 식당에 올렸어요.'); },
  async find() { const had = R.foods.some(f => f.src); if (await act('/find') && !had) go('eat'); }, ai: () => act('/ai').then(() => refresh(true)),
  aigo() { const b = askBody(); if (!b.time) { toast('몇 시에 만날지 골라 주세요. 그 시간에 여는지 확인해야 해요.'); $('h_time')?.focus(); return; } try { if (Notification.permission === 'default') Notification.requestPermission()?.catch?.(() => {}); } catch {} act('/ai', b).then(() => refresh(true)); },
  async three() { if (await act('/three', askBody())) D.why = []; },
  async addfood() { if (!D.fn.trim()) { toast('식당 이름을 적어 주세요.'); $('fn').focus(); return; } if (await act('/food', { name: D.fn, url: D.fu, memo: D.fm })) { D.fn = D.fu = D.fm = ''; draw(); } },
  unfood(b) { if (confirm('이 식당을 목록에서 뺄까요?')) act('/food', { remove: b.dataset.id }); },
  async final(b) { if (confirm(b.dataset.n + '(으)로 확정할까요?') && await act('/final', { id: b.dataset.id })) scrollTo(0, 0); }, unfinal: () => A.undo('/final'), async undo(p) { if (await act(p, { undo: true }) && R) go(R.plan ? 'eat' : 'vote'); },
  cal() {
    const f = R.final, no = [...R.bad, ...R.etc], e = { uid: R.code, month: R.month, day: R.plan.day, time: R.set.time, title: (R.title || '약속') + ' (' + f.name + ')', where: f.name + ', ' + spot() + ' 근처', memo: '메뉴: ' + R.plan.menus.join(', ') + (no.length ? '\n식당에 확인할 재료: ' + no.join(', ') : '') + (LOCAL ? '' : '\n' + link()) };
    if (!APPLE) return void open(calUrl(e), '_blank', 'noopener'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([calFile(e)], { type: 'text/calendar' })); a.download = 'yaksok.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('받은 파일을 열면 캘린더에 들어가요.');
  },
  share() { const f = R.final, p = R.plan, no = [...R.bad, ...R.etc]; send('[약속 정해졌어요]\n날짜: ' + dayText(R.month, p.day) + (R.set.time ? ' ' + R.set.time : '') + '\n장소: ' + spot() + ' 근처\n식당: ' + f.name + (f.address ? ' (' + f.address + ')' : '') + '\n지도: https://map.naver.com/p/search/' + encodeURIComponent(mapq(f)) + (no.length ? '\n식당에 확인할 재료: ' + no.join(', ') : '')); },
};
function go(v) { tab = v; if (wide()) { D.side = v === 'vote' || v === 'eat' ? v : 'sum'; draw(); $('w_' + v)?.scrollIntoView({ block: 'nearest' }); return; } draw(); if ($('stage').classList.contains('mini')) return scrollTo(0, 0); const s = document.querySelector('#room .sheet'), y = s.getBoundingClientRect().top + scrollY - 10; scrollTo({ top: Math.max(0, y) }); }
document.addEventListener('click', e => { lastAct = Date.now(); if (L.snd) sound(true); if (e.target === $('dlg')) return $('dlg').close(); const b = e.target.closest('button'); if (!b || b.disabled) return; if (document.activeElement?.matches('input:not([type=checkbox]),select')) { document.activeElement.blur(); b.isConnected && b.focus({ preventScroll: true }); } const { a, v } = b.dataset; if (v) { if (tab === 'food' && !wide() && !R.me.done.food) { R.me.done.food = true; edit({ done: 'food' }); } go(v); } else if (a) A[a]?.(b); });
const DR = { nick: 'nick', jnick: 'nick', title: 'title', code: 'code', q: 'q', fn: 'fn', fu: 'fu', fm: 'fm' };
document.addEventListener('input', e => { const t = e.target; if (DR[t.id]) D[DR[t.id]] = t.value; if (t.id === 'q') drawFind(); if (t.id === 'etc') { pend.etc = R.me.etc = t.value; saving('저장 중…'); clearTimeout(saveT); saveT = setTimeout(flush, 900); } if (t.id === 'h_place') $('h_ownBox').hidden = t.value !== '*'; if (t.id.startsWith('h_')) D.host = hostVals(); });
document.addEventListener('change', e => { if (e.target.id === 'h_m1') { e.target.blur(); draw(); } });
document.addEventListener('focusout', () => { if (late) setTimeout(() => { if (late) draw(); }, 200); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; const m = { nick: 'make', jnick: 'join', title: 'make', code: 'enter', fn: 'addfood', fu: 'addfood', fm: 'addfood' }[e.target.id]; if (m) { e.preventDefault(); document.querySelector('[data-a=' + m + ']')?.click(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastAct = Date.now(); if (D.say) toast(D.say); D.say = ''; D.news = false; title(); refresh(); } else flush(); });
addEventListener('online', () => { refresh(); flush(); });
addEventListener('beforeunload', e => { if (Object.keys(pend).length) e.preventDefault(); });
const fromHash = () => { const m = decodeURIComponent(location.hash).match(/^#([A-Za-z0-9]{6})(?:\.([a-f0-9]{40}))?$/); if (m && m[1].toUpperCase() !== code) openRoom(m[1], m[2]); return !!m; };
addEventListener('hashchange', fromHash); if (!fromHash()) draw();
