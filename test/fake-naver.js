// 화면 점검용 가짜 네이버 결과. 실제 가게가 아니다.
export const fakeNaver = calls => async q => { calls?.push(q); const m = q.split(' ').slice(1).join(' '); return ['가짜 첫째집', '가짜 둘째집 신도림역점', '가짜 셋째 <b>집</b>', '가짜 넷째집', '가짜 아주아주 이름이 긴 다섯째집 본점'].map((n, i) => ({ name: n, cat: '음식점>' + m, address: '서울특별시 구로구 가짜로 ' + (i + 1) + (i === 4 ? ' 가짜빌딩 지하 1층 101호' : ''), link: i % 2 ? '' : 'https://example.com/' + i })); };
