import test from 'node:test';
import assert from 'node:assert/strict';
import { pickQuote, quotesFrom, saidAs } from '../lib/quote.js';

test('제목 아래 줄의 설명을 고른다', () => assert.equal(pickQuote('* **가나 폼**\n  * **특징:** 자극 없이 순하게 씻어 줍니다. 또 씁니다.', '가나 폼'), '자극 없이 순하게 씻어 줍니다.'));
test('표의 옆 칸을 고른다', () => assert.equal(pickQuote('| 로션 | 가나 로션 | 발림성이 부드럽고 촉촉합니다. |', '가나 로션'), '발림성이 부드럽고 촉촉합니다.'));
test('가격 문장은 쓰지 않는다', () => assert.equal(pickQuote('가나 밤은 최저가 3,780원으로 저렴합니다.\n다라 랭킹은 믿을 만한 자료라고 합니다.', '가나 밤'), ''));
test('다른 제품과 섞인 문장은 쓰지 않는다', () => assert.equal(pickQuote('가나 크림은 다라 토너와 함께 쓰기 좋은 제품입니다.', '가나 크림', ['가나 크림', '다라 토너']), ''));
test('목록이 끝난 뒤의 글은 설명으로 쓰지 않는다', () => assert.equal(pickQuote('- 다라 칩\n- **가나깡**\n\n처음 채워 넣는다면 달달한 과자와 짭짤한 과자 조합을 추천해요.', '가나깡'), ''));
test('제목, 상품 링크, 설명 순서로 쓴 답변도 읽는다', () => assert.equal(pickQuote('#### 가나 보습크림\n- [가나 보습크림 밀키 300g](https://x.kr)\n\n**300g**으로 얼굴과 몸에 모두 쓸 수 있는 크림이에요.', '가나 보습크림 밀키'), '300g으로 얼굴과 몸에 모두 쓸 수 있는 크림이에요.'));
test('이름이 주어가 아니면 쓰지 않는다', () => assert.equal(pickQuote('올리브영 등에서 수년째 상위권인 세럼입니다.', '올리브영'), ''));

test('AI가 이름을 조금 다르게 적어도 같은 제품의 설명을 찾는다', () => {
  const t = '### 이니스프리 레티놀 시카 모공 흔적 크림\n- [구매](https://x.y)\n\n**모공과 각질 관리**를 함께 신경 쓰고 싶다면 이 제품이 잘 맞아요.';
  assert.equal(saidAs(t, '이니스프리 레티놀 시카 흔적 장벽 크림'), '이니스프리 레티놀 시카 모공 흔적 크림');
  const r = quotesFrom({ models: [], entities: [], responses: [{ model_id: 'gpt', response_text: t, entities: [{ id: 'a', name: '이니스프리 레티놀 시카 흔적 장벽 크림' }] }] });
  assert.equal(r.a[0].text, '모공과 각질 관리를 함께 신경 쓰고 싶다면 이 제품이 잘 맞아요.');
  assert.equal(pickQuote('먼저 추천할 제품은 **가나 녹차 크림**이에요. 가볍게 흡수되는 젤 제형의 제품입니다.', '가나 녹차 크림'), '가볍게 흡수되는 젤 제형의 제품입니다.');
});
test('비슷하지만 다른 제품의 설명은 가져오지 않는다', () => {
  assert.equal(saidAs('### 라운드랩 자작나무 수분 선크림\n촉촉해요.', '라운드랩 자작나무 수분 크림'), ''); // 종류가 다르다
  assert.equal(saidAs('### 가나다 더 비타민C 23 세럼\n촉촉해요.', '가나다 더 비타민C 13 세럼'), ''); // 숫자가 다르다
  assert.equal(saidAs('### 키엘 울트라 페이셜 오일프리 젤 크림\n산뜻해요.', '키엘 울트라 페이셜 크림', ['키엘 울트라 페이셜 크림', '키엘 울트라 페이셜 오일프리 젤 크림']), ''); // 그 이름은 따로 있다
});
