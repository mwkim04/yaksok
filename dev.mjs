// 로컬 실행: npm run dev → http://localhost:8930  (여러 포트로 열면 브라우저 저장소가 나뉘어 여러 명처럼 시험할 수 있다)
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
import { makeServer } from './lib/server.js'; import { naverFromEnv } from './lib/naver.js'; import { memStore } from './lib/store.js';
const pub = fileURLToPath(new URL('./public', import.meta.url)), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const csp = (await readFile(new URL('./netlify.toml', import.meta.url), 'utf8')).match(/Content-Security-Policy = "(.*)"/)[1];
const live = process.env.AI_LIVE === 'on', fake = process.env.AI_FAKE; let ai;
if (live) ai = (await import('./lib/ai.js')).makeAi({ model: process.env.AI_MODEL || undefined });
if (fake) ai = (await import('./test/fake-ai.js')).fakeAi(fake);
const naver = process.env.NAVER_FAKE ? (await import('./test/fake-naver.js')).fakeNaver() : naverFromEnv(process.env);
const srv = makeServer({ store: memStore(), mode: ai ? 'live' : 'basic', naver, kick: async (c, j) => { setTimeout(() => srv.runJob(c, j, ai).catch(e => console.error(e.message)), 50); } });
const app = async (q, s) => {
  if (q.url.startsWith('/api/')) { const b = []; for await (const c of q) b.push(c); const r = await srv.handle(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: q.method === 'POST' ? Buffer.concat(b) : undefined })); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text()); }
  let p = normalize(decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  try { const f = await readFile(join(pub, p)); s.writeHead(200, { 'content-type': (T[extname(p)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': csp }); s.end(f); } catch { s.writeHead(404); s.end('없는 파일'); }
};
for (const port of (process.env.PORTS || '8930').split(',')) http.createServer(app).listen(+port, '127.0.0.1', () => console.log('http://localhost:' + port));
