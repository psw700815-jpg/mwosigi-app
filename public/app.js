import { find, prepare, clean } from './match.js';
import { differ, choose } from './pick.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const view = $('view'), input = $('q'), sheet = $('sheet');
const MOM = '일리 뭐시기 크림'; // 첫 화면에서 엄마가 부탁한 말
const EX = ['토리 뭐 세럼', '비풀 녹두 폼', '라로 뭐 시카 밤'];
const GR = 'https://www.genrank.com/ko-kr';
let items = [], byId = new Map(), quotes = {}, cats = [], week = '', turn = 0;

// 이 휴대폰에만 남는 '내가 찾은 이름'
const mine = {
  get() { try { return JSON.parse(localStorage.getItem('found') || '[]'); } catch { return []; } },
  set(a) { try { localStorage.setItem('found', JSON.stringify(a.slice(0, 12))); } catch {} },
  add(name) { this.set([name, ...this.get().filter((x) => x !== name)]); },
  del(name) { this.set(this.get().filter((x) => x !== name)); },
};

/* ---------- 그리기 ---------- */
function head(v, title, lead) {
  document.body.dataset.view = v; delete document.body.dataset.edit;
  $('title').textContent = title; $('lead').textContent = lead;
  if (v !== 'home') stopShow();
}

/** 영어 이름일 때만 한글 이름을 작게 덧붙인다. */
const koName = (it) => (/[A-Za-z]{3}/.test(it.name) && (it.alias || '').split(' / ').find((a) => /[가-힣]/.test(a) && a !== it.name)) || '';

function nameHtml(it, marks) {
  let n = 0;
  const parts = [...it.name].map((c, i) => [c, marks?.has(i)]);
  let html = '', word = '';
  const flush = () => { html += word && `<span style="white-space:nowrap">${word}</span>`; word = ''; };
  for (const [c, on] of parts) {
    if (c === ' ') { flush(); html += ' '; } else word += on ? `<mark>${esc(c)}</mark>` : marks?.size ? `<i style="--n:${n++}">${esc(c)}</i>` : esc(c);
  }
  flush();
  return html.replaceAll('</mark><mark>', '') + (koName(it) ? `<small>${esc(koName(it))}</small>` : '');
}

/** 설명 한 줄과 원본 링크. failed는 GenRank에서 못 받아 왔을 때다. */
function quoteHtml(it, failed) {
  if (it.quote) return `<blockquote>“${esc(it.quote.text)}” <cite>${esc(it.quote.ai)}의 답변</cite></blockquote>`;
  return `<p class="none">${failed ? '지금은 AI의 설명을 가져오지 못했어요.' : 'AI가 이 제품을 설명한 문장은 아직 없어요.'}</p>`;
}
const source = (it) => (it.quote ? `${GR}/q/${encodeURIComponent(it.quote.slug)}` : it.slug ? `${GR}/e/${encodeURIComponent(it.slug)}` : GR);

function tagsHtml(list) {
  const marks = differ(list.map((x) => x.name));
  return `<ul class="tags" style="--c:${Math.min(list.length, 3)}">${list.map((it, i) => `<li class="tag"><h2 class="name">${nameHtml(it, marks[i])}</h2><div data-quote="${i}">${quoteHtml(it)}</div>
  <div class="foot"><button class="pick" type="button" data-pick="${i}">이거예요</button><a class="src" data-src="${i}" href="${esc(source(it))}">GenRank.com 원본</a></div></li>`).join('')}</ul>`;
}
const YELLOW = (list) => (differ(list.map((x) => x.name)).some((m) => m.size) ? ' 노란 글자가 서로 달라요.' : '');

