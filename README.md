# 약속 메뉴 합의기

각자 되는 날, 못 먹는 음식, 출발역만 누르면 날짜, 만날 곳, 메뉴, 식당 후보가 나오는 웹앱이에요. 개강함 팀이 만들었고, **AI 도움으로 제작**했어요.

**앱:** https://yaksok-menu.netlify.app

**체험판:** https://mwkim04.github.io/yaksok/ (서버와 AI 없이 이 브라우저 안에서만 도는 이전 버전)

체험판은 서버 없이 브라우저 안에서만 돌아요. 가상 친구 4명과 혼자 해볼 수 있고, 친구를 부르거나 네이버 검색을 쓰는 기능은 없어요.

## 내 컴퓨터에서 전체 기능 켜기

```
npm install
npm run dev      # http://localhost:8930
npm test
```

네이버 식당 검색은 NAVER API HUB 키가 있을 때만 켜져요. `네이버키.txt`에 `NAVER_ID`, `NAVER_SECRET`을 적으면 돼요. 이 파일은 저장소에 올리지 않아요.

## 구조

- `public/`: 화면 (`desk.css`와 `map.js`는 폭 900px 이상 컴퓨터 화면 전용)
- `lib/server.js`: 방, 투표, 확정
- `lib/places.js`, `lib/match.js`: 정부 자료에서 식당 찾기
- `lib/naver.js`: 네이버 지역 검색
- `lib/ai.js`: Claude Haiku 5.5 웹 검색으로 식당 3곳 조사 (`AI_LIVE=on`과 `ANTHROPIC_API_KEY`가 있을 때만 켜짐. 정한 예산을 넘으면 저절로 멈추고 정부 자료로 추천)
- `pages/`: 깃허브 페이지용 체험판 만들기
- `tools/`: 지하철과 식당 자료 만들기

## 한계와 자료 출처

메뉴 재료표는 흔한 조리법으로 만든 예시라서 알레르기 판단에 쓰면 안 돼요. 이동시간은 예상값이에요. 자료 출처는 앱의 [만든 방법과 한계](public/about.html)에 적었어요.
