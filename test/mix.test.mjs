import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { count, read } from '../lib/mix.js';

test('앞 두 글자가 같은 크림이 둘 이상이면 섞인다고 센다', () => {
  const r = count(['가나다 녹차 크림', '가나다 쌀 크림', '가나라 꿀 크림', '마바사 녹차 크림']);
  assert.deepEqual([r.total, r.mixed, r.own], [4, 3, 2]); assert.deepEqual(r.groups.map((g) => [g.head, g.names.length]), [['가나', 3]]);
});
test('용량, 띄어쓰기, 다르게 적은 말, 줄여 부른 이름은 하나로 센다', () => {
  assert.equal(count(['일리윤 세라마이드 아토 집중 크림', '일리윤 세라마이드 아토 크림', '일리윤 세라마이드 아토 집중 크림 150ml', '일리윤 세라마이드 아토 집중크림']).total, 1);
  assert.equal(count(['피지오겔 데일리 모이스쳐 테라피 페이셜 크림', '피지오겔 DMT 페이셜 크림 (75ml)']).total, 1);
  assert.equal(count(['가나다 베리어 크림', '가나다 배리어 크림']).total, 1);
});
test('세지 않는 이름', () => {
  for (const n of ['수분 크림', '고보습 크림', '가나다 선크림', '가나다 녹차 핸드크림', '가나다 녹차 크림 + 토너', '가나다 녹차/쌀 크림', '가나다 녹차 세럼', 'Kiehl Cream', '가나다']) assert.equal(read(n), null, n);
});
test('저장해 둔 숫자가 서로 맞고, 화면에 적힌 숫자와 같다', () => {
  const m = JSON.parse(readFileSync(new URL('../public/data/mix.json', import.meta.url))), html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.equal(m.heads.reduce((s, [, n]) => s + n, 0), m.mixed); assert.ok(m.own <= m.mixed && m.mixed < m.total); assert.equal(m.asked.length, 5);
  assert.ok(html.includes(`id="c-total">${m.total}<`) && html.includes(`id="c-mixed">${m.mixed}<`) && html.includes(`${m.answers}편 중 <b>${m.warned}편`));
});
