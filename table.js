import { dish, closed } from './dish.js';
// 탄창처럼 도는 8인 식탁. 팀 시안(탕 식탁 모션 시안.html)의 그림과 움직임을 앱 상태에 연결했다.
// 들어오면 접시가 찰칵 들어가고, 세 가지를 다 체크하면 금색으로 뒤집히고(장전), 확정하면 탕!
const NS = Math.PI / 180, CX = 200, CY = 200, RS = 119, RP = 35, XN = 'http://www.w3.org/2000/svg';
const T = { sit: .24, turn: .2, spin: 1.05, aim: .16 };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pol = (r, a) => [r * Math.cos(a * NS), r * Math.sin(a * NS)].map(v => +v.toFixed(2)).join(' ');
const drum = (R, b) => { let d = 'M' + pol(R, -15); for (let i = 0; i < 8; i++) d += `A${R} ${R} 0 0 1 ${pol(R, i * 45 + 15)}A${b} ${b} 0 0 0 ${pol(R, i * 45 + 30)}`; return d + 'Z'; };
const E = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, io: t => t < .5 ? 8 * t ** 4 : 1 - ((-2 * t + 2) ** 4) / 2, lin: t => t };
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
  svg.innerHTML = `<g data-r="cam"><path data-r="sh" d="${drum(131, 17)}" fill="#0003"/><g data-r="rot"><path d="${drum(131, 17)}" fill="var(--rim)"/><path d="${drum(124, 17)}" fill="var(--table)"/><circle r="74" fill="none" stroke="#fff3" stroke-width="2"/><g data-r="seats"></g></g>
<g data-r="pot"></g>
<path data-r="steam" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0"/>
<g data-r="lid"><circle r="47" fill="#5b3348"/><circle r="47" fill="none" stroke="#7d4b63" stroke-width="4"/><path d="M-33-10a35 35 0 0 1 24-23" fill="none" stroke="#c79bb0" stroke-width="5" stroke-linecap="round"/><circle r="13" fill="#2b1220"/><circle cx="-3" cy="-4" r="4" fill="#7d4b63"/></g></g><g data-r="fx"></g>`;
  const $ = k => svg.querySelector(`[data-r="${k}"]`), cam = $('cam'), sh = $('sh'), rot = $('rot'), pot = $('pot'), lid = $('lid'), fxg = $('fx'), steam = $('steam');
  const seats = Array.from({ length: 8 }, () => { const g = document.createElementNS(XN, 'g'); g.innerHTML = `<g class="hole"><circle r="${RP}" fill="var(--bg)" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/><text y="5" font-size="13" fill="var(--ink)">빈자리</text></g><g class="plate"><circle cy="4" r="${RP}" fill="#0003"/><g class="face"></g></g>`; $('seats').append(g); return { g, hole: g.querySelector('.hole'), plate: g.querySelector('.plate'), face: g.querySelector('.face'), h: '' }; });
  const fresh = () => ({ rot: 0, kick: 0, z: 1, pot: 1, shake: 0, lid: { x: 0, y: 0, z: 1, r: 0, o: 1 }, p: Array.from({ length: 8 }, () => ({ on: 0, d: 0, f: 0 })) });
  let food = '', art = null, drawn = null;
  // 닫혀 있으면 냄비, 열리면 정해진 음식
  const paint = open => { const k = open ? 'd' + food : 'c'; if (drawn === k) return; drawn = k; if (open) art = dish(food); pot.innerHTML = open ? art.h : '<ellipse cy="7" rx="53" ry="52" fill="#0003"/>' + closed; if (open && !art.hot) steam.setAttribute('opacity', 0); };
  let s = fresh(), run = 0, q = Promise.resolve(), want = [], shown = [], opened = false, loop = 0;
  const faceOf = (m, gold) => { const n = [...m.n], t = n.length > 5 ? n.slice(0, 4).join('') + '…' : m.n, size = n.length > 4 ? 12 : n.length > 3 ? 14 : 17, y = gold ? 6 : 3;
    return (gold ? `<circle r="${RP}" fill="#f0a81e" stroke="#2b1220" stroke-width="2.5"/><circle r="29" fill="#ffd866"/><path d="M-24-8a25 25 0 0 1 16-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle r="23" fill="#fff3cf" stroke="#c97a10" stroke-width="2.5"/>` : `<circle r="${RP}" fill="#fff" stroke="#2b1220" stroke-width="2.5"/><circle r="28" fill="none" stroke="#2b122026" stroke-width="2"/>`)
      + `<text y="${y}" font-size="${size}" fill="${m.me ? '#c42b14' : '#2b1220'}">${esc(t)}</text>` + (gold ? '' : [0, 1, 2].map(i => `<circle cx="${(i - 1) * 10}" cy="15" r="3.4" fill="${m.k[i] ? '#f0a81e' : '#fff'}" stroke="#2b1220" stroke-width="1.4"/>`).join('')); };
  function render() {
    const j = s.shake, jx = j * (Math.random() - .5) * 14, jy = j * (Math.random() - .5) * 14, l = s.lid;
    cam.setAttribute('transform', `translate(${CX + jx - s.kick} ${CY + jy}) scale(${s.z})`); sh.setAttribute('transform', `translate(0 9) rotate(${s.rot})`); rot.setAttribute('transform', `rotate(${s.rot})`); pot.setAttribute('transform', `scale(${s.pot * (opened ? 1.28 : 1)})`);
    lid.setAttribute('transform', `translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.z * (l.o < 1 || l.y ? 1 : s.pot)})`); lid.setAttribute('visibility', l.o ? 'visible' : 'hidden');
    s.p.forEach((p, i) => { const e = seats[i], m = shown[i]; e.g.setAttribute('transform', `rotate(${-i * 45}) translate(${RS} 0) rotate(${i * 45 - s.rot})`); e.hole.setAttribute('visibility', p.on && p.d < 4 ? 'hidden' : 'visible'); e.plate.setAttribute('visibility', p.on ? 'visible' : 'hidden');
      if (!p.on || !m) return; const h = faceOf(m, p.f >= .5); if (e.h !== h) e.face.innerHTML = e.h = h; e.plate.setAttribute('transform', `translate(${p.d} 0)`); e.plate.setAttribute('opacity', Math.min(1, (270 - p.d) / 70)); e.face.setAttribute('transform', `scale(${Math.max(.02, Math.abs(Math.cos(p.f * Math.PI)))} 1)`); });
  }
  function tw(sec, ease, fn) { const id = run; return new Promise(ok => { if (calm || document.hidden) { fn(1); render(); return ok(); } let k = 0, last = performance.now(); const f = now => { if (id !== run) return; k = Math.min(1, k + (now - last) / 1000 / sec); last = now; fn(E[ease](k)); render(); k < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); }
  const wait = sec => tw(sec, 'lin', () => {});
  const add = html => { const g = document.createElementNS(XN, 'g'); g.innerHTML = html; g.setAttribute('transform', 'scale(0)'); fxg.append(g); return g; };
  function pop(txt, x, y, size, r, hold) { if (calm || document.hidden) return; const g = add(`<text class="boom" font-size="${size}" fill="var(--red)" stroke="var(--pop)" stroke-width="${size * .12}" paint-order="stroke" stroke-linejoin="round">${txt}</text>`); tw(.16, 'back', t => g.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${t})`)).then(() => wait(hold)).then(() => tw(.14, 'in', t => g.setAttribute('opacity', 1 - t))).then(() => g.remove()); }
  async function sit(i) { const p = s.p[i], r0 = i * 45; p.on = 1; p.f = 0; await tw(T.sit, 'in', t => { p.d = 270 * (1 - t); }); snd('click'); pop('찰칵', CX + 112, CY - 56, 30, 8, .2); await tw(.12, 'out', t => { s.kick = 6 * Math.sin(t * Math.PI); }); await tw(T.turn, 'back', t => { s.rot = r0 + 45 * t; }); }
  async function flip(i, to) { const p = s.p[i], a = p.f; if (to) snd('ding'); await tw(.3, 'out', t => { p.f = mix(a, to, t); }); }
  async function spin() { const r0 = s.rot, r1 = r0 + 720; let k = Math.floor(r0 / 45); await wait(.15); await tw(T.spin, 'io', t => { s.rot = mix(r0, r1, t); const n = Math.floor(s.rot / 45); if (n > k) { k = n; snd('tick'); } }); snd('click'); await tw(.18, 'out', t => { s.rot = r1 + 5 * Math.sin(t * Math.PI); }); s.rot = r0; }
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
      if (fd !== undefined && fd !== food) { food = fd; if (opened && open && !still) go(async () => { if (drawn === 'd' + food) return; await tw(.16, 'in', t => { s.pot = 1 - .9 * t; }); paint(true); await tw(.3, 'back', t => { s.pot = .1 + .9 * t; }); }); }
      const was = want; want = l; label(); const same = was.length <= l.length && was.every((m, i) => m.id === l[i].id);
      if (still || !was.length || !same || (opened && !open)) return snap(l, open);
      l.forEach((m, i) => { const o = was[i], full = m.k.every(Boolean); if (!o) go(async () => { shown[i] = { ...m, k: [0, 0, 0] }; await sit(i); shown[i] = m; if (full) await flip(i, 1); }); else if (full !== o.k.every(Boolean)) go(async () => { shown[i] = m; await flip(i, full ? 1 : 0); }); else if (JSON.stringify(m) !== JSON.stringify(o)) go(async () => { shown[i] = m; }); });
      if (isFull(l) && !isFull(was) && !open) go(spin);
    },
    fire: () => go(async () => {
      if (opened) return; s.lid.r = 0; s.lid.z = 1; await tw(T.aim, 'out', t => { s.pot = 1 - .16 * t; s.z = 1 - .04 * t; }); snd('bang'); opened = true; paint(true);
      if (!calm && !document.hidden) {
        const star = add(`<path d="${Array.from({ length: 28 }, (_, i) => (i ? 'L' : 'M') + pol(i % 2 ? 78 : i % 4 ? 168 : 132, i / 28 * 360)).join('')}Z" fill="#fff3cf"/><path d="${Array.from({ length: 24 }, (_, i) => (i ? 'L' : 'M') + pol(i % 2 ? 52 : 104, i / 24 * 360 + 5)).join('')}Z" fill="#ff9f1c"/>`);
        tw(.34, 'out', t => { star.setAttribute('transform', `translate(${CX} ${CY}) scale(${.35 + .85 * t})`); star.setAttribute('opacity', Math.min(1, (1 - t) * 2.6)); }).then(() => star.remove());
        for (let i = 0; i < 22; i++) { const a = (i / 22 * 360 + Math.random() * 12) * NS, v = 230 + Math.random() * 250, k = add(i % 3 ? art.bits[i % art.bits.length] : `<circle r="${4 + Math.random() * 5}" fill="#e8492f"/>`), w = (Math.random() - .5) * 700; tw(.85 + Math.random() * .3, 'lin', t => { k.setAttribute('transform', `translate(${CX + Math.cos(a) * v * t} ${CY + Math.sin(a) * v * t - 90 * t + 330 * t * t}) rotate(${w * t}) scale(${1.1 + .5 * Math.sin(t * Math.PI)})`); k.setAttribute('opacity', Math.min(1, (1 - t) * 3)); }).then(() => k.remove()); }
        pop('탕!', CX, CY + 52, 170, -7, .4);
      }
      tw(.7, 'out', t => { s.lid = { x: 150 * t, y: -430 * t - 1, z: 1 + 1.3 * t, r: 420 * t, o: t > .96 ? 0 : 1 }; }); tw(.4, 'out', t => { s.shake = 1 - t; }); await tw(.26, 'back', t => { s.pot = .84 + .16 * t; s.z = .96 + .04 * t; }); await wait(.55); s.lid.o = 0;
    }),
    clear() { want = []; run++; q = Promise.resolve(); }, idle: () => q,
  };
}
