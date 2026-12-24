import { dish, closed } from './dish.js';
import { pixelate, done, face, DARK, CREAM, LIME, GREY } from './pixel.js';
// 탄창처럼 도는 8인 식탁. 팀 시안(탕 식탁 모션 시안.html)의 그림과 움직임을 앱 상태에 연결했다.
// 들어오면 접시가 찰칵 들어가고, 세 가지를 다 체크하면 뒤집히며 표정이 생기고(장전), 확정하면 탕!
const NS = Math.PI / 180, CX = 200, CY = 200, RS = 150, RP = 42, ZP = 1.42, XN = 'http://www.w3.org/2000/svg';
const T = { sit: .24, turn: .2, spin: 1.05, aim: .16, wind: .4, fire: 1.5 };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pol = (r, a) => [r * Math.cos(a * NS), r * Math.sin(a * NS)].map(v => +v.toFixed(2)).join(' ');
const LID = '<circle r="48" fill="#1a1a18"/><circle r="45" fill="#6b6962"/><circle cx="-2" cy="-2" r="42" fill="#7c7a72"/><circle cx="-5" cy="-6" r="35" fill="#8f8c83"/><circle r="29" fill="none" stroke="#74716a" stroke-width="2"/><path d="M-37-9A38 38 0 0 1-12-36" fill="none" stroke="#f3f0e2" stroke-width="4.5"/><circle cx="2" cy="4" r="14" fill="#5a5851"/><circle r="12.500" fill="#1a1a18"/><circle r="10" fill="#4a4842"/><circle cx="-3" cy="-3" r="4" fill="#b5b1a4"/>';
const E = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, io: t => t < .5 ? 8 * t ** 4 : 1 - ((-2 * t + 2) ** 4) / 2, quad: t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, lin: t => t };
const mix = (a, b, t) => a + (b - a) * t;
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

let AC, soundOn = false;
export function sound(on) { soundOn = on; if (on) try { AC ||= new AudioContext(); AC.resume(); } catch {} }
function snd(k) {
  if (!soundOn || !AC || document.hidden) return; const t = AC.currentTime;
  const noise = (len, f, v, type = 'bandpass') => { const b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const o = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); o.buffer = b; q.type = type; q.frequency.value = f; g.gain.value = v; o.connect(q).connect(g).connect(AC.destination); o.start(t); };
  const tone = (a, b, len, v, type = 'sine') => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len); };
  if (k === 'click') { noise(.05, 2600, .5); tone(900, 500, .05, .12, 'square'); } if (k === 'tick') noise(.025, 3400, .28); if (k === 'ding') tone(1320, 1300, .16, .1); if (k === 'bang') { noise(.45, 900, .6, 'lowpass'); tone(170, 45, .35, .5); tone(720, 690, .5, .09, 'triangle'); }
}

