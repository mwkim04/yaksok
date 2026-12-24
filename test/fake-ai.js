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
    const menus = p.output_config.format.schema.properties.items.items.properties.menu_kind.enum;
    const it = (n, o = {}) => ({ name: '가상식당 ' + n, menu_kind: menus[0], main_menu: menus[0] + ' 정식', price: '1인 1만 5천 원쯤', address: '시험역 2번 출구 근처', hours: null, reason: '여럿이 앉기 좋다는 후기가 두 곳에 있어요.', unsure: '영업시간이 출처마다 달라요. 전화로 확인해 주세요.', sources: [{ title: 'x', url: U + '1' }], ...o });
    const items = kind === 'empty' ? [] : [it(1), it(2, { sources: [{ title: 'x', url: U + '2?utm=1' }, { title: 'x', url: U + '3/' }] }), it(3, { sources: [{ title: '없는 출처', url: 'https://made-up.example.com/' }] }), it(4, { menu_kind: '없는 메뉴' }), it(5, { sources: [] }), it(1), it(6, { name: '<img src=x onerror=alert(1)>', sources: [{ title: 'x', url: 'javascript:alert(1)' }, { title: 'y', url: U + '1' }] })];
    return { stop_reason: 'end_turn', content: [...(kind === 'pause' ? [] : [search]), { type: 'text', text: JSON.stringify({ items, note: kind === 'empty' ? '조건에 맞는 곳을 찾지 못했어요.' : '' }) }], usage: { input_tokens: 10, output_tokens: 5, server_tool_use: { web_search_requests: 1 } } };
  } } } };
}
export const fakeAi = kind => makeAi({ client: fakeClient(kind) });
