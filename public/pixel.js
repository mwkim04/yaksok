// 픽셀 컨셉: 색깔 그림을 채도를 조금 낮춘 도트 그림으로 바꾸고, 식탁에 앉은 얼굴을 도트로 그린다.
export const DARK = '#2b2c27', CREAM = '#fbf9ee', LIME = '#e5ec86', GREY = '#94917f';
const N = 104, S = 4, SIZE = 148, cache = new Map(), ready = new Map();
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + .5) / 64);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const SAT = .86;   // 1이면 원래 색 그대로, 0이면 흑백
async function draw(inner) {
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${N * S}" height="${N * S}" viewBox="${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}">${inner}</svg>`);
  await new Promise((ok, no) => { im.onload = ok; im.onerror = no; });
  const a = document.createElement('canvas'); a.width = a.height = N * S; const g = a.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N * S, N * S); const src = g.getImageData(0, 0, N * S, N * S).data;
  const b = document.createElement('canvas'); b.width = b.height = N; const q = b.getContext('2d'), out = q.createImageData(N, N), D = rgb(DARK);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // 한 칸 안에서 가장 많은 색 하나만 골라야 경계가 번지지 않는다. 어두운 선은 조금만 걸쳐도 살린다.
    const c = new Map(); let ink = 0, on = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = ((y * S + j) * N * S + x * S + i) * 4; if (src[k + 3] < 128) continue; on++; const p = [src[k], src[k + 1], src[k + 2]]; if (p[0] * .3 + p[1] * .59 + p[2] * .11 < 44) { ink++; continue; } const h = p.map(v => v >> 4).join(), e = c.get(h) || [0, 0, 0, 0]; e[0]++; for (let m = 0; m < 3; m++) e[m + 1] += p[m]; c.set(h, e); }
    if (on < S * S * .5) continue; const k = (y * N + x) * 4; out.data[k + 3] = 255; let v = D;
    if (ink < on * .42 && c.size) {
      const e = [...c.values()].sort((a, b) => b[0] - a[0])[0], p = e.slice(1).map(t => t / e[0]), l = p[0] * .3 + p[1] * .59 + p[2] * .11;
      // 왼쪽 위에서 빛이 오는 것처럼 세 단계로 명암을 준다
      const t = ((x + y) / N - 1) * 2.1, st = Math.floor(t + BAYER[(y % 8) * 8 + x % 8] * .55 + .22), f = 1 - Math.max(-1, Math.min(1, st)) * .075;
      v = p.map(m => (l + (m - l) * SAT) * f);
    }
    for (let m = 0; m < 3; m++) out.data[k + m] = v[m];
  }
  q.putImageData(out, 0, 0); const z = document.createElement('canvas'); z.width = z.height = N * 6; const w = z.getContext('2d'); w.imageSmoothingEnabled = false; w.drawImage(b, 0, 0, N * 6, N * 6); return z.toDataURL('image/png');
}
export const image = u => `<image x="${-SIZE / 2}" y="${-SIZE / 2}" width="${SIZE}" height="${SIZE}" href="${u}"/>`;
export const done = inner => ready.get(inner) || '';
// 그림이 바뀌지 못하면 원래 그림을 그대로 쓴다
export function pixelate(inner) { if (!cache.has(inner)) cache.set(inner, draw(inner).then(image, () => inner).then(h => (ready.set(inner, h), h))); return cache.get(inner); }

const RING = [[5, 0, 6], [3, 1, 2], [11, 1, 2], [2, 2, 1], [13, 2, 1], [1, 3, 1], [14, 3, 1], [1, 4, 1], [14, 4, 1], ...[5, 6, 7, 8, 9, 10].flatMap(y => [[0, y, 1], [15, y, 1]]), [1, 11, 1], [14, 11, 1], [1, 12, 1], [14, 12, 1], [2, 13, 1], [13, 13, 1], [3, 14, 2], [11, 14, 2], [5, 15, 6]];
const DOT = [[4, 5, 2], [4, 6, 2], [10, 5, 2], [10, 6, 2]], LINE = [[4, 6, 2], [10, 6, 2]], ARC = [[4, 5, 1], [3, 6, 1], [5, 6, 1], [11, 5, 1], [10, 6, 1], [12, 6, 1]];
const SMILE = [[4, 9, 1], [11, 9, 1], [5, 10, 6]], OH = [[7, 9, 2], [7, 10, 2]], FLAT = [[5, 10, 6]], LAUGH = [[4, 9, 8], [5, 10, 6], [6, 11, 4]];
const MOOD = [[DOT, SMILE], [DOT, OH], [LINE, FLAT], [ARC, LAUGH], [ARC, SMILE], [DOT, FLAT], [LINE, SMILE], [DOT, LAUGH]], WAIT = [LINE, [[6, 9, 4], [5, 10, 1], [10, 10, 1]]];
// 다 체크하면 자리마다 다른 표정, 아직이면 흐린 얼굴
export const face = (i, on, s) => `<path transform="scale(${s}) translate(-8 -8)" fill="${on ? DARK : GREY}" shape-rendering="crispEdges" d="${[RING, ...(on ? MOOD[i % 8] : WAIT)].flat().map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join('')}"/>`;
