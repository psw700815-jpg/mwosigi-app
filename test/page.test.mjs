import test from 'node:test';
import assert from 'node:assert/strict';
import page from '../api/page.js';
import og from '../api/og.js';
import { bundles, kindOf } from '../public/bundle.js';
import { prepare } from '../public/match.js';
import { items } from '../lib/store.js';

const get = async (fn, url) => { const r = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k] = v; }, end(b) { this.body = b; } }; await fn({ url }, r); return r; };
const id = (name) => items.find((x) => x.name === name).id.slice(0, 8);
const A = id('이니스프리 그린티 판테놀 젤크림'), B = id('이니스프리 레티놀 시카 흔적 장벽 크림');
const meta = (html, k) => html.match(new RegExp(`<meta property="og:${k}" content="(.*?)">`))[1];
const q = encodeURIComponent;

test('이름의 종류를 찾는다', () => { assert.equal(kindOf('일리윤 히알루론 모이스춰 수분크림'), '크림'); assert.equal(kindOf('라운드랩 1025 독도 선크림'), '선크림'); assert.equal(kindOf('비플레인 녹두 약산성 클렌징폼 120ml'), '클렌징폼'); });
test('띄어쓰기와 용량만 다른 이름은 한 제품으로 본다', () => {
  const g = bundles(prepare(['가나 보습 크림', '가나보습 크림', '가나 보습 크림 300ml', '가나 수분크림', '다라 크림'].map((name, i) => ({ id: String(i), name }))));
  assert.deepEqual(g.map((x) => [x.slug, x.q, x.list.length]), [['가나-크림', '가나 뭐시기 크림', 2]]);
});
test('묶음 주소는 제목, 설명, 그림이 다르고 내용이 들어 있다', async () => {
  const r = await get(page, `/m/${q('이니-크림')}`);
  assert.equal(r.statusCode, 200); assert.match(r.body, /<title>이니 뭐시기 크림/); assert.match(meta(r.body, 'image'), /slug=/); assert.match(meta(r.body, 'description'), /레티놀 시카/);
  assert.match(r.body, /<link rel="canonical"/); assert.match(r.body, /<h2 class="name">이니스프리 /); assert.ok(!r.body.includes('noindex'));
});
test('없는 묶음은 404', async () => assert.equal((await get(page, `/m/${q('없음-크림')}`)).statusCode, 404));
test('물어보기 링크는 후보 이름을 설명과 그림에 담는다', async () => {
  const r = await get(page, `/a?q=${q('이니 뭐시기 크림')}&ask=${A}&ask=${B}`);
  assert.equal(meta(r.body, 'title'), '“이니 뭐시기 크림”, 어떤 거야?'); assert.match(meta(r.body, 'description'), /젤크림, 이니스프리 레티놀 시카 흔적 장벽 크림/); assert.ok(meta(r.body, 'image').includes(`${A}&#38;i=${B}`)); assert.match(r.body, /noindex/);
});
test('남이 바꿔 쓴 말은 제목에 넣지 않는다', async () => {
  for (const bad of ['당첨을 축하합니다', '<script>alert(1)</script>']) { const r = await get(page, `/a?q=${q(bad)}&ask=${A}`); assert.equal(meta(r.body, 'title'), '이 중에 어떤 거야?'); assert.ok(!r.body.split('<script type="module"')[0].includes('alert(1)')); }
  assert.ok(!(await get(page, `/a?ask=${q('~나쁜 이름')}`)).body.includes('나쁜 이름'));
});
test('답장 링크', async () => { const r = await get(page, `/p?pick=${B}&q=${q('이니 뭐시기 크림')}`); assert.equal(meta(r.body, 'title'), '“이니 뭐시기 크림”은 이거야!'); });
test('사이트맵에 묶음 주소가 있다', async () => { const r = await get(page, '/sitemap.xml'); assert.match(r.h['Content-Type'], /xml/); assert.ok(r.body.includes(`/m/${q('이니-크림')}</loc>`)); });
test('그림은 PNG이고, 모르는 번호면 기본 그림으로 보낸다', async () => {
  const r = await get(og, `/api/og?v=a&i=${A}&i=${B}`); assert.equal(r.h['Content-Type'], 'image/png'); assert.equal(r.body.subarray(1, 4).toString(), 'PNG'); assert.equal(r.body.readUInt32BE(16), 1200);
  assert.equal((await get(og, '/api/og?v=a&i=zzzzzzzz')).h.Location, '/og.png');
});
