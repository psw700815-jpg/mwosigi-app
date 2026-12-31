// 후보끼리 서로 다른 점을 찾는다. 이름에서는 다른 글자를, 설명에서는 다른 특징을 고른다.

const HANGUL = /[가-힣]/, TOKEN = /[A-Za-z0-9.+]/;

/** 이름마다 "다른 이름과 다른 글자"의 위치(Set). 겹치는 곳이 하나도 없으면 표시하지 않는다. */
export function differ(names) {
  const all = names.map((n) => [...n]);
  const none = () => names.map(() => new Set());
  if (names.length < 2) return none();
  const words = all.map((cs) => {
    const out = []; let w = null;
    cs.forEach((c, i) => { if (/\s/.test(c)) w = null; else { if (!w) out.push(w = { text: '', at: [] }); w.text += c.toLowerCase(); w.at.push(i); } });
    return out;
  });
  const shared = (t) => words.every((l) => l.some((w) => w.text === t));
  const short = Math.min(...all.map((a) => a.length));
  const same = (pick) => { let n = 0; while (n < short && all.every((a) => pick(a, n) === pick(all[0], n))) n++; return n; };
  // 앞에서부터 같은 글자. 숫자나 영어 낱말 중간에서는 끊지 않는다.
  let front = same((a, n) => a[n]);
  while (front && front < short && TOKEN.test(all[0][front - 1]) && all.some((a) => TOKEN.test(a[front] || ''))) front--;
  if (all[0].slice(0, front).filter((c) => HANGUL.test(c)).length < 2) front = 0;
  // 뒤에서부터 같은 한글. "크림"과 "수분크림"처럼 붙어 있어도 찾는다.
  let back = Math.min(same((a, n) => a[a.length - 1 - n]), short - front);
  while (back && !HANGUL.test(all[0][all[0].length - back])) back--;
  if (back < 2) back = 0;
  const marks = words.map((l, i) => new Set(l.filter((w) => !shared(w.text)).flatMap((w) => w.at).filter((n) => n >= front && n < all[i].length - back)));
  const whole = marks.every((m, i) => m.size === all[i].filter((c) => !/\s/.test(c)).length);
  return whole ? none() : marks;
}

// 고르는 데 도움이 되는 말(쓰는 곳, 제형, 느낌, 맛)과 어느 제품에나 붙는 칭찬
const TRAIT = /얼굴|온몸|몸에|바디|눈가|입술|두피|세안|아기|젤|로션|오일|거품|스틱|리필|세트|제형|가볍|가벼|산뜻|꾸덕|되직|묵직|끈적|흡수|진정|장벽|주름|탄력|결|각질|피지|속건조|건조|수분감|무향|향이|민감|건성|지성|복합성|수부지|여드름|트러블|매콤|매운|달콤|짭짤|고소|바삭|담백|쫄깃|국물|치즈|우유|무선|소음|흡입|배터리|휴대|방수|\d+\s?(ml|mL|g|매|개)/g;
const PRAISE = /가성비|대용량|인기|꼽|추천|자주|목록|스테디|베스트|상위|순위|랭킹|선택지|언급|소개|후보|저렴|부담/g;
const found = (s, re) => new Set(s.match(re) || []);

/** 후보마다 설명 하나. 특징이 들어 있고 앞에서 고른 설명과 덜 겹치는 문장을 고른다. lists: 후보별 [{text}] */
export function choose(lists) {
  const used = new Map();
  return lists.map((list) => {
    let best = null, top = -Infinity;
    for (const x of list) {
      const trait = found(x.text, TRAIT), praise = found(x.text, PRAISE);
      const again = [...trait, ...praise].filter((w) => used.has(w)).length;
      const score = Math.min(3, trait.size) * 2 - praise.size - again * 1.5 - x.text.length / 200;
      if (score > top) { top = score; best = x; }
    }
    if (best) for (const w of [...found(best.text, TRAIT), ...found(best.text, PRAISE)]) used.set(w, 1);
    return best;
  });
}
