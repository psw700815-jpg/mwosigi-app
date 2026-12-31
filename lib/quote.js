// AI 답변 글에서 어떤 이름을 설명한 문장 하나를 골라낸다. 문장은 고치지 않고, 꾸밈 기호만 뺀다.

import { kindOf } from '../public/bundle.js';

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

/** AI가 이름을 조금 다르게 적었을 때("흔적 장벽 크림" → "모공 흔적 크림") 글에 적힌 이름을 찾는다. 없으면 '' */
export function saidAs(text, name, names = []) {
  const nums = (s) => (s.match(/\d+/g) || []).sort().join();
  const score = (n, p) => { // 브랜드, 종류, 숫자가 같고 낱말이 얼마나 겹치는지
    const w = n.replace(/\(.*?\)/g, '').split(/\s+/).map(pack).filter(Boolean), q = pack(p);
    return w.length > 2 && q.startsWith(w[0]) && kindOf(n) && kindOf(n) === kindOf(p) && nums(n) === nums(p) ? w.filter((x) => q.includes(x)).length / w.length : 0;
  };
  const bits = [...text.matchAll(/^#{1,4}\s+(.+)$|\*\*(.+?)\*\*|^\s*[-*•]\s+([^::(\[|]{4,60})[::]/gm)].map((m) => plain(m[1] || m[2] || m[3]).replace(/^\d+[.)]\s*/, '')).filter((p) => p.length <= 60);
  return bits.map((p) => [p, score(name, p)]).filter(([p, s]) => s >= 0.8 && names.every((o) => o === name || (pack(o) !== pack(p) && score(o, p) < s)))
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0] || '';
}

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
      // "추천할 제품은 ○○이에요. …" 처럼 이름으로 끝난 문장이면 바로 다음 문장이 설명이다
      const all2 = cut(line), next = all2[all2.indexOf(whole) + 1];
      if (next && /^(이에요|예요|입니다)$/.test(pack(whole).slice(pack(whole).indexOf(key) + key.length)) && !others.some((o) => pack(whole).includes(o))) { const t = good(next, others); if (t) return t; }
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
      const name = e.name || names[e.id] || '', near = (r.entities || []).map((x) => x.name || names[x.id] || '');
      let text = pickQuote(r.response_text, name, Object.values(names));
      const as = !text && r.response_text && !pack(r.response_text).includes(pack(name)) && saidAs(r.response_text, name, near);
      if (as) text = pickQuote(r.response_text, as, Object.values(names).filter((n) => n !== name));
      if (text) (out[e.id] ||= []).push({ ai: aiName(models[r.model_id] || r.model_id), text });
    }
  return out;
}
