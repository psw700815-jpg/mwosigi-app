// 헷갈리는 이름 묶음: 앞 두 글자와 종류가 같은 제품이 둘 이상인 것. 화면과 서버가 같이 쓴다.

const KIND = ['선크림', '핸드크림', '아이크림', '크림', '세럼', '토너', '로션', '앰플', '패드', '클렌징폼', '폼', '밤', '오일', '마스크팩', '팩', '샴푸', '스프레이', '우유', '라면', '치약', '이어폰', '청소기'];
const korean = (it) => [it.name, ...(it.alias || '').split(' / ')].find((n) => /^[가-힣]{2}/.test(n)) || '';
const tidy = (n) => n.replace(/\s*[([].*?[)\]]/g, '').replace(/\s+(대용량|기획|리필|세트|\d+\s?(ml|g|매|개))(?=\s|$)/gi, '').trim();

/** 이름의 종류: "수분크림" → "크림". 한글 낱말이 아니면 '' */
export function kindOf(name) {
  const last = tidy(name).split(/\s+/).at(-1) || '';
  return /^[가-힣]+$/.test(last) ? KIND.find((k) => last.endsWith(k)) || last : '';
}

/** [{slug: '이니-크림', q: '이니 뭐시기 크림', list}] 많이 헷갈리는 순서 */
export function bundles(items) {
  const map = new Map();
  for (const it of items) {
    const n = tidy(korean(it)), kind = kindOf(n);
    if (!kind || !/\s/.test(n)) continue;
    const key = `${n.slice(0, 2)}-${kind}`, same = n.replace(/\s/g, '');
    if (!map.has(key)) map.set(key, new Map());
    if (!map.get(key).has(same)) map.get(key).set(same, it); // 띄어쓰기와 용량만 다르면 같은 제품
  }
  // 낱말이 모두 다른 이름에 들어 있으면 줄여 부른 이름으로 보고 뺀다: "아토 크림" ⊂ "아토 집중 크림"
  for (const m of map.values()) for (const [k, it] of m) {
    const w = tidy(korean(it)).split(/\s+/);
    if ([...m].some(([o, x]) => o !== k && tidy(korean(x)).split(/\s+/).length > w.length && w.every((t) => o.includes(t)))) m.delete(k);
  }
  return [...map].filter(([, m]) => m.size > 1).map(([slug, m]) => ({
    slug, q: slug.replace('-', ' 뭐시기 '), list: [...m.values()].sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name, 'ko')).slice(0, 8),
  })).sort((a, b) => b.list.length - a.list.length || a.slug.localeCompare(b.slug, 'ko'));
}
