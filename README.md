# 뭐시기 찾기

써 보기: https://mwosigi.vercel.app

어설프게 기억한 이름을 넣으면 진짜 제품 이름을 찾아 주는 웹앱입니다.

엄마가 "이니 뭐시기 크림 하나만 사 와"라고 했습니다. 매장에 가 보니 이니스프리 크림만 세 개입니다. 이 앱은 그 셋을 찾아 **서로 다른 글자만** 노랗게 보여 주고, 헷갈리면 엄마에게 링크로 물어봅니다.

| 첫 화면 | 후보 | 보내기 | 받는 사람 | 찾았어요 |
| --- | --- | --- | --- | --- |
| ![첫 화면](docs/1-home.png) | ![후보 화면](docs/2-list.png) | ![보내기 화면](docs/3-send.png) | ![받는 사람 화면](docs/4-ask.png) | ![찾았어요 화면](docs/5-done.png) |

- 누가 쓰나요: 가족에게 물건을 부탁받고 매장에 왔는데 이름이 가물가물한 사람
- 언제 쓰나요: 진열대 앞에서, 계산하기 전에
- 출처: [GenRank.com](https://www.genrank.com/ko-kr)

## 무엇을 하나요

1. **어설픈 이름 찾기.** "뭐시기", "그거" 같은 말은 빼고, 남은 글자를 자음과 모음으로 풀어 비슷한 이름을 3개 찾습니다. 똑같이 비슷한 이름이 더 있으면 "더 보기"로 보여 줍니다. ㅐ와 ㅔ, ㅂ과 ㅍ처럼 헷갈리기 쉬운 글자는 절반만 틀린 것으로 봅니다.
2. **서로 다른 점 보여 주기.** 후보 이름에서 서로 다른 글자만 노랗게 표시합니다. 설명도 "대용량", "인기" 같은 칭찬보다 쓰는 부위나 느낌처럼 구별되는 문장을 고릅니다([`public/pick.js`](public/pick.js)).
3. **AI 설명 한 줄.** AI가 그 제품을 설명한 문장을 GenRank의 AI 답변에서 그대로 옮기고 원본 링크를 붙입니다. 가격이 들어 있거나 다른 제품과 섞인 문장은 쓰지 않습니다.
4. **부탁한 사람에게 물어보기.** 후보를 링크로 보내면, 받는 사람은 눌러서 고르기만 하면 됩니다. 로그인도 데이터베이스도 없습니다.
5. **우리 집 뭐시기 수첩.** 찾은 이름을 "엄마 거"처럼 적어 두면, 다음에 열 때 수첩부터 나옵니다. 한 줄씩 가족에게 보낼 수도 있습니다. 수첩은 그 휴대폰에만 남습니다.
6. **못 찾으면 못 찾았다고 말하기.** 많이 다른 이름은 보여 주지 않고 쇼핑 검색으로 연결합니다.

## 첫 화면의 숫자를 센 방법

> 이번 주 AI 답변에 나온 크림 **49개 중 21개**는 앞 두 글자만 말하면 다른 크림과 섞여요. 그런데 이름을 조심하라고 알려 준 답은 **30편 중 0편**이에요.

GenRank.com이 발표한 숫자가 아니라, GenRank.com에 모인 AI 답변에서 **저희가 센 값**입니다. (2026-12-27 측정 주, 질문 5개, 답 30편)

- 센 질문: [가성비 좋은 스킨케어 제품은?](https://www.genrank.com/ko-kr/q/skincare-products-deliver-results-budget-ko), [건성 피부에 좋은 수분크림](https://www.genrank.com/ko-kr/q/beauty-moisturizer-best-general), [지성 피부에 좋은 수분 젤 크림](https://www.genrank.com/ko-kr/q/beauty-moisturizer-best-general-3), [겨울에 쓰기 좋은 고보습 크림](https://www.genrank.com/ko-kr/q/beauty-moisturizer-best-general-4), [여드름성 피부에 좋은 진정 크림](https://www.genrank.com/ko-kr/q/beauty-derma-best-general-2)
- 앞 두 글자가 같은 크림이 둘 이상이면 섞인다고 셌습니다. 21개 모두 같은 브랜드에 크림이 또 있습니다.
- 그 주 답변 글에 나온 이름만 셉니다. API의 `results[].entities`에는 최근 4주 동안 나온 이름이 모두 들어 있어서(같은 방법으로 세면 119개 중 62개) 쓰지 않고, `responses[].entities`를 씁니다.
- 숫자가 부풀지 않게, 용량만 다르거나 줄여 부른 이름은 하나로 합쳤습니다. 묶음 상품, 선크림과 핸드크림, 브랜드 없는 이름은 뺐습니다. 이름만 보고 합치므로 몇 개는 틀릴 수 있습니다.
- "0편"은 답변 30편에서 이름, 비슷, 헷갈림, 구분, 확인 같은 말이 든 줄 33개를 뽑아 모두 읽고 확인했습니다. 가격과 성분을 확인하라는 말만 있었습니다.
- 규칙은 [`lib/mix.js`](lib/mix.js), 어떤 이름을 셌는지는 [`/api/mix`](https://mwosigi.vercel.app/api/mix)에서 볼 수 있습니다. GenRank에 새 주의 답이 올라오면 숫자가 저절로 바뀌고, 다시 읽어 확인하기 전까지 "0편" 문장은 숨깁니다.

![세는 방법을 보여 주는 화면](docs/8-how.png)

## 주소와 공유 그림

링크를 카카오톡으로 보내면 후보 이름이 그림으로 보입니다. 주소마다 제목, 설명, 그림이 다릅니다.

![카카오톡에 뜨는 그림](docs/share.png)

| 주소 | 내용 | 코드 |
| --- | --- | --- |
| [`/m/이니-크림`](https://mwosigi.vercel.app/m/%EC%9D%B4%EB%8B%88-%ED%81%AC%EB%A6%BC) | 앞 두 글자와 종류가 같아 헷갈리는 이름 묶음. [`/sitemap.xml`](https://mwosigi.vercel.app/sitemap.xml)에 들어 있음 | [`public/bundle.js`](public/bundle.js), [`api/page.js`](api/page.js) |
| `/a?…` | 부탁한 사람에게 물어보기 | [`api/page.js`](api/page.js) |
| `/p?…` | 답장과 수첩 한 줄 | [`api/page.js`](api/page.js) |
| `/api/og?…` | 위 주소들의 그림 | [`api/og.js`](api/og.js) |

그림과 제목에는 우리가 아는 제품 이름만 넣습니다. 주소를 바꿔 다른 글자를 넣어도 나오지 않습니다.

| 수첩 | 헷갈리는 이름 묶음 |
| --- | --- |
| ![수첩이 먼저 나오는 첫 화면](docs/6-book.png) | ![이니 뭐시기 크림 묶음](docs/7-mixed.png) |

## GenRank API를 부르는 곳

앱을 쓸 때마다 서버가 GenRank API v2를 부릅니다. 코드는 [`api/`](api/)에 있습니다.

| 언제 | 우리 주소 | GenRank API | 파일 |
| --- | --- | --- | --- |
| 이름을 찾을 때 | `/api/search` | `GET /entities/search` | [`api/search.js`](api/search.js) |
| 후보를 보여 줄 때 | `/api/explain` | `GET /questions/results`, 질문을 모를 때만 `GET /categories/{key}/questions` | [`api/explain.js`](api/explain.js) |
| 새 주에 첫 화면을 열 때 | `/api/mix` | `GET /questions/results` | [`api/mix.js`](api/mix.js) |
| 하루 한 번 이름을 모을 때 | GitHub Actions | `GET /categories`, `/runs`, `/categories/{key}/rankings`, `/categories/{key}/questions`, `/questions/results` | [`scripts/collect.mjs`](scripts/collect.mjs) |

- API 키는 서버의 환경 변수 `GENRANK_API_KEY`에만 있습니다. 화면과 저장소에는 없습니다.
- 같은 요청은 6~24시간 저장해 두고 다시 씁니다.
- GenRank는 질문 결과를 질문 수만큼 하루 한도에서 뺍니다. 그래서 질문마다 답을 하루 동안 기억해 두고 없는 것만 부르며([`api/_genrank.js`](api/_genrank.js)의 `results()`), 한 번 찾을 때 질문 6개를 넘기지 않습니다.
- 한도에 걸리거나 연결이 안 되면 `public/data/`에 저장해 둔 답변을 보여 주고, 그렇다고 화면에 알립니다.
- GenRank 데이터 전체를 다시 배포하지 않습니다. 저장소에는 제품 이름과 짧은 문장 하나씩만 둡니다.

## 오류가 나면

이름 찾기는 휴대폰 안에서 하므로, GenRank.com에 문제가 생겨도 후보는 나옵니다. 무슨 일이 있는지는 화면에 그대로 알립니다.

| 비슷한 이름이 없음 | 답이 늦음(4초 넘게) | 연결 실패 | 하루 한도를 넘음 |
| --- | --- | --- | --- |
| ![이름 없음](docs/e1-none.png) | ![늦음](docs/e2-slow.png) | ![연결 실패](docs/e3-offline.png) | ![한도 넘음](docs/e4-quota.png) |

| 상황 | 하는 일 | 코드 |
| --- | --- | --- |
| 이름 없음 | 엉뚱한 제품 대신 다시 적는 방법과 쇼핑 검색을 보여 줌 | `public/app.js`의 `results()` |
| 늦음 | 4초 뒤 알리고, 12초가 지나면 저장해 둔 답변으로 바꿈 | `public/app.js`의 `patient()`, `api()` |
| 연결 실패 | 저장해 둔 답변과 "다시 시도" 단추 | `public/app.js`의 `NOTES` |
| 1분 한도 | 잠시 뒤 저절로 한 번 더 물어봄 | `public/app.js`의 `explain()` |
| 하루 한도 | 저장해 둔 답변과 다시 되는 때를 알림 | `api/_genrank.js`의 `fail()`, `public/app.js`의 `NOTES` |

## 휴대폰에서 확인한 것

2027-01-01에 위의 화면 12개를 여섯 크기(320×568, 360×740, 390×844, 430×932, 768×1024, 1280×800)와 글자 150%(320×568, 390×844)에서 쟀습니다. `node scripts/check.mjs`로 다시 잴 수 있습니다.

| 확인한 것 | 결과 |
| --- | --- |
| 옆으로 넘치거나 잘린 단추 | 없음 |
| 가장 작은 누르는 곳 | 44px |
| 가장 낮은 글자 대비 | 5.1 : 1 |
| 글자를 150%로 키웠을 때 | 단추가 모두 보임 |
| 320×568 첫 화면 | 스크롤 없이 입력칸까지 보임 |

캡처와 측정은 API 응답을 흉내 내서 했습니다. 화면에 나온 AI 문장은 저장해 둔 실제 GenRank.com 답변입니다.

## 얼마나 잘 찾나요

한글 제품 100개를 무작위로 뽑아 "앞 두 글자 + 뭐시기 + 마지막 낱말"로 찾았습니다. **92개가 첫 번째 후보**였고, 100개 모두 후보 3개 안에 들었습니다(2027-01-01, 이름 671개 기준). `npm test`로 다시 해 볼 수 있습니다. 이름이 늘면 숫자가 달라집니다.

## 내 컴퓨터에서 돌려 보기

Node.js 20 이상이 필요합니다. 패키지는 공유 그림을 그리는 `@vercel/og` 하나만 씁니다.

```bash
npm install
GENRANK_API_KEY=내_키 npm run dev
```

키가 없어도 저장해 둔 데이터로 돌아갑니다. 시험은 `npm test`입니다.

## 인터넷에 올리기

1. Vercel에서 이 저장소를 가져옵니다. 설정은 `vercel.json`에 있습니다.
2. Vercel의 Environment Variables에 `GENRANK_API_KEY`를 넣고 다시 배포합니다.
3. GitHub 저장소의 Settings → Secrets and variables → Actions에도 같은 이름으로 키를 넣습니다.
4. Actions 탭에서 "제품 이름 모으기"를 한 번 실행합니다. 하루 한도에 닿으면 저장하고 멈추며, 다음 날 이어서 모읍니다.

## AI 도구 사용

기획, 코드, 그림, 문구, 시험을 AI 도구 Claude(Claude Code)와 함께 만들었습니다. 소개 영상의 목소리는 음성 합성 모델 Supertonic 3로 만들었습니다. 앱이 돌아갈 때는 외부 AI를 따로 부르지 않습니다.

## 글꼴

도현체(Do Hyeon)와 Pretendard를 필요한 글자만 남겨 씁니다. 공유 그림에는 `assets/dohyeon.ttf`를 씁니다. 둘 다 SIL Open Font License이고, 전문은 [`public/fonts/OFL.txt`](public/fonts/OFL.txt)에 있습니다.
