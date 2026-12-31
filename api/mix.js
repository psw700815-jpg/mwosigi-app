// GET /api/mix   대충 부탁하면 섞이는 제품이 몇 개인지 GenRank의 답변에서 센다.
//   GET /questions/results?slugs=...  한 번만 부르고, 하루 동안 저장해 둔 값을 돌려준다.
import { genrank, send, fail } from './_genrank.js';
import { ASK, count, warned } from '../lib/mix.js';

export default async function handler(req, res) {
  try {
    const { results = [] } = await genrank('/questions/results', { slugs: Object.values(ASK).flat().join(',') }, 24);
    const out = {};
    for (const [kind, slugs] of Object.entries(ASK)) {
      const mine = results.filter((r) => slugs.includes(r.question?.slug)), answers = mine.flatMap((r) => (r.responses || []).filter((x) => x.response_text));
      out[kind] = { ...count(mine.flatMap((r) => [...(r.entities || []), ...(r.responses || []).flatMap((x) => x.entities || [])]).map((e) => e.name || ''), kind),
        asked: mine.map((r) => ({ slug: r.question.slug, text: r.question.text, week: r.week_start })), answers: answers.length, warned: answers.flatMap((x) => { const w = warned(x.response_text); return w.length ? [w] : []; }) };
    }
    send(res, 200, { live: true, week: results.map((r) => r.week_start).sort().at(-1) || '', kinds: out, source: 'GenRank.com' }, 86400);
  } catch (e) { fail(res, e); }
}
