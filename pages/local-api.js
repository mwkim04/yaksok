// 체험판: 방을 이 브라우저에만 저장하고, 가상 인원 4명이 함께 앉는다
import { makeServer } from '../lib/server.js';
globalThis.process ||= { env: {}, cwd: () => '.' };
const K = 'yaksok-local:', ls = localStorage;
const store = {
  async get(k) { const v = ls.getItem(K + k); return v ? JSON.parse(v) : null; },
  async set(k, data, o = {}) { const x = await store.get(k); if (o.onlyIfNew && x) return false; if (o.onlyIfMatch && x?.etag !== o.onlyIfMatch) return false; ls.setItem(K + k, JSON.stringify({ data, etag: String(Math.random()) })); return true; },
  async delete(k) { ls.removeItem(K + k); }, async list(p) { return Object.keys(ls).filter(k => k.startsWith(K + p)).map(k => k.slice(K.length)); },
};
const s = makeServer({ store }); s.purge().catch(() => {});
globalThis.yakLocal = (path, o = {}) => { if (path === '/api/rooms' && o.method === 'POST') o = { ...o, body: JSON.stringify({ ...JSON.parse(o.body), sample: true }) }; return s.handle(new Request(new URL(path, location.origin), o)); };