/* ---------- 화면 ---------- */
function home() {
  head('home', '뭐시기 찾기: 기억나는 만큼만 적으면 진짜 제품 이름을 찾아 드려요', '');
  const saved = mine.get();
  view.innerHTML = `<h2>이렇게 적어도 찾아요</h2><div class="chips">${EX.map((x) => `<button type="button" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  ${saved.length ? `<section class="mine"><h2>내가 찾은 이름</h2><ul>${saved.map((n) => `<li><button type="button" data-open="${esc(n)}">${esc(n)}</button><button class="x" type="button" data-del="${esc(n)}" aria-label="${esc(n)} 지우기">지우기</button></li>`).join('')}</ul></section>` : ''}`;
  startShow(1100);
}

// 첫 화면의 진열대: 가만히 있어도, "뭐시기"를 눌러도 크림 세 개가 차례로 나온다.
let show = [];
function stopShow() { show.forEach(clearTimeout); show = []; }
function startShow(delay) {
  stopShow(); const b = document.body.dataset;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { b.open = '3'; return; }
  delete b.open;
  show = [1, 2, 3].map((n) => setTimeout(() => { b.open = String(n); }, delay + n * 480));
}
$('huh').addEventListener('click', () => startShow(0));

let ready = false, waiting = '';
/** 후보 셋과, 셋째만큼 비슷해서 더 보여 줄 것(최대 다섯) */
function candidates(q, pool) {
  const r = find(q, pool, 8).map((x) => ({ ...x })), last = r[2]?.rate ?? 0;
  return [r.slice(0, 3), r.slice(3).filter((x) => x.rate <= last)];
}
const ids = (a) => a.flat().map((x) => x.id).join();

async function search(q) {
  const my = ++turn;
  input.value = q;
  if (!ready) { // 이름 목록이 오기 전에 눌렀으면, 온 다음에 한 번만 찾는다.
    waiting = q; head('list', '찾고 있어요', '이름 목록을 불러오고 있어요.'); view.innerHTML = '';
    return;
  }
  const words = clean(q);
  let got = candidates(q, items);
  results(q, got);
  if (!words.length) return;
  say('wait');
  // 1) GenRank의 전체 이름에서도 찾아본다.
  const word = words.reduce((a, b) => (b.length > a.length ? b : a), words[0]);
  const more = word.length >= 2 ? await patient(`search?q=${encodeURIComponent(word)}`, my) : null;
  if (my !== turn) return;
  const extra = (more?.items || []).filter((x) => !byId.has(x.id));
  if (extra.length) {
    const merged = candidates(q, [...items, ...prepare(extra)]);
    if (ids(merged) !== ids(got)) { got = merged; results(q, got); say('wait'); }
  }
  if (!got[0].length) return more && !more.live ? say(more.code, more.wait) : say('');
  // 2) 후보가 나온 AI 답변을 GenRank에서 가져온다.
  await explain(got[0], my);
}

/** 답이 4초 넘게 걸리면 늦어진다고 알린다. */
async function patient(path, my) {
  const late = setTimeout(() => { if (my === turn) say('SLOW'); }, 4000);
  try { return await api(path); } finally { clearTimeout(late); }
}

/** list의 후보마다 이번 주 AI 설명을 채운다. from은 화면에서 몇 번째 후보부터인지다. */
async function explain(list, my, from = 0) {
  const path = `explain?${list.map((x) => `c=${encodeURIComponent([x.id, x.cat, x.q].join('~'))}`).join('&')}`;
  let live = await patient(path, my);
  if (live.code === 'RATE_LIMITED' && my === turn) { // 1분 한도에 걸리면 잠시 뒤 한 번만 더 물어본다.
    say('RATE_LIMITED');
    await new Promise((r) => setTimeout(r, Math.min(live.wait || 15, 40) * 1000));
    if (my !== turn) return;
    live = await api(path);
  }
  if (my !== turn) return;
  if (live.live) choose(list.map((it) => live.quotes?.[it.id] || [])).forEach((x, i) => { if (x) list[i].quote = x; });
  list.forEach((it, i) => {
    const box = view.querySelector(`[data-quote="${from + i}"]`), a = view.querySelector(`[data-src="${from + i}"]`);
    if (box) box.innerHTML = quoteHtml(it, !live.live);
    if (a) a.href = source(it);
  });
  say(live.live ? 'OK' : live.code, live.live ? live.week : live.wait);
}

/* ---------- 지금 상태를 알리는 글 ---------- */
const day = (w) => { const [, m, d] = String(w || week).split('-'); return `${+m}월 ${+d}일 주`; };
const later = (sec) => (sec >= 5400 ? `약 ${Math.round(sec / 3600)}시간 뒤` : sec >= 60 ? `약 ${Math.ceil(sec / 60)}분 뒤` : '잠시 뒤');
const SAVED = () => `저장해 둔 답변(${day()})을 보여 드려요.`;
const NOTES = {
  wait: () => ['이번 주 AI 답변을 확인하고 있어요.'],
  OK: (w) => [`GenRank.com에서 방금 확인했어요. (${day(w)})`],
  SLOW: () => ['GenRank.com의 답이 늦어지고 있어요. 이름은 먼저 고르셔도 돼요.', 1],
  RATE_LIMITED: () => ['지금 찾는 사람이 많아요. 잠시 뒤 저절로 다시 확인할게요.', 1],
  QUOTA_EXCEEDED: (s) => [`오늘 GenRank.com에 물어볼 수 있는 횟수를 다 썼어요. ${SAVED()} 새 답변은 ${later(s || 0)} 다시 나와요.`, 1],
  TIMEOUT: () => [`GenRank.com의 답이 너무 늦어요. ${SAVED()}`, 1, 1],
  OFFLINE: () => [`GenRank.com에 연결하지 못했어요. ${SAVED()}`, 1, 1],
};
function say(code, x) {
  const el = $('live'); if (!el) return;
  const [text, warn, retry] = !code ? [''] : (NOTES[code] || NOTES.OFFLINE)(x);
  el.className = warn ? 'warn' : '';
  el.innerHTML = text && `<span>${esc(text)}</span>${retry ? '<button type="button" data-retry>다시 시도</button>' : ''}`;
}

const withJosa = (t) => { const c = t.trim().charCodeAt(t.trim().length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '과' : '와'; };

function results(q, [list, more]) {
  current = { q, list, more };
  if (!list.length) {
    const words = clean(q), key = words.join(' ');
    head('none', words.length ? '비슷한 이름이 없어요' : '조금만 더 적어 주세요', words.length ? '엉뚱한 제품을 보여 드리는 대신 솔직하게 말씀드려요.' : '“뭐시기” 말고 기억나는 글자가 필요해요.');
    view.innerHTML = `<div class="empty"><h2>이렇게 다시 적어 보세요</h2><ul><li>들리는 대로 앞 두 글자: 일리, 토리</li><li>크림, 세럼, 과자처럼 물건의 종류</li><li>영어 이름은 한글로도: 에스트라, 에어팟</li></ul></div>
    <p id="live" role="status"></p>
    <div class="big">${key ? `<a class="sub" href="${shop(key)}">네이버 쇼핑에서 “${esc(key)}” 찾기</a>` : ''}</div>`;
    return;
  }
  head('list', '혹시 이거예요?', `“${q}”${withJosa(q)} ${list.length > 1 ? `비슷한 이름 ${list.length}개예요.${YELLOW(list)}` : '가장 비슷한 이름이에요.'}`);
  view.innerHTML = `<p id="live" role="status"></p>${tagsHtml(list)}
  ${more.length ? `<button class="sub more" type="button" data-more>비슷한 이름 ${more.length}개 더 보기</button>` : ''}
  <div class="big"><button class="go" type="button" data-ask>부탁한 사람에게 물어보기</button><a class="sub" href="${shop(clean(q).join(' '))}">여기 없어요, 쇼핑에서 찾기</a></div>`;
}
function showMore() {
  const { q, list, more } = current, my = ++turn;
  results(q, [[...list, ...more], []]); say('wait');
  view.querySelector(`[data-pick="${list.length}"]`)?.focus();
  explain(more, my, list.length);
}
let current = { q: '', list: [], more: [] };
const shop = (q) => `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(q)}`;

function ask(q, list) { // 받는 사람이 보는 화면
  turn++; current = { q, list, more: [] };
  head('ask', '이 중에 어떤 거예요?', `${q ? `“${q}”, 어떤 건지` : '맞는 걸'} 눌러 주세요.${YELLOW(list)}`);
  view.innerHTML = `${tagsHtml(list)}<div class="big"><button class="sub" type="button" data-no>이 중에 없어요</button></div>`;
  scrollTo(0, 0);
}

function done(it, keep = true) { // 매장 직원에게 보여 주는 화면
  turn++; if (keep) mine.add(it.name);
  head('done', '찾았어요!', '매장에서 이 화면을 보여 주고 물어보세요.');
  view.innerHTML = `<div class="found"><p class="cat">${esc(it.catName || '제품')}</p><h2 class="name">${nameHtml(it)}</h2></div>
  <div class="big"><button class="go" type="button" data-copy="${esc(it.name)}">이름 복사하기</button><a class="sub" href="${shop(it.name)}">네이버 쇼핑에서 보기</a><button class="sub" type="button" data-home>다른 이름 찾기</button></div><p id="live" role="status"></p>`;
  scrollTo(0, 0);
}

/* ---------- 보내기 ---------- */
const token = (it) => (byId.has(it.id) ? it.id.slice(0, 8) : `~${it.name}`);
const untoken = (t) => (t.startsWith('~') ? { name: t.slice(1, 80), slug: '', id: '' } : items.find((x) => x.id.startsWith(t) && t.length === 8));
const link = (p) => `${location.origin}${location.pathname}?${p}`;

function open(title, text, url, buttons) {
  $('sheet-t').textContent = title; $('sheet-m').textContent = text; $('sheet-n').textContent = '';
  $('sheet-b').innerHTML = `<button class="go" type="button" id="send">${navigator.share ? '카카오톡·문자로 보내기' : '복사하기'}</button>${buttons || ''}<button class="x" type="button" id="close">닫기</button>`;
  $('send').onclick = async () => {
    if (navigator.share) { try { await navigator.share({ text: `${text}\n${url}` }); $('sheet-n').textContent = ''; return; } catch (e) { if (e.name === 'AbortError') return; } }
    $('sheet-n').textContent = (await copy(`${text}\n${url}`)) ? '복사했어요. 대화창에 붙여 넣어 주세요.' : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  };
  $('close').onclick = () => sheet.close();
  if (!sheet.open) sheet.showModal();
}
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }

function sendAsk() {
  const { q, list } = current, p = new URLSearchParams({ q });
  list.forEach((x) => p.append('ask', token(x)));
  open('이렇게 보낼게요', `이 중에 어떤 거야?\n${list.map((x, i) => `${i + 1}. ${x.name}`).join('\n')}\n\n눌러서 골라 줘`, link(p), '<button class="sub" type="button" id="peek">받는 사람 화면 보기</button>');
  $('peek').onclick = () => { sheet.close(); ask(q, list); };
}

/* ---------- 연결 ---------- */
async function api(path) {
  try {
    const r = await fetch(`api/${path}`, { signal: AbortSignal.timeout(12000) });
    return await r.json();
  } catch (e) { return { live: false, code: e.name === 'TimeoutError' ? 'TIMEOUT' : 'OFFLINE' }; }
}
function push(p) { try { history.pushState(null, '', p ? `?${p}` : location.pathname); } catch {} }

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = input.value.trim(); if (!q) return input.focus();
  push(new URLSearchParams({ q })); search(q); input.blur(); scrollTo(0, 0);
});
$('again').addEventListener('click', () => { document.body.dataset.edit = ''; input.focus(); input.select(); });
$('same').addEventListener('click', () => { push(new URLSearchParams({ q: MOM })); search(MOM); scrollTo(0, 0); });
$('home').addEventListener('click', () => { turn++; input.value = ''; push(''); home(); scrollTo(0, 0); });
view.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if ('retry' in d) return ready ? search(current.q) : location.reload();
  if ('more' in d) return showMore();
  if (d.ex) { push(new URLSearchParams({ q: d.ex })); search(d.ex); scrollTo(0, 0); }
  else if (d.pick !== undefined) {
    const it = current.list[+d.pick];
    if (document.body.dataset.view !== 'ask') return push(new URLSearchParams({ pick: token(it) })), done(it);
    open('이렇게 답장할게요', `이거야! ${it.name}`, link(new URLSearchParams({ pick: token(it) })), '<button class="sub" type="button" id="peek">답장을 누르면 나오는 화면 보기</button>');
    $('peek').onclick = () => { sheet.close(); done(it, false); };
  } else if ('ask' in d) sendAsk();
  else if ('no' in d) open('이렇게 답장할게요', '이 중에는 없어. 이름을 조금 더 자세히 알려 줄게', link(''));
  else if (d.open) { const it = items.find((x) => x.name === d.open) || { name: d.open }; push(new URLSearchParams({ pick: it.id ? token(it) : `~${it.name}` })); done(it, false); }
  else if (d.del) { mine.del(d.del); home(); }
  else if (d.copy) $('live').textContent = (await copy(d.copy)) ? '이름을 복사했어요.' : '복사하지 못했어요. 이름을 길게 눌러 주세요.';
  else if ('home' in d) $('home').click();
});
addEventListener('popstate', route);

function route() {
  const p = new URLSearchParams(location.search);
  const asked = p.getAll('ask').slice(0, 8).map(untoken).filter(Boolean), pick = p.get('pick') && untoken(p.get('pick'));
  if (asked.length) ask((p.get('q') || '').slice(0, 40), asked);
  else if (pick) done(pick);
  else if (p.get('q')) search(p.get('q').slice(0, 40));
  else { input.value = ''; home(); }
}

home();
try {
  const [n, q] = await Promise.all(['names', 'quotes'].map((f) => fetch(`data/${f}.json`).then((r) => { if (!r.ok) throw r; return r.json(); })));
  quotes = q; cats = n.cats; week = n.week;
  items = prepare(n.items.map(([id, name, slug, c, rank, qs, alias]) => ({ id, name, slug, cat: cats[c]?.[0] || '', catName: cats[c]?.[1] || '', rank, q: qs, alias, quote: quotes[id] })));
  byId = new Map(items.map((x) => [x.id, x]));
  $('week').textContent = `· 제품 이름 ${items.length.toLocaleString()}개 · ${week} 측정 주`;
  ready = true;
  const three = candidates(MOM, items)[0];
  if (three.length === 3) $('three').querySelectorAll('span').forEach((el, i) => { el.textContent = three[i].name; });
  if (waiting) search(waiting); else route();
} catch (e) {
  console.error(e);
  view.innerHTML = '<div class="empty"><h2>이름 목록을 불러오지 못했어요</h2><p>인터넷 연결을 확인하고 다시 시도해 주세요.</p><p><button class="sub" type="button" data-retry style="margin-top:14px">다시 시도</button></p></div>';
}
