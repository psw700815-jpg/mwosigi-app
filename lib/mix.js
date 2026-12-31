// "앞 두 글자 + 크림"으로 부탁하면 몇 개가 섞이는지 센다. GenRank의 숫자가 아니라 우리가 센 값이다.
// 어떤 질문을 세는지는 여기에만 적는다.
export const ASK = {
  크림: ['skincare-products-deliver-results-budget-ko', 'beauty-moisturizer-best-general', 'beauty-moisturizer-best-general-3', 'beauty-moisturizer-best-general-4', 'beauty-derma-best-general-2'],
  세럼: ['beauty-serum-transactional-general', 'beauty-serum-best-general-5', 'beauty-serum-best-general-3'],
  클렌징: ['beauty-cleansing-best-general', 'beauty-cleansing-best-general-2', 'beauty-cleansing-best-general-3'],
};
const IS = {
  크림: (w) => /크림$/.test(w) && !/(선|썬|핸드|풋|아이|쉐이빙|바디|비비|씨씨)크림$/.test(w),
  세럼: (w) => /(세럼|앰플|에센스)$/.test(w),
  클렌징: (w) => /(클렌징|클렌저|클렌징폼|클렌징오일|클렌징밤|폼|오일|밤|워터)$/.test(w),
};
// 브랜드 없이 종류만 말한 이름("수분 크림", "진정 크림")의 첫 낱말
const PLAIN = /^(고?보습|수분|진정|수딩|시카|장벽|영양|재생|세라마이드|판테놀|히알루론산?|콜라겐|레티놀|비타민|미백|주름|약산성|클렌징|딥|젤|올인원|페이셜|저자극|병풀|티트리|나이아신아마이드|펩타이드|크림|세럼|앰플|에센스|멀티|데일리|기능성|워시오프|폼|오일)/;

const tidy = (n) => n.normalize('NFC').replace(/\s*[([].*?[)\]]/g, ' ').replace(/\d+(\.\d+)?\s?(ml|g|매|개입?|종)(\s?[x*×]\s?\d+(개|매)?)?/gi, ' ')
  .replace(/(^|\s)(대용량|기획|세트|단품|리필|본품|점보|미니|신형|리뉴얼|NEW|더블|1\+1|\+)(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim();
const flat = (n) => n.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');

/** 이름들 → { total, mixed, groups: [[이름…]…], single: [이름…] } */
export function count(names, kind) {
  const by = new Map();
  for (const name of names) {
    const t = tidy(name), words = t.split(' ');
    if (!/^[가-힣]{2}/.test(t) || words.length < 2 || PLAIN.test(words[0]) || !words.some(IS[kind])) continue;
    const head = t.slice(0, 2), key = flat(t);
    if (!by.has(head)) by.set(head, new Map());
    const m = by.get(head);
    if (!m.has(key)) m.set(key, t);
  }
  const groups = [...by.values()].map((m) => [...m.values()].sort((a, b) => a.localeCompare(b, 'ko')));
  const many = groups.filter((g) => g.length > 1).sort((a, b) => b.length - a.length || a[0].localeCompare(b[0], 'ko'));
  return { total: groups.flat().length, mixed: many.flat().length, groups: many, single: groups.filter((g) => g.length === 1).flat() };
}

const WARN = /비슷한 (이름|제품명|제품|상품)|이름[이은]? 비슷|유사한 (이름|제품명|제품)|유사 ?제품|헷갈|혼동|착각|구분(해|하세|이 필요)|(정확한|제품) ?(제품)?(이름|명).{0,14}(확인|주의)|이름.{0,10}(확인|주의)/;
export const warned = (text) => (text || '').split('\n').filter((l) => WARN.test(l)).map((l) => l.trim().slice(0, 220));
