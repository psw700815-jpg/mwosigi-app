import test from 'node:test';
import assert from 'node:assert/strict';
import { differ, choose } from '../public/pick.js';

const show = (names) => differ(names).map((m, i) => [...names[i]].map((c, n) => (m.has(n) ? c : /\s/.test(c) ? ' ' : '')).join('').replace(/\s+/g, ' ').trim());

test('서로 다른 글자만 표시한다', () => assert.deepEqual(
  show(['일리윤 세라마이드 아토 크림', '일리윤 세라마이드 아토 집중 크림', '일리윤 히알루론 모이스춰 수분크림']),
  ['세라마이드 아토', '세라마이드 아토 집중', '히알루론 모이스춰 수분']));
test('둘이면 다른 낱말만 남는다', () => assert.deepEqual(show(['일리윤 세라마이드 아토 크림', '일리윤 세라마이드 아토 집중 크림']), ['', '집중']));
test('이름 순서가 달라도 같은 낱말은 뺀다', () => assert.deepEqual(show(['신라면 툼바', '신라면 골드', '농심 신라면']), ['툼바', '골드', '농심']));
test('모델 번호는 중간에서 끊지 않는다', () => assert.deepEqual(show(['다이슨 V15 디텍트', '다이슨 V12 디텍트']), ['V15', 'V12']));
test('겹치는 곳이 없거나 하나뿐이면 표시하지 않는다', () => { assert.deepEqual(show(['새우깡', '포카칩 오리지널']), ['', '']); assert.deepEqual(show(['새우깡']), ['']); });
test('칭찬보다 특징이 있고, 앞 후보와 겹치지 않는 설명을 고른다', () => {
  const r = choose([[{ text: '대용량이라 가성비가 좋습니다.' }, { text: '온몸과 얼굴에 바를 수 있습니다.' }], [{ text: '온몸과 얼굴에 바르기 좋습니다.' }, { text: '젤 제형이라 산뜻합니다.' }], []]);
  assert.deepEqual(r.map((x) => x?.text), ['온몸과 얼굴에 바를 수 있습니다.', '젤 제형이라 산뜻합니다.', undefined]);
});
