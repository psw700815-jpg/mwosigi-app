import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// 가짜 GenRank 서버로 우리 서버 코드를 시험한다. 진짜 API는 부르지 않는다.
let mode = 'ok'; const seen = [];
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const fake = http.createServer((q, s) => {
  seen.push(q.url); const u = new URL(q.url, 'http://x');
  const out = (c, b) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(b)); };
  if (mode === '429') return out(429, { code: 'RATE_LIMITED', retry_after_seconds: 7 });
  if (u.pathname === '/entities/search') return out(200, { entities: [
    { id: id(1), name: '가나 크림', slug: '가나-크림', aliases: ['GANA', '가나 크림', '가나 보습 크림'], categories: [{ key: 'products-beauty', name_ko: '뷰티' }] },
    { id: id(2), name: '가나 치과', slug: '가나-치과', categories: [{ key: 'services-health', name_ko: '의료' }] }] });
  if (u.pathname.endsWith('/questions')) return out(200, { questions: [{ slug: 'cream-ko' }] });
  if (u.pathname === '/questions/results') return out(200, { results: [{ question: { slug: 'cream-ko', text: '크림 추천해 줘' }, week_start: '2026-12-27',
    models: [{ model_id: 'm', name: 'Claude Haiku' }], entities: [{ id: id(1), name: '가나 크림' }],
    responses: [{ model_id: 'm', response_text: '- **가나 크림**: 바르면 촉촉하고 오래 갑니다.', entities: [{ id: id(1), name: '가나 크림' }] }] }] });
  out(404, { code: 'NOT_FOUND' });
}).listen(0);
await new Promise((r) => fake.on('listening', r));
process.env.GENRANK_BASE = `http://localhost:${fake.address().port}`; process.env.GENRANK_API_KEY = 'secret-key-for-test';
const search = (await import('../api/search.js')).default, explain = (await import('../api/explain.js')).default;
after(() => fake.close());
const call = async (fn, url) => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } }; await fn({ url }, res); assert.ok(!res.body.includes('secret-key'), '키가 새면 안 된다'); return [res.statusCode, JSON.parse(res.body)]; };

test('이름 검색은 제품만 돌려준다', async () => {
  const [s, b] = await call(search, '/api/search?q=' + encodeURIComponent('가나'));
  assert.equal(s, 200); assert.deepEqual(b.items.map((x) => x.name), ['가나 크림']);
  assert.equal(b.items[0].alias, '가나 보습 크림 / GANA'); // 이름과 같은 별칭은 빼고 한글을 앞에
});
test('질문을 몰라도 분야에서 찾아 설명을 가져온다', async () => {
  const [s, b] = await call(explain, `/api/explain?c=${id(1)}~products-beauty~`);
  assert.equal(s, 200); assert.equal(b.week, '2026-12-27'); assert.equal(b.quotes[id(1)][0].text, '바르면 촉촉하고 오래 갑니다.'); assert.equal(b.quotes[id(1)][0].ai, 'Claude');
});
test('한 번 받은 질문은 다시 부르지 않고, 아는 질문이 있으면 분야를 찾지 않는다', async () => {
  const n = seen.length;
  const [s, b] = await call(explain, `/api/explain?c=${id(1)}~products-beauty~cream-ko&c=${id(2)}~products-beauty~`);
  assert.equal(s, 200); assert.equal(b.quotes[id(1)].length, 1); assert.equal(seen.length, n);
});
test('질문은 한 번에 6개까지만 부른다', async () => {
  await call(explain, `/api/explain?${[...'abcde'].map((x) => `c=${id(1)}~products-beauty~q-${x}`).join('&')}`);
  assert.equal(new URL(seen.at(-1), 'http://x').searchParams.get('slugs').split(',').length, 5);
});
test('이상한 요청은 GenRank를 부르지 않고 거절한다', async () => {
  const n = seen.length;
  assert.equal((await call(explain, '/api/explain?c=../../x~a~b'))[0], 400); assert.equal((await call(search, '/api/search?q=a'))[0], 400); assert.equal(seen.length, n);
});
test('한도에 걸리면 429와 이유를 알려 주고, 받아 둔 답은 계속 쓴다', async () => {
  mode = '429';
  assert.deepEqual(await call(search, '/api/search?q=' + encodeURIComponent('다라')), [429, { live: false, code: 'RATE_LIMITED', wait: 7 }]);
  assert.equal((await call(search, '/api/search?q=' + encodeURIComponent('가나')))[0], 200);
});
test('키가 없으면 503', async () => { delete process.env.GENRANK_API_KEY; assert.equal((await call(search, '/api/search?q=' + encodeURIComponent('마바')))[0], 503); });