export function makeTable(svg) {
  svg.setAttribute('viewBox', '0 0 400 400');
  svg.innerHTML = `<g data-r="cam"><g data-r="sh"></g><g data-r="rot"><circle r="131" fill="${CREAM}" stroke="${DARK}" stroke-width="1.6"/><circle r="125" fill="none" stroke="${GREY}" stroke-width=".8"/><g data-r="seats"></g></g>
<g data-r="sp" fill="none" stroke="${DARK}" stroke-linecap="round" opacity="0">${[88, 102, 116].map((r, i) => `<circle r="${r}" stroke-width="3" pathLength="360" stroke-dasharray="${26 + i * 9} ${94 - i * 9}" transform="rotate(${i * 37})"/>`).join('')}</g>
<g data-r="pot"></g>
<path data-r="steam" fill="none" stroke="${DARK}" stroke-width="4" stroke-dasharray="4 5" opacity="0"/>
<g data-r="lid"></g></g><g data-r="fx"></g>`;
  const $ = k => svg.querySelector(`[data-r="${k}"]`), cam = $('cam'), sh = $('sh'), rot = $('rot'), pot = $('pot'), speed = $('sp'), lid = $('lid'), fxg = $('fx'), steam = $('steam'); pixelate(LID).then(h => lid.innerHTML = h);
  const seats = Array.from({ length: 8 }, () => { const g = document.createElementNS(XN, 'g'); g.innerHTML = `<g class="hole"><circle r="${RP}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.300" stroke-dasharray="4 3"/><text y="5" font-size="14" fill="var(--sub)">빈자리</text></g><g class="plate"><g class="face"></g></g>`; $('seats').append(g); return { g, hole: g.querySelector('.hole'), plate: g.querySelector('.plate'), face: g.querySelector('.face'), h: '' }; });
  const fresh = () => ({ rot: 0, kick: 0, z: 1, pot: 1, shake: 0, sp: 0, jolt: 0, lid: { x: 0, y: 0, z: 1, r: 0, o: 1 }, p: Array.from({ length: 8 }, () => ({ on: 0, d: 0, f: 0 })) });
  let food = '', art = null, drawn = null;
  // 닫혀 있으면 냄비, 열리면 정해진 음식
  const paint = open => { const k = open ? 'd' + food : 'c'; if (drawn === k) return; drawn = k; if (open) art = dish(food); const h = open ? art.h : closed; pot.innerHTML = done(h); if (!pot.innerHTML) pixelate(h).then(x => { if (drawn === k) pot.innerHTML = x; }); if (open && !art.hot) steam.setAttribute('opacity', 0); };
  let s = fresh(), run = 0, q = Promise.resolve(), want = [], shown = [], opened = false, loop = 0;
  const faceOf = (m, on, i) => { const n = [...m.n], t = n.length > 5 ? n.slice(0, 4).join('') + '…' : m.n, size = n.length > 4 ? 12 : n.length > 3 ? 14 : 16;
    // 컴퓨터 화면은 접시가 커서 이름 밑에 상태도 적는다
    if (m.w) return `<circle r="${RP}" fill="${m.me ? LIME : CREAM}" stroke="${DARK}" stroke-width="1"/><g transform="translate(0 -13)">${face(i, on, 2)}</g><text y="${15.5}" font-size="${size - 4}" fill="${DARK}">${esc(t)}</text><text y="28" font-size="8.500" style="font-weight:400" fill="#69675b">${on ? '완료' : '체크 중 ' + m.k.filter(Boolean).length + '/3'}</text>`;
    return `<circle r="${RP}" fill="${m.me ? LIME : CREAM}" stroke="${DARK}" stroke-width="1.600"/><g transform="translate(0 ${on ? -11 : -14})">${face(i, on, 2.1)}</g><text y="${on ? 25 : 18}" font-size="${size}" fill="${DARK}">${esc(t)}</text>`
      + (on ? '' : [0, 1, 2].map(j => `<rect x="${(j - 1) * 10 - 3}" y="25" width="6" height="6" fill="${m.k[j] ? DARK : 'none'}" stroke="${DARK}" stroke-width="1.200"/>`).join('')); };
  function render() {
    const j = s.shake, jx = j * (Math.random() - .5) * 14, jy = j * (Math.random() - .5) * 14, l = s.lid;
    cam.setAttribute('transform', `translate(${CX + jx - s.kick} ${CY + jy}) scale(${s.z})`); rot.setAttribute('transform', `rotate(${s.rot})`); speed.setAttribute('transform', `rotate(${s.rot * 1.15})`); speed.setAttribute('opacity', s.sp);
    const now = performance.now() / 1000, px = Math.sin(now * 71) * s.jolt, py = Math.cos(now * 83) * s.jolt * .7, pr = Math.sin(now * 59) * s.jolt * .5; pot.setAttribute('transform', `translate(${px} ${py}) rotate(${pr}) scale(${s.pot * ZP})`);
    lid.setAttribute('transform', `translate(${l.x + px} ${l.y + py}) rotate(${l.r + pr}) scale(${ZP * l.z * (l.o < 1 || l.y ? 1 : s.pot)})`); lid.setAttribute('visibility', l.o ? 'visible' : 'hidden');
    s.p.forEach((p, i) => { const e = seats[i], m = shown[i]; e.g.setAttribute('transform', `rotate(${-i * 45}) translate(${RS} 0) rotate(${i * 45 - s.rot})`); e.hole.setAttribute('visibility', p.on && p.d < 4 ? 'hidden' : 'visible'); e.plate.setAttribute('visibility', p.on ? 'visible' : 'hidden');
      if (!p.on || !m) return; const h = faceOf(m, p.f >= .5, i); if (e.h !== h) e.face.innerHTML = e.h = h; e.plate.setAttribute('transform', `translate(${p.d} 0)`); e.plate.setAttribute('opacity', Math.min(1, (270 - p.d) / 70)); e.face.setAttribute('transform', `scale(${Math.max(.02, Math.abs(Math.cos(p.f * Math.PI)))} 1)`); });
  }
  function tw(sec, ease, fn) { const id = run; return new Promise(ok => { if (calm || document.hidden) { fn(1); render(); return ok(); } let k = 0, last = performance.now(); const f = now => { if (id !== run) return; k = Math.min(1, k + (now - last) / 1000 / sec); last = now; fn(E[ease](k)); render(); k < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); }
  const wait = sec => tw(sec, 'lin', () => {});
  const add = html => { const g = document.createElementNS(XN, 'g'); g.innerHTML = html; g.setAttribute('transform', 'scale(0)'); fxg.append(g); return g; };
  function pop(txt, x, y, size, r, hold) { if (calm || document.hidden) return; const g = add(`<text class="boom" font-size="${size}" fill="var(--ink)" stroke="${LIME}" stroke-width="${size * .12}" paint-order="stroke" stroke-linejoin="round">${txt}</text>`); tw(.16, 'back', t => g.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${t})`)).then(() => wait(hold)).then(() => tw(.14, 'in', t => g.setAttribute('opacity', 1 - t))).then(() => g.remove()); }
  async function sit(i) { const p = s.p[i], r0 = i * 45; p.on = 1; p.f = 0; await tw(T.sit, 'in', t => { p.d = 270 * (1 - t); }); snd('click'); pop('찰칵', CX + 112, CY - 56, 30, 8, .2); await tw(.12, 'out', t => { s.kick = 6 * Math.sin(t * Math.PI); }); await tw(T.turn, 'back', t => { s.rot = r0 + 45 * t; }); }
  async function flip(i, to) { const p = s.p[i], a = p.f; if (to) snd('ding'); await tw(.3, 'out', t => { p.f = mix(a, to, t); }); }
  async function spin() { const r0 = s.rot, r1 = r0 + 720; let k = Math.floor(r0 / 45); await wait(.15); await tw(T.spin, 'io', t => { s.rot = mix(r0, r1, t); const n = Math.floor(s.rot / 45); if (n > k) { k = n; snd('tick'); } }); snd('click'); await tw(.18, 'out', t => { s.rot = r1 + 5 * Math.sin(t * Math.PI); }); s.rot = r0; }
  // 발사: 뒤로 살짝 당겼다가 두 바퀴 돌고, 돌수록 냄비가 덜컹댄다
  async function whirl() { const r0 = s.rot; await tw(T.wind, 'out', t => { s.rot = r0 - 16 * t; s.z = 1 - .03 * t; }); let k = Math.floor(s.rot / 45), last = s.rot, then = performance.now(); await tw(T.fire, 'quad', t => { s.rot = mix(r0 - 16, r0 + 720, t); const n = Math.floor(s.rot / 45), now = performance.now(), v = (s.rot - last) / Math.max(1, now - then) * 1000; last = s.rot; then = now; if (n > k) { k = n; snd('tick'); } s.sp = Math.max(0, Math.min(.3, (v - 260) / 2400)); s.jolt = t < 1 ? t * t * 6 : 0; }); s.rot = r0; s.sp = s.jolt = 0; }
  // 다 모이면 뚜껑이 들썩이고, 열리면 김이 난다. 화면에 안 보이면 멈춘다.
  let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) idle(); }).observe(svg);
  function idle() {
    if (calm || loop) return; const f = now => {
      const full = !opened && want.length > 1 && want.every(m => m.k.every(Boolean)); if (!seen || document.hidden || (!opened && !full)) { loop = 0; if (!opened) { s.lid.r = 0; s.lid.z = 1; } return; }
      if (opened) { if (!art?.hot) { loop = 0; return; } const u = now / 520; steam.setAttribute('d', [-22, 0, 22].map((x, j) => { let d = ''; for (let k = 0; k <= 8; k++) d += (k ? 'L' : 'M') + (x + Math.sin(u + k * .7 + j * 2) * 4).toFixed(1) + ' ' + (-8 - k * 5); return d; }).join('')); steam.setAttribute('opacity', .5 + .2 * Math.sin(u)); }
      else if (!busy) { s.lid.r = Math.sin(now / 38) * 2.2 * (Math.sin(now / 420) > .1); s.lid.z = 1 + Math.max(0, Math.sin(now / 420)) * .03; render(); }
      loop = requestAnimationFrame(f); }; loop = requestAnimationFrame(f);
  }
  let busy = 0; const go = fn => { q = q.then(async () => { busy++; try { await fn(); } catch (e) { console.error(e); } busy--; render(); idle(); }); return q; };
  const isFull = l => l.length > 1 && l.every(m => m.k.every(Boolean)), label = () => svg.setAttribute('aria-label', '8인 식탁. ' + want.map(m => m.n + (m.k.every(Boolean) ? ' 체크 완료' : ' 체크 ' + m.k.filter(Boolean).length + '/3')).join(', '));
  function snap(l, open) { run++; q = Promise.resolve(); busy = 0; fxg.textContent = ''; s = fresh(); shown = [...l]; l.forEach((m, i) => { s.p[i].on = 1; s.p[i].f = m.k.every(Boolean) ? 1 : 0; }); s.rot = l.length * 45; opened = open; s.lid.o = open ? 0 : 1; steam.setAttribute('opacity', 0); paint(open); render(); idle(); }
  return {
    // 처음 열 때는 바로 그리고, 그다음부터는 바뀐 것만 움직인다
    sync(l, { open = false, still = false, food: fd } = {}) {
      if (fd !== undefined && fd !== food) { food = fd; pixelate(dish(food).h); if (opened && open && !still) go(async () => { if (drawn === 'd' + food) return; await tw(.16, 'in', t => { s.pot = 1 - .9 * t; }); paint(true); await tw(.3, 'back', t => { s.pot = .1 + .9 * t; }); }); }
      const was = want; want = l; label(); const same = was.length <= l.length && was.every((m, i) => m.id === l[i].id);
      if (still || !was.length || !same || (opened && !open)) return snap(l, open);
      l.forEach((m, i) => { const o = was[i], full = m.k.every(Boolean); if (!o) go(async () => { shown[i] = { ...m, k: [0, 0, 0] }; await sit(i); shown[i] = m; if (full) await flip(i, 1); }); else if (full !== o.k.every(Boolean)) go(async () => { shown[i] = m; await flip(i, full ? 1 : 0); }); else if (JSON.stringify(m) !== JSON.stringify(o)) go(async () => { shown[i] = m; }); });
      if (isFull(l) && !isFull(was) && !open) go(spin);
    },
    fire: ({ spin: go2 = true } = {}) => go(async () => {
      if (opened) return; s.lid.r = 0; s.lid.z = 1; const bits = await Promise.all(dish(food).bits.map(pixelate)); if (go2 && !calm && !document.hidden) await whirl(); await tw(T.aim, 'out', t => { s.pot = 1 - .16 * t; s.z = 1 - .04 * t; }); snd('bang'); opened = true; paint(true);
      if (!calm && !document.hidden) {
        const ring = add(`<circle r="62" fill="none" stroke="${LIME}" stroke-width="18"/>`);
        tw(.5, 'out', t => { ring.setAttribute('transform', `translate(${CX} ${CY}) scale(${.6 + 2.1 * t})`); ring.setAttribute('opacity', 1 - t); }).then(() => ring.remove());
        // 정해진 음식의 재료가 튀어나온다
        for (let i = 0; i < 18; i++) { const a = (i * 360 / 18 + i % 3 * 9) * NS, v = 150 + i % 4 * 30, k = add(i % 5 < 3 ? bits[i % bits.length] : `<rect x="-5" y="-5" width="10" height="10" fill="${[LIME, '#d9583f', '#7fb35a', '#f0b84a', CREAM][i % 5]}" stroke="${DARK}" stroke-width="1.500"/>`), w = i % 2 ? 320 : -320; tw(1 + i % 4 * .08, 'lin', t => { const d = v * E.out(t); k.setAttribute('transform', `translate(${CX + Math.cos(a) * d * 1.15} ${CY + Math.sin(a) * d - 70 * Math.sin(t * Math.PI) + 90 * t * t}) rotate(${i * 50 + w * t}) scale(${.5 + .7 * E.out(Math.min(1, t * 2))})`); k.setAttribute('opacity', t > .75 ? (1 - t) * 4 : 1); }).then(() => k.remove()); }
        pop('탕!', CX, CY + 34, 100, -7, .4);
      }
      tw(.7, 'out', t => { s.lid = { x: 150 * t, y: -430 * t - 1, z: 1 + 1.3 * t, r: 420 * t, o: t > .96 ? 0 : 1 }; }); tw(.4, 'out', t => { s.shake = 1 - t; }); await tw(.26, 'back', t => { s.pot = .84 + .16 * t; s.z = .96 + .04 * t; }); await wait(.55); s.lid.o = 0;
    }),
    clear() { want = []; run++; q = Promise.resolve(); }, idle: () => q,
  };
}
