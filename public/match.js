// 어설픈 이름 → 진짜 이름. 글자를 자음·모음으로 풀어서 비교한다.
// 브라우저(app.js)와 시험(test/)이 같은 파일을 쓴다.

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

// 잘못 듣거나 잘못 적기 쉬운 짝은 절반만 틀린 것으로 본다.
const NEAR = new Set();
for (const g of ['ㄱㅋㄲ', 'ㄷㅌㄸ', 'ㅂㅍㅃ', 'ㅈㅊㅉ', 'ㅅㅆ', 'ㅐㅔ', 'ㅒㅖ', 'ㅙㅚㅞ', 'ㅓㅗ', 'ㅗㅜ', 'ㅡㅜ', 'ㅢㅣ', 'ㅑㅏ', 'ㅕㅓ'])
  for (const a of g) for (const b of g) if (a !== b) NEAR.add(a + b);

const FILLER = /뭐시기|머시기|모시기|거시기|뭐였더라|뭐더라|뭐였지|뭐지|어쩌[고구]|저쩌[고구]|블라블라|있잖아|무슨무슨|\.{2,}|[…?!~○◯□*_]+/g;
const DROP = new Set(['뭐', '머', '모', '무슨', '그', '그거', '저거', '그것', '저것', '좀', '이름', '하나', '같은', '같은거', '거', '것', '뭔가', '아무튼', '하는', '라는', '이라는']);
const ERRAND = /\s*(좀\s*)?(사\s*(와|오라\S*|다\s*줘|다\s*달\S*|다\s*줄\S*)|찾아\s*줘)\s*$/;

/** 입력한 말에서 '뭐시기' 같은 말을 빼고 낱말만 남긴다. */
export function clean(q) {
  const words = q.normalize('NFC').replace(ERRAND, ' ').replace(FILLER, ' ')
    .split(/[\s,·"'“”()]+/).filter((w) => w && !DROP.has(w) && /[가-힣a-z0-9]/i.test(w));
  return words.slice(0, 6);
}

/** 글자를 풀어 자모 배열과, 각 자모가 몇 번째 글자에서 왔는지를 돌려준다. */
export function split(s) {
  const j = [], at = [], head = new Set();
  let start = true;
  [...s.normalize('NFC').toLowerCase()].forEach((c, i) => {
    const k = c.charCodeAt(0) - 0xac00;
    if (k >= 0 && k < 11172) {
      if (start) head.add(j.length);
      for (const x of [CHO[(k / 588) | 0], JUNG[((k % 588) / 28) | 0], JONG[k % 28]]) if (x) { j.push(x); at.push(i); }
      start = false;
    } else if (/[a-z0-9ㄱ-ㅎㅏ-ㅣ]/.test(c)) {
      if (start) head.add(j.length);
      j.push(c); at.push(i); start = false;
    } else start = true;
  });
  return { j, at, head };
}

/** q가 t의 어느 부분과 가장 비슷한지. [틀린 정도, 시작, 끝] */
function within(q, t, head) {
  let cost = new Array(t.length + 1).fill(0);
  let from = cost.map((_, i) => i);
  for (let i = 1; i <= q.length; i++) {
    const c = [i], f = [0];
    for (let k = 1; k <= t.length; k++) {
      const same = q[i - 1] === t[k - 1] ? 0 : NEAR.has(q[i - 1] + t[k - 1]) ? 0.5 : 1;
      const a = cost[k - 1] + same, b = cost[k] + 1, d = c[k - 1] + 1;
      if (a <= b && a <= d) { c[k] = a; f[k] = from[k - 1]; }
      else if (b <= d) { c[k] = b; f[k] = from[k]; }
      else { c[k] = d; f[k] = f[k - 1]; }
    }
    cost = c; from = f;
  }
  let best = [Infinity, 0, 0], bestKey = Infinity;
  for (let k = 1; k <= t.length; k++) {
    const key = cost[k] + (head.has(from[k]) ? 0 : 0.3);
    if (key < bestKey) { bestKey = key; best = [cost[k], from[k], k]; }
  }
  return best;
}

/** 이름 목록을 미리 풀어 둔다. items: [{name, alias?}] */
export const prepare = (items) => items.map((it) => ({ ...it, forms: [it.name, ...(it.alias ? it.alias.split(' / ') : [])].map(split) }));

export const LIMIT = 0.3; // 이보다 많이 틀리면 '못 찾음'

/** 비슷한 순서대로 최대 n개. 각 결과의 marks는 기억해 낸 글자의 위치다. */
export function find(q, items, n = 3) {
  const words = clean(q).map((w) => split(w).j).filter((w) => w.length);
  const total = words.reduce((s, w) => s + w.length, 0);
  if (total < 3) return [];
  const out = [];
  for (const it of items) {
    let best = null;
    it.forms.forEach((form, fi) => {
      let miss = 0, off = 0, last = -1;
      const marks = new Set();
      for (const w of words) {
        const [c, a, b] = within(w, form.j, form.head);
        miss += c;
        if (!form.head.has(a)) off += 0.03;      // 낱말 중간부터 맞음
        if (a < last) off += 0.05;               // 순서가 뒤바뀜
        last = a;
        if (c / w.length <= 0.5) for (let k = a; k < b; k++) marks.add(form.at[k]);
      }
      const rate = miss / total;
      const key = rate + off + form.j.length / 2000;
      if (!best || key < best.key) best = { key, rate, marks: fi === 0 ? marks : new Set() };
    });
    if (best.rate <= LIMIT) out.push({ ...it, ...best });
  }
  return out.sort((a, b) => a.key - b.key).slice(0, n);
}
