// GET /api/mix   대충 부탁하면 섞이는 크림이 몇 개인지 GenRank의 답변에서 센다.
//   GET /questions/results?slugs=...  한 번만 부르고, 하루 동안 저장해 둔 값을 돌려준다.
import { genrank, send, fail } from './_genrank.js';
import { ASK, count } from '../lib/mix.js';

export default async function handler(req, res) {
  try {
    const { results = [] } = await genrank('/questions/results', { slugs: ASK.join(',') }, 24);
    const answers = results.flatMap((r) => (r.responses || []).filter((x) => x.response_text));
    const names = results.flatMap((r) => [...(r.entities || []), ...(r.responses || []).flatMap((x) => x.entities || [])]).map((e) => e.name || '');
    const look = answers.flatMap((x) => x.response_text.split('\n').filter((l) => /이름|명칭|제품명|비슷|유사|헷갈|혼동|착각|구분|동일|다른 제품|라인업|시리즈|버전|리뉴얼|종류|확인/.test(l)).map((l) => l.trim().slice(0, 200)));
    send(res, 200, { live: true, week: results.map((r) => r.week_start).sort().at(-1) || '', ...count(names), answers: answers.length, look,
      asked: results.map((r) => ({ slug: r.question.slug, text: r.question.text })), source: 'GenRank.com' }, 86400);
  } catch (e) { fail(res, e); }
}
