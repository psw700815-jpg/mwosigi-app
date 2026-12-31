// GET /api/mix   앞 두 글자만 말하면 섞이는 크림이 몇 개인지, 어떤 이름을 셌는지 돌려준다.
//   GET /questions/results?slugs=...  한 번만 부르고, 하루 동안 저장해 둔 값을 돌려준다.
import { genrank, send, fail } from './_genrank.js';
import { ASK, count, read } from '../lib/mix.js';
import { quotesFrom } from '../lib/quote.js';

export default async function handler(req, res) {
  try {
    const { results = [] } = await genrank('/questions/results', { slugs: ASK.join(',') }, 24);
    const answers = results.flatMap((r) => (r.responses || []).filter((x) => x.response_text));
    // results[].entities에는 최근 4주 이름이 모두 들어 있다. 이번 주 답변 글에 나온 이름만 센다.
    const names = answers.flatMap((x) => x.entities || []).map((e) => e.name || '');
    const said = results.map((r) => quotesFrom(r)), look = [...new Map(answers.flatMap((x) => x.entities || []).filter((e) => read(e.name)).map((e) => [e.id, e])).values()].map((e) => [e.id, e.name, e.slug, results.filter((r, i) => said[i][e.id]).map((r) => r.question.slug), said.flatMap((q) => q[e.id] || [])]);
    send(res, 200, { live: true, week: results.map((r) => r.week_start).sort().at(-1) || '', ...count(names), answers: answers.length, look: answers.flatMap((x) => { const L = x.response_text.split('\n'); return L.flatMap((l, i) => (/이니스프리|innisfree/i.test(l) ? [L.slice(i, i + 4).join('⏎').slice(0, 700)] : [])); }), ids: look.filter((x) => /^이니/.test(x[1])), all: (({ total, mixed }) => [total, mixed])(count(results.flatMap((r) => r.entities || []).map((e) => e.name || ''))),
      asked: results.map((r) => ({ slug: r.question.slug, text: r.question.text })), source: 'GenRank.com' }, 86400);
  } catch (e) { fail(res, e); }
}
