// AI 답변 글에서 어떤 이름을 설명한 문장 하나를 골라낸다. 문장은 고치지 않고, 꾸밈 기호만 뺀다.

const plain = (s) => s
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/\[\d+(?:,\s*\d+)*\]/g, '').replace(/\*\*|__|`/g, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
const pack = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
const LABEL = /^(특징|추천 이유|이유|장점|설명|포인트|효과|용도|핵심)\s*[::]\s*/;

// 짧고, 완결된 문장이고, 가격·주소가 없고, 다른 제품 이름이 섞이지 않은 것만 쓴다.
function good(s, others) {
  const one = s.replace(/^[-*•\s|::—–+)]+/, '').replace(LABEL, '').replace(/^[^::.]{1,14}[::]\s+/, '').trim();
  if (one.length < 12 || one.length > 100 || !/[가-힣]/.test(one) || !/[다요]\.$/.test(one)) return '';
  if (/https?:|AI 답변|정확하지 않|최저가|판매가|\d\s*원|[|#]|[이가] 있(습니다|어요)\.$/.test(one)) return '';
  const p = pack(one);
  return others.some((o) => p.includes(o)) ? '' : one;
}
const cut = (s) => s.split(/(?<=[다요]\.)\s+|\s\|\s/);
const first = (s, others) => { for (const x of cut(s).slice(0, 2)) { const g = good(x, others); if (g) return g; } return ''; };

/** names: 같은 답변에 나온 다른 이름들. 두 제품을 함께 말한 문장을 거르는 데 쓴다. */
export function pickQuote(text, name, names = []) {
  const key = pack(name.replace(/\(.*?\)/g, '')) || pack(name);
  if (key.length < 2 || !text) return '';
  const others = names.map((n) => pack(n.replace(/\(.*?\)/g, ''))).filter((o) => o.length > 1 && !key.includes(o) && !o.includes(key));
  const all = text.split('\n'), at = all.flatMap((l, n) => (l.trim() ? [n] : [])), raw = at.map((n) => all[n]), lines = raw.map((l) => l.trim());
  const depth = (n) => raw[n].match(/^\s*/)[0].replace(/\t/g, '    ').length;
  for (let i = 0; i < lines.length; i++) {
    let line = plain(lines[i]);
    // "○○ 로션 / 크림"처럼 두 제품을 묶어 쓴 제목은 둘로 풀어 본다.
    const two = line.match(/^(.*\s)(\S+)\s\/\s(\S+)$/);
    if (two && pack(two[1] + two[3]).includes(key)) line = two[1] + two[3];
    const from = pack(line).indexOf(key);
    if (from < 0) continue;
    let end = 0, seen = '';
    for (; end < line.length && seen.length < from + key.length; end++) seen += pack(line[end]);
    const tail = line.slice(end).replace(/^\s*(\+|\([^)]*\)|\d+\s*(ml|g|매|개|종 세트))*\s*/i, '');
    // "이름: 설명" 또는 표의 옆 칸
    if (/^[::|—–-]/.test(tail)) { const s = first(tail, others); if (s) return s; }
    // 이름이 주어인 문장 ("○○은 …")
    const whole = cut(line).find((s) => pack(s).includes(key));
    if (whole) {
      const s = good(whole, others), head = pack(s).startsWith(key) ? pack(s).slice(key.length, key.length + 12) : '';
      if (/^[a-z0-9]*(은|는|이|가)/.test(head)) return s;
    }
    // 이름만 있는 제목 줄이면 바로 아래 줄이 설명이다
    const top = /^#/.test(lines[i - 1] || '') ? pack(plain(lines[i - 1])) : '', mine = top.length > 3 && (key.includes(top) || top.includes(key)); // 바로 위 제목도 이 제품
    if (pack(line).length <= key.length + 12 && !/[다요]\.$/.test(line))
      for (let n = i + 1; n < Math.min(i + 4, lines.length); n++) {
        if (/^#{1,4}\s|^---/.test(lines[n])) break;
        if (!mine && /^[-*•+]\s/.test(lines[i]) && depth(n) <= depth(i) && at[n] > at[n - 1] + 1) break; // 목록이 끝난 뒤의 글은 이 이름의 설명이 아니다
        const s = first(plain(lines[n]), others); if (s) return s;
      }
  }
  return '';
}

const AI = [['naver', /naver.*brief/i, '네이버 AI 브리핑'], ['navertab', /naver/i, '네이버 AI탭'], ['aio', /overview/i, '구글 AI 개요'], ['gpt', /gpt|openai/i, 'ChatGPT'], ['claude', /claude/i, 'Claude'], ['gemini', /gemini/i, 'Gemini']];
export const aiName = (s) => (AI.find(([, re]) => re.test(s)) || [, , s])[2];

/** 질문 결과 하나에서 { 이름 id: [{ai, text}] } 를 만든다. */
export function quotesFrom(result, wanted) {
  const out = {};
  const models = Object.fromEntries((result.models || []).map((m) => [m.model_id, m.name]));
  const names = Object.fromEntries((result.entities || []).map((e) => [e.id, e.name]));
  for (const r of result.responses || [])
    for (const e of r.entities || []) {
      if (wanted && !wanted.has(e.id)) continue;
      const text = pickQuote(r.response_text, e.name || names[e.id] || '', Object.values(names));
      if (text) (out[e.id] ||= []).push({ ai: aiName(models[r.model_id] || r.model_id), text });
    }
  return out;
}
