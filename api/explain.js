// GET /api/explain?c=<이름 id>~<분야>~<질문>&c=...   (최대 5개)
// 후보가 나온 AI 답변을 GenRank에서 가져와, 그 이름을 설명한 문장을 한 줄씩 돌려준다.
//   1) 질문을 모르면  GET /categories/{분야}/questions   (1회)
//   2)              GET /questions/results?slugs=...   (질문 하나에 1회)
// 한 번 찾을 때 하루 한도에서 많아야 7회를 쓴다: 분야 1 + 질문 6.
import { genrank, results, send, query, fail } from './_genrank.js';
import { quotesFrom } from '../lib/quote.js';

const MOST = 6; // 한 번에 부르는 질문 수
const ID = /^[0-9a-f-]{36}$/, KEY = /^[a-z0-9-]{0,80}$/, SLUG = /^[\p{L}\p{N}_-]{0,160}$/u;

export default async function handler(req, res) {
  const picks = query(req).getAll('c').slice(0, 5).map((c) => c.split('~'))
    .filter(([id, cat = '', slug = '']) => ID.test(id) && KEY.test(cat) && SLUG.test(slug));
  if (!picks.length) return send(res, 400, { live: false, code: 'BAD_REQUEST' });
  try {
    const slugs = new Set(picks.map((p) => p[2]).filter(Boolean));
    for (const cat of [...new Set(picks.filter((p) => !p[2] && p[1]).map((p) => p[1]))].slice(0, slugs.size ? 0 : 1)) { // 한도를 아끼려고, 아는 질문이 하나도 없을 때만 분야 하나를 찾아본다
      const { questions = [] } = await genrank(`/categories/${cat}/questions`, { limit: MOST }, 24);
      questions.slice(0, MOST).forEach((x) => slugs.add(x.slug));
    }
    const out = {};
    let week = '';
    if (slugs.size) {
      const wanted = new Set(picks.map((p) => p[0]));
      for (const r of await results([...slugs].slice(0, MOST))) {
        week = r.week_start > week ? r.week_start : week;
        for (const [id, list] of Object.entries(quotesFrom(r, wanted)))
          (out[id] ||= []).push(...list.map((x) => ({ ...x, q: r.question.text, slug: r.question.slug })));
      }
    }
    for (const id in out) out[id] = out[id].sort((a, b) => a.text.length - b.text.length).slice(0, 6); // 고르는 일은 화면에서 한다(public/pick.js)
    send(res, 200, { live: true, week, quotes: out, source: 'GenRank.com' }, 86400); // 답변은 일주일에 한 번 바뀐다
  } catch (e) { fail(res, e); }
}
