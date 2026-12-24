// 메모리 저장소가 아니라 실제 @netlify/blobs 라이브러리와 그 로컬 서버로, 동시에 저장해도 안 사라지는지 본다.
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtemp, rm } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { BlobsServer } from '@netlify/blobs/server'; import { blobStore } from '../lib/store.js'; import { makeServer } from '../lib/server.js';
test('실제 저장소 라이브러리: 8명 동시 입장·저장', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'yk-')), srv = new BlobsServer({ directory, token: 't' }), { port } = await srv.start(), u = 'http://localhost:' + port;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: u, uncachedEdgeURL: u, siteID: 's', token: 't', deployID: 'd', primaryRegion: 'us-east-2' })).toString('base64');
  // 로컬 서버는 '확인'과 '저장' 사이에 틈이 있어 동시 쓰기를 한 번에 처리하지 못한다. 실제 Netlify는 한 번에 처리한다고 문서에 적혀 있어서, 쓰기만 줄을 세워 같은 조건으로 만든다.
  const real = globalThis.fetch; let line = Promise.resolve(); globalThis.fetch = (u, o) => o?.method?.toUpperCase() === 'PUT' ? (line = line.catch(() => {}).then(() => real(u, o))) : real(u, o);
  try {
    const s = makeServer({ store: blobStore() }), call = async (i, m, p, b) => { const r = await s.handle(new Request('http://x/api/' + p, { method: m, headers: { authorization: 'Bearer ' + ('t' + i).padEnd(30, 'z') }, body: m === 'POST' ? JSON.stringify(b) : undefined })); return { st: r.status, ...(await r.json()) }; };
    const now = new Date(), r = await call(1, 'POST', 'rooms', { nick: 'n1', month: [now.getUTCFullYear() + 1, 1].map((v, i) => i ? now.getUTCMonth() + 1 : v - (now.getUTCMonth() === 0 ? 1 : 0)).map((v, i) => i ? (v === 1 ? 1 : v - 1) : v) }); assert.equal(r.st, 200, r.error);
    const j = await Promise.all([2, 3, 4, 5, 6, 7, 8].map(i => call(i, 'POST', `rooms/${r.code}/join`, { nick: 'n' + i }))); assert.deepEqual(j.map(x => x.st), Array(7).fill(200));
    await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(i => call(i, 'POST', `rooms/${r.code}/me`, { d: { 9: 'ok' } }))); const v = await call(1, 'GET', 'rooms/' + r.code); assert.equal(v.members.length, 8); assert.deepEqual(v.tally[9], [8, 0]);
    assert.equal(await s.purge(), 0); for (let i = 1; i <= 8; i++) await call(i, 'POST', 'rooms/' + r.code, { leave: true }); assert.equal((await call(1, 'GET', 'rooms/' + r.code)).st, 404);
  } finally { globalThis.fetch = real; await srv.stop(); await rm(directory, { recursive: true, force: true }); }
});
