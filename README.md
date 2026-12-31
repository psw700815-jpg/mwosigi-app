# 뭐시기 찾기

써 보기: https://mwosigi.vercel.app

어설프게 기억한 이름을 넣으면 진짜 제품 이름을 찾아 주는 웹앱입니다.

`일리 뭐시기 크림` → **일리윤 세라마이드 아토 크림**

- 누가 쓰나요: 가족에게 물건을 부탁받고 매장에 왔는데 이름이 가물가물한 사람
- 언제 쓰나요: 진열대 앞에서, 계산하기 전에
- 출처: [GenRank.com](https://www.genrank.com/ko-kr)

## 무엇을 하나요

1. **어설픈 이름 찾기.** "뭐시기", "그거" 같은 말은 빼고, 남은 글자를 자음과 모음으로 풀어 비슷한 이름을 최대 3개 찾습니다. ㅐ와 ㅔ, ㅂ과 ㅍ처럼 헷갈리기 쉬운 글자는 절반만 틀린 것으로 봅니다.
2. **AI 설명 한 줄.** AI가 그 제품을 설명한 문장을 GenRank의 AI 답변에서 그대로 옮기고 원본 링크를 붙입니다. 가격이 들어 있거나 다른 제품과 섞인 문장은 쓰지 않습니다.
3. **부탁한 사람에게 물어보기.** 후보를 링크로 보내면, 받는 사람은 눌러서 고르기만 하면 됩니다. 로그인도 데이터베이스도 없습니다.
4. **못 찾으면 못 찾았다고 말하기.** 많이 다른 이름은 보여 주지 않고 쇼핑 검색으로 연결합니다.

## GenRank API를 부르는 곳

앱을 쓸 때마다 서버가 GenRank API v2를 부릅니다. 코드는 [`api/`](api/)에 있습니다.

| 언제 | 우리 주소 | GenRank API | 파일 |
| --- | --- | --- | --- |
| 이름을 찾을 때 | `/api/search` | `GET /entities/search` | [`api/search.js`](api/search.js) |
| 후보를 보여 줄 때 | `/api/explain` | `GET /categories/{key}/questions`, `GET /questions/results` | [`api/explain.js`](api/explain.js) |
| 하루 한 번 이름을 모을 때 | GitHub Actions | `GET /categories`, `/runs`, `/categories/{key}/rankings`, `/categories/{key}/questions`, `/questions/results` | [`scripts/collect.mjs`](scripts/collect.mjs) |

- API 키는 서버의 환경 변수 `GENRANK_API_KEY`에만 있습니다. 화면과 저장소에는 없습니다.
- 같은 요청은 6~24시간 저장해 두고 다시 씁니다.
- 한도에 걸리거나 연결이 안 되면 `public/data/`에 저장해 둔 답변을 보여 주고, 그렇다고 화면에 알립니다.
- GenRank 데이터 전체를 다시 배포하지 않습니다. 저장소에는 제품 이름과 짧은 문장 하나씩만 둡니다.

## 얼마나 잘 찾나요

한글 제품 100개를 무작위로 뽑아 "앞 두 글자 + 뭐시기 + 마지막 낱말"로 찾았습니다. **91개가 첫 번째 후보**였고, 100개 모두 후보 3개 안에 들었습니다(2026-12-31, 이름 670개 기준). `npm test`로 다시 해 볼 수 있습니다. 이름이 늘면 숫자가 달라집니다.

## 내 컴퓨터에서 돌려 보기

Node.js 20 이상이 필요하고, 따로 설치할 패키지는 없습니다.

```bash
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

도현체(Do Hyeon)와 Pretendard를 필요한 글자만 남겨 씁니다. 둘 다 SIL Open Font License이고, 전문은 [`public/fonts/OFL.txt`](public/fonts/OFL.txt)에 있습니다.
