// GenRank API에서 제품 이름과 짧은 설명 문장을 모아 public/data/에 저장한다.
// 하루 한도에 닿으면 거기까지 저장하고 멈춘다. 다음에 돌리면 이어서 모은다.
import { readFile, writeFile } from 'node:fs/promises';
import { aliasOf } from '../lib/alias.js';
import { quotesFrom } from '../lib/quote.js';
import { choose } from '../public/pick.js';

const BASE = process.env.GENRANK_BASE || 'https://www.genrank.com/api/v2';
const KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY가 없어요. 환경 변수로 넣어 주세요.'); process.exit(1); }
const at = (f) => new URL(`../public/data/${f}`, import.meta.url);
const load = async (f, d) => { try { return JSON.parse(await readFile(at(f), 'utf8')); } catch { return d; } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = { calls: 0, skipped: 0 };
let gap = Number(process.env.GAP_MS || 6500), stop = '';

async function get(path, params = {}) {
  for (let i = 0; i < 4 && !stop; i++) {
    if (log.calls) await wait(gap);
    log.calls++;
    const res = await fetch(`${BASE}${path}?${new URLSearchParams({ language: 'ko', ...params })}`, { headers: { Authorization: `Bearer ${KEY}` }, redirect: 'error', signal: AbortSignal.timeout(30000) });
    const perMin = Number(res.headers.get('x-ratelimit-limit'));
    if (perMin > 0 && !process.env.GAP_MS) gap = Math.ceil(61000 / perMin);
    const left = res.headers.get('x-quota-remaining');
    const keep = Math.max(40, (Number(res.headers.get('x-quota-limit')) || 0) * 0.4); // 사이트가 쓸 몫은 남긴다.
    if (left !== null && Number(left) <= keep) stop = '사이트가 쓸 한도를 남기고 멈췄어요';
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
    if (res.status === 429 && body.code !== 'QUOTA_EXCEEDED') { await wait(Math.min(90, body.retry_after_seconds || 20) * 1000); continue; }
    if (body.code === 'QUOTA_EXCEEDED') { stop = '한도를 다 썼어요'; return null; }
    if (res.status === 401 || res.status === 403) { console.error('키를 확인해 주세요:', body.code || res.status); process.exit(1); }
    if (res.status >= 500 && i < 3) { await wait(3000); continue; }
    log.skipped++; return null;
  }
  return null;
}

const old = await load('names.json', { cats: [], items: [] });
const quotes = await load('quotes.json', {});
const done = await load('progress.json', {});
const items = new Map(old.items.map(([id, name, slug, cat, rank, q, alias]) => [id, { id, name, slug, cat: old.cats[cat]?.[0], rank, q, alias }]));
const cats = new Map(old.cats);
const merged = new Set(old.items.flatMap((x) => (x[6] || '').split(' / '))); // 다른 이름의 별칭으로 합쳐 둔 이름은 다시 넣지 않는다
const put = (e, cat, rank) => {
  if (!items.has(e.id) && merged.has(e.name)) return;
  const now = items.get(e.id);
  if (!now) items.set(e.id, { id: e.id, name: e.name, slug: e.slug, cat, rank, q: '' });
  else if (!now.rank || rank < now.rank) Object.assign(now, { cat, rank });
};

const all = await get('/categories', { limit: 1000 });
const list = (all?.categories || []).filter((c) => c.key.startsWith('products-')).sort((a, b) => b.level - a.level || b.brands - a.brands);
for (const c of list) { cats.set(c.key, c.name_ko); (c.leaders || []).forEach((e, i) => put(e, c.key, i + 1)); }
const week = all?.meta?.week_start || (await get('/runs', { weeks: 1 }))?.runs?.[0]?.week_start || new Date().toISOString().slice(0, 10);

for (const c of list) {
  if (stop) break;
  if (done[c.key] === week) continue;
  const r = await get(`/categories/${c.key}/rankings`, { limit: 100 });
  r?.rankings?.forEach((e) => put(e, c.key, e.rank));
  const qs = await get(`/categories/${c.key}/questions`, { limit: 50 });
  const slugs = (qs?.questions || []).map((q) => q.slug).slice(0, 50);
  const many = slugs.length ? await get('/questions/results', { slugs: slugs.join(',') }) : null;
  for (const one of many?.results || []) {
    const cat = one.question.categories?.find((k) => cats.has(k)) || c.key;
    for (const [id, found] of Object.entries(quotesFrom(one))) {
      const best = choose([found])[0];
      quotes[id] = { ...best, q: one.question.text, slug: one.question.slug, week: one.week_start };
      if (items.has(id)) items.get(id).q = one.question.slug;
    }
    for (const e of one.entities || []) if (!items.has(e.id)) { put(e, cat, 0); if (items.has(e.id)) items.get(e.id).q = one.question.slug; }
  }
  if (r && !stop) done[c.key] = week;
}

const keys = [...cats.keys()];
const rows = [...items.values()].sort((a, b) => a.name.localeCompare(b.name, 'ko')).map((x) => [x.id, x.name, x.slug, keys.indexOf(x.cat), x.rank || 0, x.q || '', x.alias || aliasOf(x.name)]);
const keep = Object.fromEntries(Object.entries(quotes).filter(([id]) => items.has(id)));
const lines = (a) => '[\n' + a.map((r) => JSON.stringify(r)).join(',\n') + '\n]';
await writeFile(at('names.json'), `{"week":${JSON.stringify(week)},"source":"GenRank.com","cats":${JSON.stringify([...cats])},"items":${lines(rows)}}\n`);
await writeFile(at('quotes.json'), JSON.stringify(keep, null, 1) + '\n');
await writeFile(at('progress.json'), JSON.stringify(done, null, 1) + '\n');
console.log(`이름 ${rows.length}개, 설명 ${Object.keys(keep).length}개, 분야 ${Object.keys(done).length}/${list.length}개 완료. API ${log.calls}번, 건너뜀 ${log.skipped}번.${stop ? ` ${stop}. 내일 이어서 돌리면 돼요.` : ''}`);
