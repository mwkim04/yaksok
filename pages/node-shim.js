// 깃허브 페이지에서 서버 코드를 브라우저 안에서 돌리기 위한 대체 함수. 이 기기 안에서만 쓰여서 암호용이 아니다.
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
export const randomBytes = n => ({ toString: () => hex(n) });
export const randomInt = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const createHash = () => { let s = ''; const o = { update: v => (s += v, o), digest: () => [1, 2].map(k => { let h = 2166136261 * k >>> 0; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); }).join('') }; return o; };
export const join = (...a) => a.filter(Boolean).join('/');
export async function readFile(p) { const r = await fetch(new URL('places/' + p.split('/').pop(), document.baseURI)); if (r.status === 404) throw Object.assign(new Error('없음'), { code: 'ENOENT' }); if (!r.ok) throw new Error('자료를 받지 못했어요'); return r.text(); }
