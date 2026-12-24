import { getStore } from '@netlify/blobs';
export function blobStore() {
  const s = getStore({ name: 'yaksok', consistency: 'strong' });
  return {
    async get(k) { const x = await s.getWithMetadata(k, { type: 'json' }); return x && { data: x.data, etag: x.etag }; },
    async set(k, v, o) { return (await s.setJSON(k, v, o)).modified; },
    delete: k => s.delete(k),
    async list(prefix) { return (await s.list({ prefix })).blobs.map(b => b.key); },
  };
}
export function memStore(delay = 0) {
  const m = new Map(); let n = 0; const wait = () => delay ? new Promise(r => setTimeout(r, Math.random() * delay)) : null;
  return {
    async get(k) { await wait(); const x = m.get(k); return x ? { data: JSON.parse(x.v), etag: x.e } : null; },
    async set(k, v, o = {}) { await wait(); const x = m.get(k); if (o.onlyIfNew && x) return false; if (o.onlyIfMatch && x?.e !== o.onlyIfMatch) return false; m.set(k, { v: JSON.stringify(v), e: 'e' + ++n }); return true; },
    async delete(k) { m.delete(k); }, async list(p) { return [...m.keys()].filter(k => k.startsWith(p)); },
  };
}
