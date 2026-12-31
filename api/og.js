// 카카오톡 같은 대화창에 뜨는 그림. 링크마다 후보 이름을 가격표로 그린다.
// GET /api/og?v=a&i=<번호>&i=…  물어보기   v=p&i=<번호>  답장   v=m&slug=이니-크림  헷갈리는 묶음
import { readFileSync } from 'node:fs';
import { ImageResponse } from '@vercel/og';
import { known, group, josa } from '../lib/store.js';
import { differ } from '../public/pick.js';

const font = readFileSync(new URL('../assets/dohyeon.ttf', import.meta.url));
const Y = '#ffd51e', INK = '#1a1a1a';
const el = (style, ...children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children } });

function words(name, marks, size) {
  let i = 0;
  return el({ flexWrap: 'wrap', justifyContent: 'center', fontSize: size, lineHeight: 1.25 }, ...name.split(' ').map((w) => {
    const parts = [];
    for (const c of w) { const on = marks.has(i++), p = parts.at(-1); if (p && p.on === on) p.t += c; else parts.push({ on, t: c }); }
    i++;
    return el({ margin: '0 7px' }, ...parts.map((p) => el(p.on ? { background: Y } : {}, p.t)));
  }));
}
const tag = (it, marks, size) => el({ flexDirection: 'column', flex: 1, margin: '0 11px', background: '#fff', border: `5px solid ${INK}`, borderRadius: 12, overflow: 'hidden' },
  el({ height: 26, background: Y, borderBottom: `5px solid ${INK}` }), el({ flex: 1, alignItems: 'center', justifyContent: 'center', padding: '10px 8px' }, words(it.name, marks, size)));

export default async function handler(req, res) {
  const p = new URL(req.url, 'http://x').searchParams, v = p.get('v'), g = v === 'm' ? group(p.get('slug')) : null;
  const list = g ? g.list : known(p.getAll('i'));
  if (!list.length) { res.statusCode = 302; res.setHeader('Location', '/og.png'); return res.end(); }
  const three = list.slice(0, 3), marks = differ(three.map((x) => x.name)), more = list.length - three.length;
  const head = g ? `“${g.q}”${josa(g.q, '은', '는')} ${list.length}개예요` : v === 'p' ? '이거야!' : '이 중에 어떤 거야?';
  const image = new ImageResponse(el({ width: '100%', height: '100%', flexDirection: 'column', background: Y, color: INK, fontFamily: 'Tag' },
    el({ flexDirection: 'column', padding: '40px 60px 0' }, el({ fontSize: 40 }, '뭐시기 찾기'), el({ fontSize: head.length > 18 ? 76 : 92, marginTop: 18 }, head)),
    el({ flexDirection: 'column', flex: 1, marginTop: 34, background: '#333', padding: '34px 49px 20px' },
      el({ flex: 1 }, ...three.map((x, i) => tag(x, marks[i], three.length === 1 ? 78 : three.length === 2 ? 54 : 44))),
      el({ justifyContent: 'space-between', color: '#fff', fontSize: 28, padding: '16px 11px 0' }, el({}, more ? `이름 ${more}개 더 있어요` : '눌러서 확인해 주세요'), el({}, '출처 GenRank.com')))),
  { width: 1200, height: 630, fonts: [{ name: 'Tag', data: font, weight: 400, style: 'normal' }] });
  const png = Buffer.from(await image.arrayBuffer());
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
  res.end(png);
}
