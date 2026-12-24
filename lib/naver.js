// 네이버 지역 검색(NAVER API HUB). 약관에 따라 받은 순서와 내용을 그대로 돌려주고, 서버에 저장하거나 다른 자료와 섞거나 AI에 보내지 않는다.
const text = v => String(v || '').replace(/<\/?b>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
export function makeNaver({ id, secret, fetch: get = fetch }) {
  return async query => {
    const u = new URL('https://naverapihub.apigw.ntruss.com/search/v1/local'); u.search = new URLSearchParams({ query, display: '5', start: '1', sort: 'comment', format: 'json' });
    const r = await get(u, { headers: { 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret }, signal: AbortSignal.timeout(6000) }); if (!r.ok) throw Object.assign(new Error('naver ' + r.status), { status: r.status });
    return ((await r.json()).items || []).map(x => ({ name: text(x.title), cat: text(x.category), address: text(x.roadAddress || x.address), link: /^https?:\/\//.test(x.link) ? x.link : '' }));
  };
}
export const naverFromEnv = env => env.NAVER_ID && env.NAVER_SECRET ? makeNaver({ id: env.NAVER_ID, secret: env.NAVER_SECRET }) : null;
