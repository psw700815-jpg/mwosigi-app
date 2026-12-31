// 휴대폰 화면 확인. 화면마다 옆 넘침, 누르는 곳의 크기, 글자 대비, 글자 150%를 재고 docs/에 그림을 남긴다.
// Playwright가 있어야 한다: npx playwright install chromium && node scripts/check.mjs
// API 응답은 흉내 낸다. 문장은 public/data/quotes.json에 저장해 둔 실제 답변이다.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname, out = `${root}docs/`; mkdirSync(out, { recursive: true });
const PORT = 3999, base = `http://localhost:${PORT}/`;
const server = spawn('node', ['scripts/dev.mjs'], { cwd: root, env: { ...process.env, PORT, GENRANK_API_KEY: '' }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));
const quotes = JSON.parse(readFileSync(`${root}public/data/quotes.json`));
const Q = encodeURIComponent('일리 뭐시기 크림');
const ok = (r) => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/search')) return r.fulfill({ json: { live: true, items: [] } });
  const ids = u.searchParams.getAll('c').map((c) => c.split('~')[0]); r.fulfill({ json: { live: true, week: '2026-12-27', quotes: Object.fromEntries(ids.map((i) => [i, quotes[i] ? [quotes[i]] : []])) } }); };
const code = (c, wait) => (r) => (new URL(r.request().url()).pathname.endsWith('/search') ? ok(r) : r.fulfill({ status: 429, json: { live: false, code: c, wait } }));
const list = `?q=${Q}`;
const SCREENS = [
  ['1-home', '', ok, async (p) => p.waitForSelector('body[data-open="3"]')],
  ['2-list', list, ok, async (p) => p.waitForFunction(() => /방금/.test(document.querySelector('#live')?.textContent))],
  ['3-send', list, ok, async (p) => { await p.waitForFunction(() => /방금/.test(document.querySelector('#live')?.textContent)); await p.click('[data-ask]'); }],
  ['4-ask', '', ok, async (p) => { await p.goto(base + list); await p.waitForFunction(() => /방금/.test(document.querySelector('#live')?.textContent)); await p.click('[data-ask]'); await p.click('#peek'); }],
  ['5-done', list, ok, async (p) => { await p.waitForSelector('[data-pick="1"]'); await p.click('[data-pick="1"]'); }],
  ['6-book', '', ok, async (p) => { await p.evaluate(() => localStorage.setItem('book', JSON.stringify([{ name: '일리윤 세라마이드 아토 집중 크림', q: '일리 뭐시기 크림', who: '엄마', at: '12월 31일' }, { name: '비플레인 녹두 약산성 클렌징폼', q: '비풀 녹두 폼', who: '', at: '12월 30일' }]))); await p.reload(); await p.waitForSelector('.mixed'); }],
  ['7-mixed', `m/${encodeURIComponent('일리-크림')}`, ok, async (p) => p.waitForFunction(() => /방금/.test(document.querySelector('#live')?.textContent))],
  ['8-how', '', ok, async (p) => { await p.waitForSelector('body[data-open="3"]'); await p.click('#how'); await p.waitForSelector('.how'); }],
  ['e1-none', `?q=${encodeURIComponent('쿠르릉 뭐시기 빠삐용')}`, ok, async (p) => p.waitForSelector('.empty')],
  ['e2-slow', list, async (r) => { await new Promise((z) => setTimeout(z, 9000)); try { await ok(r); } catch {} }, async (p) => p.waitForSelector('#live.warn', { timeout: 8000 })],
  ['e3-offline', list, (r) => r.abort(), async (p) => p.waitForSelector('#live.warn')],
  ['e4-quota', list, code('QUOTA_EXCEEDED', 13730), async (p) => p.waitForSelector('#live.warn')],
];
const SIZES = [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [1280, 800]];

function measure() {
  const seen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.visibility !== 'hidden' && c.opacity !== '0'; };
  const top = document.querySelector('dialog[open]') || document;
  const taps = [...top.querySelectorAll('a,button,input')].filter(seen).map((e) => [Math.round(Math.min(e.getBoundingClientRect().height, e.getBoundingClientRect().width)), (e.textContent || e.id).trim().slice(0, 18)]);
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { for (; e; e = e.parentElement) { const c = getComputedStyle(e); if (e.classList.contains('rail')) return [74, 74, 74]; const b = rgb(c.backgroundColor); if (b.length === 3 || b[3] > 0.9) return b; } return [255, 255, 255]; };
  let low = [99, ''];
  const walk = document.createTreeWalker(top === document ? document.body : top, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.data.trim() || !seen(e) || (e.closest('script,noscript,svg') || (e.closest('h1') && getComputedStyle(e).clipPath !== 'none'))) continue;
    const a = lum(rgb(getComputedStyle(e).color)), b = lum(back(e)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < low[0]) low = [Math.round(k * 10) / 10, n.data.trim().slice(0, 18)]; }
  const cut = [...top.querySelectorAll('button,a.sub')].filter(seen).filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent.trim().slice(0, 18));
  return { over: document.documentElement.scrollWidth > innerWidth, tap: taps.sort((a, b) => a[0] - b[0])[0], low, cut };
}
const browser = await chromium.launch();
const only = process.env.ONLY?.split(','); // ONLY=1-home,8-how 처럼 몇 화면만 잴 때
const todo = SCREENS.filter(([n]) => !only || only.includes(n)), rows = [];
const run = async ([name, path, api, ready]) => {
  const bad = []; let tap = [999, ''], low = [99, ''];
  await Promise.all([...SIZES.map((z) => [...z, 1]), [320, 568, 1.5], [390, 844, 1.5]].map(async ([w, h, big]) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w === 390 ? 2 : 1 });
    await c.addInitScript(() => Object.defineProperty(navigator, 'share', { value: async () => {} }));
    const p = await c.newPage(); p.on('pageerror', (e) => bad.push(`${w} 오류 ${e.message}`));
    await p.route('**/api/**', api);
    if (big > 1) await p.addInitScript((k) => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${k * 100}%`; }), big);
    await p.goto(base + path); await ready(p); await p.waitForTimeout(500);
    const m = await p.evaluate(measure), at = `${w}×${h}${big > 1 ? ' 글자 150%' : ''}`;
    if (m.over) bad.push(`${at} 옆 넘침`); if (m.cut.length) bad.push(`${at} 잘린 단추: ${m.cut}`);
    if (m.tap[0] < tap[0]) tap = m.tap; if (m.low[0] < low[0]) low = m.low;
    if (w === 390 && big === 1) await p.screenshot({ path: `${out}${name}.png` });
    if (process.env.ALL && (w === 320 || w === 1280)) await p.screenshot({ path: `${process.env.ALL}/${name}-${w}${big > 1 ? 'b' : ''}.png` });
    await c.close();
  }));
  return { name, tap, low, bad };
};
for (let i = 0; i < todo.length; i += 5) rows.push(...await Promise.all(todo.slice(i, i + 5).map(run))); // 한꺼번에 돌리면 느려서 시간이 넘는다
await browser.close(); server.kill();
for (const r of rows) console.log(`${r.name} | 가장 작은 누르는 곳 ${r.tap[0]}px (${r.tap[1]}) | 가장 낮은 대비 ${r.low[0]} (${r.low[1]}) | ${r.bad.length ? r.bad.join(' / ') : '넘침·잘림 없음'}`);
process.exitCode = rows.some((r) => r.bad.length || r.tap[0] < 44 || r.low[0] < 4.5) ? 1 : 0;
