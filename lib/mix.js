// "앞 두 글자 + 크림"으로 부탁하면 몇 개가 섞이는지 센다. GenRank의 숫자가 아니라 우리가 센 값이다.
// 애매하면 합치거나 빼서, 숫자가 부풀지 않게 한다.
export const ASK = ['skincare-products-deliver-results-budget-ko', 'beauty-moisturizer-best-general', 'beauty-moisturizer-best-general-3', 'beauty-moisturizer-best-general-4', 'beauty-derma-best-general-2'];

const OTHER = /(선|썬|핸드|풋|아이|쉐이빙|바디|비비|씨씨)크림$/; // 얼굴에 바르는 크림만 센다
const PLAIN = /^(고?보습|수분|진정|수딩|시카|장벽|영양|재생|세라마이드|판테놀|히알루론산?|콜라겐|레티놀|비타민|미백|약산성|젤|올인원|페이셜|저자극|병풀|티트리|리얼|바이옴|마데카|멀티|데일리|기능성|크림)/; // 브랜드 없이 시작하는 이름
const SAME = [[/데일리\s?모이스[쳐처춰]\s?테라피/g, 'DMT'], [/모이스[쳐춰]/g, '모이스처'], [/훼이셜/g, '페이셜'], [/베리어/g, '배리어'], [/겔/g, '젤'], [/(\d+)\s+(?=[가-힣])/g, '$1 ']]; // 같은 말을 다르게 적은 것

/** 이름 → { name, head: 앞 두 글자, brand, words } 셀 수 없는 이름이면 null */
export function read(name) {
  const n = name.normalize('NFC').replace(/\s*[([].*?[)\]]/g, ' ').replace(/\d+(\.\d+)?\s?(ml|g|매|개입?|종)(\s?[x*×]\s?\d+(개|매)?)?/gi, ' ').replace(/\s+/g, ' ').trim();
  if (/[+/&,]|세트|토너|로션|세럼/.test(n.replace(/AP\+/, ''))) return null; // 두 제품을 묶은 이름
  if (!/^[가-힣]{2}/.test(n) || PLAIN.test(n)) return null;
  const [brand, ...rest] = SAME.reduce((s, [a, b]) => s.replace(a, b), n).split(' ');
  if (!rest.some((w) => /크림$/.test(w)) || rest.some((w) => OTHER.test(w))) return null;
  // "수분크림"은 "수분", "크림"은 뺀다. 용량이나 묶음을 뜻하는 말도 뺀다.
  const words = rest.map((w) => w.replace(/크림$/, '').toLowerCase()).filter((w) => w && !/^(대용량|기획|단품|리필|본품|new|더블|더|ex|md|플러스|튜브|수분|보습|고보습|-)$/.test(w));
  return { name: n, head: n.slice(0, 2), brand, words };
}

/** 이름들 → { total: 크림 수, mixed: 앞 두 글자가 같은 크림이 또 있는 크림 수, own: 같은 브랜드 안에서만 센 수, groups } */
export function count(names) {
  const list = [...new Map(names.map(read).filter(Boolean).map((x) => [x.brand + [...x.words].sort().join(''), x])).values()];
  // 낱말이 모두 다른 이름에 들어 있으면 줄여 부른 이름으로 보고 뺀다: "세라마이드 아토 크림" ⊂ "세라마이드 아토 집중 크림"
  const only = list.filter((a) => !list.some((b) => b !== a && b.brand === a.brand && b.words.length > a.words.length && a.words.every((w) => b.words.join('').includes(w))));
  const by = (k) => Object.values(Object.groupBy(only, (x) => x[k])).filter((g) => g.length > 1);
  const groups = by('head').map((g) => ({ head: g[0].head, names: g.map((x) => x.name).sort((a, b) => a.localeCompare(b, 'ko')) })).sort((a, b) => b.names.length - a.names.length || a.head.localeCompare(b.head, 'ko'));
  return { total: only.length, mixed: by('head').flat().length, own: by('brand').flat().length, groups, single: only.filter((x) => !groups.some((g) => g.head === x.head)).map((x) => x.name) };
}
