import { makeServer } from '../../lib/server.js';
import { makePlaces } from '../../lib/places.js';
import { naverFromEnv } from '../../lib/naver.js';
import { blobStore } from '../../lib/store.js';
const places = makePlaces(), naver = naverFromEnv(process.env);
const live = process.env.AI_LIVE === 'on' && !!process.env.ANTHROPIC_API_KEY;
export default async req => makeServer({
  store: blobStore(), mode: live ? 'live' : 'basic', places, naver, dailyMax: +process.env.AI_DAILY_MAX || 20, aiBudget: +process.env.AI_BUDGET_USD || 20,
  kick: async (code, job) => { const r = await fetch(new URL('/.netlify/functions/find-background', req.url), { method: 'POST', body: JSON.stringify({ code, job }) }); if (!r.ok) throw new Error('kick ' + r.status); },
}).handle(req);
export const config = { path: '/api/*', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
