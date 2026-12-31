import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { find, prepare, clean } from '../public/match.js';

const data = JSON.parse(readFileSync(new URL('../public/data/names.json', import.meta.url)));
const items = prepare(data.items.map((r) => ({ id: r[0], name: r[1], alias: r[6] })));
const top = (q) => find(q, items).map((x) => x.name);

test("'뭐시기' 같은 말을 뺀다", () => {
  assert.deepEqual(clean('일리 뭐시기 크림'), ['일리', '크림']);
  assert.deepEqual(clean('일리뭐시기크림 좀 사 와'), ['일리', '크림']);
  assert.deepEqual(clean('토리 뭐 세럼'), ['토리', '세럼']);
  assert.deepEqual(clean('뭐시기 그거'), []);
});

for (const [q, want] of [
  ['일리 뭐시기 로션', '일리윤 세라마이드 아토 로션'],
  ['토리 뭐 세럼', '토리든 다이브인 저분자 히알루론산 세럼'],
  ['비풀 녹두 폼', '비플레인 녹두 약산성 클렌징폼'],
  ['라로 뭐 시카 밤', '라로슈포제 시카플라스트 밤 B5+'],
  ['닥터 블레 수딩', '닥터지 레드 블레미쉬 클리어 수딩 크림'],
  ['에스트라 아토 크림', 'Aestura Atobarrier 365 Cream'],
  ['에어팟 프로', 'Apple AirPods Pro 3'],
  ['나랑 사이다', '나랑드 사이다 제로'],
]) test(`${q} → ${want}`, () => assert.equal(top(q)[0], want));

test('이니 뭐시기 크림의 후보는 모두 이니스프리다', () => {
  const r = top('이니 뭐시기 크림');
  assert.equal(r.length, 3); assert.ok(r.every((n) => n.startsWith('이니스프리')), r.join());
});
for (const q of ['쿠르릉 뭐시기 빠삐용', '뭐시기', '', 'ㅋㅋㅋㅋㅋㅋ', '뽀로로 뭐 헬리콥터 청소기'])
  test(`없는 이름은 못 찾았다고 한다: "${q}"`, () => assert.deepEqual(top(q), []));

test('기억나는 글자의 위치를 표시한다', () => {
  const r = find('이니 뭐시기 크림', items)[0];
  assert.equal([...r.name].filter((_, i) => r.marks.has(i)).join(''), '이니크림');
});

// 계획서의 100개 시험을 앱의 실제 검색으로 다시 한다.
test('무작위 100개: 앞 두 글자 + 마지막 낱말', () => {
  const pool = items.filter((x) => /^[가-힣]{2,}( [가-힣0-9]+)+ [가-힣]{2,}$/.test(x.name));
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = pool.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).slice(0, 100).map((x) => x[1]);
  let one = 0, three = 0; const miss = [];
  for (const x of pick) {
    const w = x.name.split(' '), r = top(`${w[0].slice(0, 2)} 뭐시기 ${w.at(-1)}`);
    if (r[0] === x.name) one++; else miss.push(`${w[0].slice(0, 2)} 뭐시기 ${w.at(-1)} → ${r[0]} (정답 ${x.name})`);
    if (r.includes(x.name)) three++;
  }
  console.log(`대상 ${pool.length}개 중 ${pick.length}개: 첫 번째 ${one}개, 3개 안 ${three}개\n${miss.join('\n')}`);
  assert.ok(one >= pick.length * 0.85); assert.ok(three >= pick.length * 0.95);
});
