// GET /api/search?q=일리  →  GenRank  GET /entities/search?q=일리&language=ko
// 저장해 둔 이름에 없을 때를 위해 GenRank의 전체 이름에서 바로 찾는다.
import { genrank, send, query, fail } from './_genrank.js';

const korean = (s) => /[가-힣]/.test(s);
/** 이름과 똑같은 별칭은 빼고, 한글 별칭을 앞에 둔다. */
const aliases = (e) => (e.aliases || []).filter((a) => typeof a === 'string' && a !== e.name)
  .sort((a, b) => korean(b) - korean(a)).slice(0, 3).join(' / ');

export default async function handler(req, res) {
  const q = (query(req).get('q') || '').normalize('NFC').trim().slice(0, 30);
  if (q.length < 2) return send(res, 400, { live: false, code: 'TOO_SHORT' });
  try {
    const data = await genrank('/entities/search', { q, limit: 20 }, 24);
    const items = (data.entities || []).filter((e) => e?.id && e?.name).map((e) => {
      const cat = (e.categories || []).find((c) => String(c.key).startsWith('products'));
      return { id: e.id, name: e.name, slug: e.slug || '', alias: aliases(e), cat: cat?.key || '', catName: cat?.name_ko || '' };
    }).filter((e) => e.cat); // 제품만. 가게·인물·기관은 뺀다.
    send(res, 200, { live: true, items, source: 'GenRank.com' }, 86400);
  } catch (e) { fail(res, e); }
}
