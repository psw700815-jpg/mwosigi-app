// 저장해 둔 이름과 설명을 서버에서 읽는다. 공유 링크와 묶음 주소를 그릴 때 쓴다.
import { readFileSync } from 'node:fs';
import { find, prepare } from '../public/match.js';
import { bundles } from '../public/bundle.js';

const data = JSON.parse(readFileSync(new URL('../public/data/names.json', import.meta.url), 'utf8'));
const quotes = JSON.parse(readFileSync(new URL('../public/data/quotes.json', import.meta.url), 'utf8'));
export const items = prepare(data.items.map(([id, name, slug, c, , , alias]) => ({ id, name, slug, alias, catName: data.cats[c]?.[1] || '', quote: quotes[id] })));
export const week = data.week;
export const groups = bundles(items);

const byToken = new Map(items.map((x) => [x.id.slice(0, 8), x]));
/** 주소에 적힌 번호로 제품을 찾는다. 우리가 아는 이름만 돌려주므로, 남이 만든 글자가 그림이나 제목에 들어가지 않는다. */
export const known = (tokens) => [...new Set(tokens)].slice(0, 8).map((t) => byToken.get(t)).filter(Boolean);
/** 적은 말이 정말 그 후보들을 가리킬 때만 제목에 쓴다. */
export const honest = (q, list) => { const s = (q || '').normalize('NFC').trim().slice(0, 40); return s && list.length && find(s, list, list.length).length === list.length ? s : ''; };
export const group = (slug) => groups.find((g) => g.slug === (slug || '').normalize('NFC'));
export const josa = (t, a, b) => { const c = t.charCodeAt(t.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; };
