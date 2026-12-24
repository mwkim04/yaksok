// 맛집 검색은 1분을 넘길 수 있어서 뒤에서 돌린다(최대 15분). 방에 적힌 job 번호가 맞아야만 실행된다.
import { makeServer } from '../../lib/server.js';
import { blobStore } from '../../lib/store.js';
import { makeAi } from '../../lib/ai.js';
export default async req => {
  if (process.env.AI_LIVE !== 'on') return;
  const { code, job } = await req.json().catch(() => ({}));
  await makeServer({ store: blobStore(), mode: 'live' }).runJob(String(code), String(job), makeAi({ model: process.env.AI_MODEL || undefined })).catch(e => console.error(e.message));
};
