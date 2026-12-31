// GenRank.com API v2를 부르는 곳. 키는 서버의 환경 변수에만 있고 브라우저로 나가지 않는다.
const BASE = process.env.GENRANK_BASE || 'https://www.genrank.com/api/v2';
const cache = new Map();

export class GenRankError extends Error {
  constructor(status, code, wait) { super(code); this.status = status; this.code = code; this.wait = wait; }
}

/** GET https://www.genrank.com/api/v2{path}?language=ko&... */
export async function genrank(path, params = {}, hours = 6) {
  const key = process.env.GENRANK_API_KEY;
  const url = `${BASE}${path}?${new URLSearchParams({ language: 'ko', ...params })}`;
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < hours * 36e5) return hit.data;
  if (!key) throw new GenRankError(503, 'NO_KEY');
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new GenRankError(res.status, body.code || 'HTTP_ERROR', body.retry_after_seconds);
    if (cache.size > 300) cache.delete(cache.keys().next().value);
    cache.set(url, { at: Date.now(), data: body });
    return body;
  } catch (e) {
    if (hit) return hit.data; // 새 답을 못 받으면 조금 지난 답이라도 쓴다.
    throw e instanceof GenRankError ? e : new GenRankError(504, e.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK');
  }
}

/** 질문들의 답변. GenRank는 질문 수만큼 하루 한도에서 빼므로, 질문마다 따로 기억해 두고 없는 것만 부른다. */
const answers = new Map();
export async function results(slugs, hours = 24) {
  const fresh = (s) => answers.has(s) && Date.now() - answers.get(s).at < hours * 36e5;
  const need = slugs.filter((s) => !fresh(s));
  if (need.length) {
    try {
      const { results: got = [] } = await genrank('/questions/results', { slugs: need.join(',') }, hours);
      if (answers.size > 200) answers.clear();
      for (const r of got) answers.set(r.question.slug, { at: Date.now(), r });
    } catch (e) { if (!slugs.some((s) => answers.has(s))) throw e; }
  }
  return slugs.filter((s) => answers.has(s)).map((s) => answers.get(s).r);
}

export function send(res, status, body, seconds = 0) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', seconds ? `public, max-age=300, s-maxage=${seconds}, stale-while-revalidate=86400` : 'no-store');
  res.end(JSON.stringify(body));
}
export const query = (req) => new URL(req.url, 'http://x').searchParams;
export const fail = (res, e) => send(res, e.status === 429 ? 429 : e.status === 503 ? 503 : 502, { live: false, code: e.code || 'ERROR', ...(e.wait ? { wait: e.wait } : {}) });
