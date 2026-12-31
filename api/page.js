// 주소마다 제목, 설명, 그림이 다른 페이지. 첫 화면(index.html)의 틀에 내용을 채워 보낸다.
//   /a?q=…&ask=<번호>…   부탁한 사람에게 물어보기      /p?pick=<번호>&q=…   답장과 수첩 한 줄
//   /m/일리-크림          헷갈리는 이름 묶음            /sitemap.xml         검색 엔진에 알릴 주소
import { readFileSync } from 'node:fs';
import { known, honest, group, groups, week, josa } from '../lib/store.js';
import { differ } from '../public/pick.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'mwosigi.vercel.app'}`, GR = 'https://www.genrank.com/ko-kr';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const names = (list) => list.slice(0, 3).map((x) => x.name).join(', ') + (list.length > 3 ? ` 외 ${list.length - 3}개` : '');
const image = (list, v) => `${SITE}/api/og?v=${v}${list.map((x) => `&i=${x.id.slice(0, 8)}`).join('')}`;

function tags(list) {
  const marks = differ(list.map((x) => x.name));
  return `<ul class="tags" style="--c:${Math.min(3, list.length)}">${list.map((x, i) => `<li class="tag"><h2 class="name">${[...x.name].map((c, n) => (marks[i].has(n) ? `<mark>${esc(c)}</mark>` : esc(c))).join('').replaceAll('</mark><mark>', '')}</h2>
  ${x.quote ? `<blockquote>“${esc(x.quote.text)}” <cite>${esc(x.quote.ai)}의 답변</cite></blockquote>` : ''}<div class="foot"><a class="src" href="${esc(x.quote ? `${GR}/q/${encodeURIComponent(x.quote.slug)}` : `${GR}/e/${encodeURIComponent(x.slug)}`)}">GenRank.com 원본</a></div></li>`).join('')}</ul>`;
}

function fill({ view, title, h1, lead, desc, path, img, body, index }) {
  const set = (s, re, v) => { if (!re.test(s)) throw new Error(`index.html에 ${re}가 없어요`); return s.replace(re, () => v); };
  let s = html;
  s = set(s, /<meta charset="utf-8">/, `<meta charset="utf-8">\n<base href="/">`);
  s = set(s, /<title>.*?<\/title>/, `<title>${esc(title)}</title>${index ? `\n<link rel="canonical" href="${esc(SITE + path)}">` : '\n<meta name="robots" content="noindex">'}`);
  s = set(s, /<meta name="description" content=".*?">/, `<meta name="description" content="${esc(desc)}">`);
  for (const [k, v] of [['title', title], ['description', desc], ['url', SITE + path], ['image', img]]) s = set(s, new RegExp(`<meta property="og:${k}" content=".*?">`), `<meta property="og:${k}" content="${esc(v)}">`);
  s = set(s, /<body data-view="home">/, `<body data-view="${view}">`);
  s = set(s, /<h1 id="title">.*?<\/h1>/, `<h1 id="title">${esc(h1)}</h1>`);
  s = set(s, /<p id="lead"><\/p>/, `<p id="lead">${esc(lead)}</p>`);
  return set(s, /<main id="view" class="in"><\/main>/, `<main id="view" class="in">${body}</main>`);
}

export default function handler(req, res) {
  const u = new URL(req.url, 'http://x'), p = u.searchParams, at = decodeURIComponent(u.pathname);
  const v = p.get('v') || (at === '/sitemap.xml' ? 'sitemap' : at.split('/')[1]);
  const send = (body, type = 'text/html', status = 200, cache = 3600) => { res.statusCode = status; res.setHeader('Content-Type', `${type}; charset=utf-8`); res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${cache}, stale-while-revalidate=86400`); res.end(body); };
  if (v === 'sitemap') return send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...groups.map((g) => `/m/${encodeURIComponent(g.slug)}`)].map((x) => `<url><loc>${SITE}${x}</loc><lastmod>${week}</lastmod></url>`).join('\n')}\n</urlset>\n`, 'application/xml');

  if (v === 'm') {
    const g = group(p.get('slug') || at.split('/')[2]);
    if (g) return send(fill({ view: 'list', index: true, path: `/m/${encodeURIComponent(g.slug)}`, img: `${SITE}/api/og?v=m&slug=${encodeURIComponent(g.slug)}`,
      title: `${g.q}, 이름이 뭐였더라? ${g.list.length}개가 헷갈려요 | 뭐시기 찾기`, desc: `“${g.q}”${josa(g.q, '은', '는')} ${names(g.list)}. 서로 다른 글자와 AI의 설명을 보고 고르세요. 출처 GenRank.com`,
      h1: `“${g.q}”`, lead: `이렇게 부탁하면 ${g.list.length}개가 헷갈려요. 노란 글자가 서로 달라요.`, body: tags(g.list) }));
    return send(html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">\n<meta name="robots" content="noindex">'), 'text/html', 404, 60);
  }
  const list = known(v === 'p' ? [p.get('pick')] : p.getAll('ask')), q = honest(p.get('q'), list), 
    path = `/${v === 'p' ? 'p' : 'a'}?${new URLSearchParams([...(q ? [['q', q]] : []), ...list.map((x) => [v === 'p' ? 'pick' : 'ask', x.id.slice(0, 8)])])}`; // 우리가 아는 것만으로 다시 쓴 주소
  if (list.length && v === 'p') return send(fill({ view: 'done', path, img: image(list, 'p'), title: q ? `“${q}”${josa(q, '은', '는')} 이거야!` : '이거야!', desc: `${list[0].name}. 눌러서 매장에서 보여 주세요.`, h1: '찾았어요!', lead: '매장에서 이 화면을 보여 주고 물어보세요.', body: `<div class="found"><p class="cat">${esc(list[0].catName)}</p><h2 class="name">${esc(list[0].name)}</h2></div>` }));
  if (list.length) return send(fill({ view: 'ask', path, img: image(list, 'a'), title: q ? `“${q}”, 어떤 거야?` : '이 중에 어떤 거야?', desc: `${names(list)}. 맞는 걸 눌러 주세요.`, h1: '이 중에 어떤 거예요?', lead: '맞는 걸 눌러 주세요.', body: tags(list) }));
  // 저장해 둔 이름이 아니면(GenRank에서 방금 찾은 이름) 기본 제목과 그림으로 보내고, 화면은 앱이 그린다.
  send(html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">\n<meta name="robots" content="noindex">'), 'text/html', 200, 60);
}
