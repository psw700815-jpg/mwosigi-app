import test from 'node:test';
import assert from 'node:assert/strict';
import { pickQuote } from '../lib/quote.js';

test('제목 아래 줄의 설명을 고른다', () => assert.equal(pickQuote('* **가나 폼**\n  * **특징:** 자극 없이 순하게 씻어 줍니다. 또 씁니다.', '가나 폼'), '자극 없이 순하게 씻어 줍니다.'));
test('표의 옆 칸을 고른다', () => assert.equal(pickQuote('| 로션 | 가나 로션 | 발림성이 부드럽고 촉촉합니다. |', '가나 로션'), '발림성이 부드럽고 촉촉합니다.'));
test('가격 문장은 쓰지 않는다', () => assert.equal(pickQuote('가나 밤은 최저가 3,780원으로 저렴합니다.\n다라 랭킹은 믿을 만한 자료라고 합니다.', '가나 밤'), ''));
test('다른 제품과 섞인 문장은 쓰지 않는다', () => assert.equal(pickQuote('가나 크림은 다라 토너와 함께 쓰기 좋은 제품입니다.', '가나 크림', ['가나 크림', '다라 토너']), ''));
test('목록이 끝난 뒤의 글은 설명으로 쓰지 않는다', () => assert.equal(pickQuote('- 다라 칩\n- **가나깡**\n\n처음 채워 넣는다면 달달한 과자와 짭짤한 과자 조합을 추천해요.', '가나깡'), ''));
test('제목, 상품 링크, 설명 순서로 쓴 답변도 읽는다', () => assert.equal(pickQuote('#### 가나 보습크림\n- [가나 보습크림 밀키 300g](https://x.kr)\n\n**300g**으로 얼굴과 몸에 모두 쓸 수 있는 크림이에요.', '가나 보습크림 밀키'), '300g으로 얼굴과 몸에 모두 쓸 수 있는 크림이에요.'));
test('이름이 주어가 아니면 쓰지 않는다', () => assert.equal(pickQuote('올리브영 등에서 수년째 상위권인 세럼입니다.', '올리브영'), ''));
