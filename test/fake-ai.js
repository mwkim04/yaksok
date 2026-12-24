// 시험용 가짜 Claude 응답. 실제 API와 같은 모양이고 돈이 들지 않는다. 식당은 모두 가상이다.
import { makeAi } from '../lib/ai.js';
const U = 'https://blog.example.com/';
export function fakeClient(kind, calls = []) {
  return { beta: { messages: { create: async p => {
    calls.push(p); await new Promise(r => setTimeout(r, kind === 'slow' ? 5000 : 30));
    if (kind === 'fail') throw Object.assign(new Error('boom'), { status: 529 });
    const search = { type: 'web_search_tool_result', tool_use_id: 't', content: [1, 2, 3].map(i => ({ type: 'web_search_result', url: U + i, title: '가상 후기 ' + i })) };
    if (kind === 'pause' && p.messages.length === 1) return { stop_reason: 'pause_turn', content: [search], usage: {} };
    if (kind === 'refusal') return { stop_reason: 'refusal', content: [], usage: {} };
    const menus = p.output_config.format.schema.properties.items.items.properties.menu_kind.enum, places = p.output_config.format.schema.properties.items.items.properties.place.enum;
    const F = { 가격: '정식 1만 5천 원', 영업시간: '토요일 11:30~22:00', 단체석: '20명 룸이 있어요' }, list = p.output_config.format.schema.properties.items.items.properties.checks.items.properties.what.enum;
    const ck = (o = {}) => list.map(what => ({ what, result: F[what] ? '맞음' : '확인 못 함', found: F[what] || '', url: F[what] ? U + '1' : null, ...o[what] }));
    const it = (n, o = {}) => ({ place: kind === 'badplace' ? '없는역' : places[n % places.length], name: '가상식당 ' + n, menu_kind: menus[0], main_menu: menus[0] + ' 정식', address: '시험역 2번 출구 근처', reason: '여럿이 앉기 좋다는 후기가 두 곳에 있어요.', won_min: 15000, won_max: 18000, checks: ck(), unsure: null, ...o });
    const items = kind === 'empty' ? [] : [it(1, { checks: ck({ 단체석: { url: 'https://made-up.example.com/' } }), unsure: '마지막 주문 시간이 출처마다 달라요.' }), it(2, { checks: ck({ 가격: { url: U + '2?utm=1' }, 영업시간: { url: U + '3/' } }) }), it(3, { checks: ck(Object.fromEntries(list.map(w => [w, { url: 'https://made-up.example.com/' }]))) }), it(4, { menu_kind: '없는 메뉴' }), it(5, { won_min: 90000, won_max: 99000 }), it(7, { checks: ck({ 영업시간: { result: '안 맞음', found: '토요일은 쉬어요' } }) }), it(1), it(6, { name: '<img src=x onerror=alert(1)>', checks: ck({ 가격: { url: 'javascript:alert(1)' } }) })];
    return { stop_reason: 'end_turn', content: [...(kind === 'pause' ? [] : [search]), { type: 'text', text: JSON.stringify({ items, note: kind === 'empty' ? '조건에 맞는 곳을 찾지 못했어요.' : '' }) }], usage: { input_tokens: 10, output_tokens: 5, server_tool_use: { web_search_requests: 1 } } };
  } } } };
}
export const fakeAi = kind => makeAi({ client: fakeClient(kind) });
