/* 예문 테스트 두 가지 (예문 단어장의 문장으로 출제)
   - 📖 예문 카드: 카드 테스트와 같은 화면. 예문 속 강조 단어의 뜻을 떠올리고, 카드를 눌러 확인한 뒤 ✅⭐❌ (해석 없음)
   - ✏️ 예문 빈칸: 예문의 강조 단어 자리가 빈칸, 해석을 보고 5개 중에 고른다 (자동 채점, 틀리면 ❌)
   - 단어마다 예문이 여러 개면 문제를 낼 때마다 그중 하나를 무작위로 고른다
   - 예문 데이터(words/부문-ex.js)는 이 버튼을 누를 때만 불러온다 → 평소에는 가볍다
   - 오답 보기는 같은 Day의 다른 단어에서 고르고, 뜻이 같은 단어(under/below 등)는 빼서 정답이 두 개가 되지 않게 한다 */

let ex = null;
const EX_READY_MSG = '예문 테스트는 준비 중이에요.\n조금만 기다려 주세요!';
// 예문이 아직 들어오지 않은 부문 (index.html DIVS 에 ex: true 가 없음): 버튼은 보이고, 누르면 안내만
function exNotReady() { if (DIV.ex) return false; alert(EX_READY_MSG); return true; } // { qs: [문제], i, marks: [{ word, kind }], answered }

function loadExamples() {
  return new Promise((ok, fail) => {
    if (typeof EXAMPLES !== 'undefined') { ok(); return; }
    const s = document.createElement('script');
    s.src = `words/${D}-ex.js?v=${V}`;
    s.onload = ok;
    s.onerror = fail;
    document.head.append(s);
  });
}

const WORD_IDX = new Map(WORDS.map((w, i) => [w, i]));
// 품사: 뜻 앞의 [명] [동] … (초등부 엑셀) 또는 예문 파일의 EX_POS (중등부부터, PDF의 n. v. prep. …)
const posOf = (w) => (typeof EX_POS !== 'undefined' && EX_POS[WORD_IDX.get(w)]) || (w[2].match(/^\[([^\]]+)\]/) || [])[1] || '';
// 뜻 비교용: 괄호·~·띄어쓰기를 빼고 '/' ',' 로 나눈 낱말들
function cores(text) {
  return String(text).replace(/\[[^\]]*\]/g, ' ').split(/[\/,;]/)
    .map((t) => t.replace(/\([^)]*\)/g, '').replace(/[~\s·.]/g, '')).filter(Boolean);
}
const CORES = new Map();
function coresOf(w) {
  if (!CORES.has(w)) {
    const set = new Set(cores(w[2]));
    (EXAMPLES[WORD_IDX.get(w)] || []).forEach((e) => cores(e[0]).forEach((c) => set.add(c)));
    CORES.set(w, set);
  }
  return CORES.get(w);
}
// 뜻이 같거나 한쪽이 다른 쪽을 품으면(필요한 ⊂ 꼭필요한) 같은 뜻으로 본다 → 오답 보기에서 뺀다
const sameMeaning = (a, b) => {
  const B = [...coresOf(b)];
  return [...coresOf(a)].some((c) => B.some((d) => c === d || (c.length > 1 && d.length > 1 && (c.includes(d) || d.includes(c)))));
};

// 오답 보기 후보: 같은 Day → (모자라면) 전체에서, 같은 품사 먼저. 철자가 같거나 뜻이 겹치는 단어는 뺀다
function distractors(w, n) {
  const okW = (x) => x !== w && x[1].toLowerCase() !== w[1].toLowerCase() && (EXAMPLES[WORD_IDX.get(x)] || []).length && !sameMeaning(w, x);
  const pos = posOf(w);
  const pools = [
    WORDS.filter((x) => x[0] === w[0] && posOf(x) === pos),
    WORDS.filter((x) => x[0] === w[0]),
    WORDS.filter((x) => posOf(x) === pos),
    WORDS,
  ];
  const out = [];
  for (const pool of pools) {
    for (const x of shuffle(pool)) {
      if (out.length >= n) return out;
      if (okW(x) && !out.includes(x) && !out.some((y) => y[1].toLowerCase() === x[1].toLowerCase())) out.push(x);
    }
  }
  return out;
}

// 예문 "*Whether* you win *or* lose" → 조각들 [{t, bold}]
function exParts(en) {
  return en.split(/(\*[^*]+\*)/).filter(Boolean).map((t) => (t[0] === '*' ? { t: t.slice(1, -1), bold: true } : { t, bold: false }));
}
const headToks = (w) => w[1].toLowerCase().split(/[^a-z']+/).filter(Boolean);
// 빈칸: 강조 조각을 ____ 로. 단, whether … or 처럼 표제어에 없는 조각(or)은 보여 준다
function blankHtml(w, en) {
  const parts = exParts(en);
  const head = headToks(w);
  const toks = (t) => t.toLowerCase().split(/[^a-z']+/).filter(Boolean);
  const hits = (t) => toks(t).some((x) => head.includes(x));
  // whether … or 처럼 표제어에 없는 연결어(or, and …)만 보여 주고, 나머지 강조 부분(gave 등 모양이 바뀐 단어)은 모두 빈칸
  const COORD = ['or', 'and', 'but', 'nor', 'than', 'as', 'so', 'that'];
  const keep = (t) => !hits(t) && toks(t).every((x) => COORD.includes(x));
  const bolds = parts.filter((p) => p.bold);
  const someHit = bolds.some((p) => hits(p.t));
  return parts.map((p) => {
    if (!p.bold) return escH(p.t);
    if (someHit && keep(p.t)) return `<b class="ex-keep">${escH(p.t)}</b>`;
    const m = p.t.match(/^(.*?)([.,!?;:]*)$/);
    return `<span class="ex-blank">${'\u00a0'.repeat(10)}</span>${escH(m[2])}`;
  }).join('');
}
const boldHtml = (en) => exParts(en).map((p) => (p.bold ? `<b class="ex-hl">${escH(p.t)}</b>` : escH(p.t))).join('');
const boldText = (en) => exParts(en).filter((p) => p.bold).map((p) => p.t.replace(/[.,!?;:]+$/, '')).join(' … ');
const plainText = (en) => en.replace(/\*/g, '');

// 전치사·접속사는 빈칸에 다른 보기(that, when 등)도 문법상 들어갈 수 있어서 예문 빈칸에서는 빼고 예문 카드로만 연습한다
const blankOk = (w) => !/^(전|접|관대|prep|conj)/.test(posOf(w));
/* 예문이 여러 개인 단어: 학생(프로필)마다 돌아가며 보여 준다 (①→②→③→①…).
   p.exRot[단어] = 다음에 보여 줄 예문 번호. 예문 카드·예문 빈칸이 같이 쓴다. 시험지는 랜덤. */
const exList = (w) => EXAMPLES[WORD_IDX.get(w)] || [];
const pickEx = (w, rotate) => {
  const L = exList(w);
  if (L.length < 2) return L[0];
  if (!rotate) return L[Math.floor(Math.random() * L.length)];
  const p = me();
  return L[((p && p.exRot && p.exRot[wkey(w)]) || 0) % L.length];
};
const pickExRot = (w) => pickEx(w, true);
// 화면에 실제로 보여 준 예문을 기록 → 다음엔 그다음 예문
function exShown(w, e) {
  const L = exList(w), p = me();
  if (L.length < 2 || !p) return;
  const i = L.indexOf(e);
  if (i < 0) return;
  (p.exRot ||= {})[wkey(w)] = (i + 1) % L.length;
  pfSave();
}
const hasEx = (w) => (EXAMPLES[WORD_IDX.get(w)] || []).length > 0;

function makeQuestion(w, rotate) {
  const e = pickEx(w, rotate === true), [mean, en, ko] = e;
  return { w, e, mean, en, ko, opts: shuffle([w, ...distractors(w, 4)]) };
}

async function startExam(words, from) {
  if (exNotReady()) return;
  if (!me()) { renderProfilePage(); return; }
  try { await loadExamples(); } catch (e) { alert('예문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  const usable = words.filter((w) => hasEx(w) && blankOk(w));
  if (!usable.length) { alert('고른 범위가 전치사·접속사뿐이에요.\n이 단어들은 빈칸에 답이 여러 개가 될 수 있어서\n💭 예문 카드로 연습해 주세요.'); return; }
  ex = { qs: usable.map((w) => makeQuestion(w, true)), i: 0, marks: [], answered: false, from: from || 'home' };
  quiz = { words: [], marks: [], from: ex.from, blank: true }; // 그만하기 → 시작한 화면으로 (quizBack)
  show('exam');
  renderExam();
}

function renderExam() {
  const q = ex.qs[ex.i], n = ex.qs.length;
  ex.answered = false;
  $('examProgress').textContent = `${ex.i + 1} / ${n}`;
  $('examBar').style.width = (ex.i / n) * 100 + '%';
  $('examSentence').innerHTML = blankHtml(q.w, q.en);
  exShown(q.w, q.e);
  $('examKo').textContent = q.ko;
  $('examKo').classList.remove('hidden');
  // 예문에서 모양이 바뀐 단어(disappeared, by myself 등)는 보기가 기본형이라는 것을 알려 준다
  const changed = boldText(q.en).toLowerCase() !== q.w[1].toLowerCase();
  const two = (blankHtml(q.w, q.en).match(/ex-blank/g) || []).length > 1; // as ~ as 처럼 빈칸이 두 곳
  $('examAsk').innerHTML = (two ? '빈칸 두 곳에 함께 들어갈 것을 고르세요.' : '빈칸에 알맞은 것을 고르세요.') + (changed ? '<small class="ex-note">보기는 기본형이에요. 예문에서는 모양이 바뀔 수 있어요.</small>' : '');
  $('examOpts').innerHTML = q.opts.map((o, i) => `<button type="button" class="ex-opt" data-a="${i}"><span class="ex-no">${'①②③④⑤'[i]}</span> ${escH(o[1])}</button>`).join('');
  $('examFeedback').classList.add('hidden');
  $('examNext').classList.add('hidden');
}

function answerExam(a) {
  if (ex.answered) return;
  ex.answered = true;
  const q = ex.qs[ex.i];
  const btns = [...$('examOpts').querySelectorAll('.ex-opt')];
  const ans = q.opts.indexOf(q.w);
  const right = +a === ans;
  btns.forEach((b, i) => b.classList.add(i === ans ? 'right' : String(i) === a ? 'wrong' : 'dim'));
  $('examSentence').innerHTML = boldHtml(q.en); // 정답을 넣은 문장으로
  const kind = right ? 'good' : 'bad';
  pfMark(q.w, kind, true); // 오답 노트·Day별 암기율 기록 (이어 풀기 기록은 건드리지 않음)
  ex.marks.push({ word: q.w, kind });
  $('examFeedback').innerHTML = `<p class="ex-res ${right ? 'ok' : 'no'}">${right ? '⭕ 정답!' : '❌ 오답'}</p>
    <p class="ex-mean"><b>${escH(q.w[1])}</b> <span class="say ex-say" data-say="${escH(plainText(q.en))}">🔊</span><br>이 예문에서: ${escH(q.mean)}</p>`;
  $('examFeedback').classList.remove('hidden');
  $('examNext').textContent = ex.i === ex.qs.length - 1 ? '🏁 결과 보기' : '다음 →';
  $('examNext').classList.remove('hidden');
  $('examNext').scrollIntoView({ behavior: 'smooth', block: 'end' }); // 채점 결과가 '다음' 버튼에 가리지 않게
}

function finishExam() {
  // 결과 화면은 카드 테스트와 같은 것을 쓴다
  quiz = { words: ex.qs.map((q) => q.w), marks: ex.marks, from: ex.from, blank: true, i: ex.marks.length };
  window.SITE_SUB = `${DIV.name} 예문 빈칸`;
  showResult();
}

$('examOpts').addEventListener('click', (e) => { const b = e.target.closest('.ex-opt'); if (b) answerExam(b.dataset.a); });
$('examFeedback').addEventListener('click', (e) => { const s = e.target.closest('[data-say]'); if (s) speak(s.dataset.say); });
$('examNext').addEventListener('click', () => {
  if (ex.i < ex.qs.length - 1) { ex.i++; renderExam(); window.scrollTo(0, 0); } else finishExam();
});
$('quitExam').addEventListener('click', () => {
  if (!ex.marks.length) { quizBack(); return; }
  if (confirm('예문 테스트를 그만하고 지금까지 결과를 볼까요?')) finishExam();
});
$('startExam').addEventListener('click', () => { if (!exNotReady() && needWords()) startExam(shuffle(pool()).slice(0, wantedCount())); });
$('startExCard').addEventListener('click', () => { if (!exNotReady() && needWords()) startExCard(shuffle(pool()).slice(0, wantedCount())); });

/* 💭 예문 카드: 카드 테스트 화면(app.js)을 그대로 쓰고 quiz.ex 에 단어마다 고른 예문을 담는다
   이어 풀기 기록은 쓰지 않는다 (카드 테스트를 풀다 멈춘 기록이 있어도 그대로 둔다) */
async function startExCard(words, from) {
  if (exNotReady()) return;
  if (!me()) { renderProfilePage(); return; }
  try { await loadExamples(); } catch (e) { alert('예문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  words = words.filter(hasEx);
  if (!words.length) { alert('이 범위에는 예문이 없어요.'); return; }
  quiz = { words, ex: words.map(pickExRot), i: 0, marks: [], revealed: false, from: from || 'home' };
  window.SITE_SUB = `${DIV.name} 예문 카드`;
  show('quiz');
  renderCard();
}

/* 💬 카드 테스트 뒷면 '예문 보기': 그 단어의 예문(뜻마다 하나)을 해석과 함께 보여 준다 */
$('exPeekBtn').addEventListener('click', async (e) => {
  e.stopPropagation();
  try { await loadExamples(); } catch (err) { alert('예문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  const list = EXAMPLES[WORD_IDX.get(quiz.words[quiz.i])] || [];
  $('exPeek').innerHTML = list.length
    ? list.map((x) => `<p><span class="ex-peek-en">${boldHtml(x[1])}</span><span class="ex-peek-ko">${escH(x[2])}</span></p>`).join('')
    : '<p class="ex-peek-ko">이 단어는 예문이 없어요.</p>';
  $('exPeekBtn').classList.add('hidden');
  $('exPeek').classList.remove('hidden');
});
$('exPeek').addEventListener('click', (e) => e.stopPropagation());

/* 🖨️ 예문 빈칸 시험지: 한 장에 최대 15문제 (예문 + 해석 + 보기 5개), 답안지는 번호와 정답
   예문이 길어 15문제가 다 안 들어가면, 안 들어가는 문제는 다음 장으로 넘긴다 (실제 높이를 재서 나눔) */
const EX_PER_PAGE = 15;
const EX_ANS_PER_PAGE = 100;
async function buildExSheet(words, root) {
  const qs = words.filter((w) => hasEx(w) && blankOk(w)).map((w) => makeQuestion(w));
  if (!qs.length) return null;
  const nums = '①②③④⑤';
  const two = (q) => (blankHtml(q.w, q.en).match(/ex-blank/g) || []).length > 1;
  const guide = '빈칸에 알맞은 것을 고르세요. 보기는 기본형이에요. (예문에서는 모양이 바뀔 수 있어요)' +
    (qs.some(two) ? ' 빈칸이 두 곳이면 함께 들어갈 것을 고르세요.' : '');
  const itemHtml = (n, q) => `<div class="exs-item">
      <p class="exs-en"><span class="n">${n}.</span><span>${blankHtml(q.w, q.en)}<span class="exs-ko">${escH(q.ko)}</span></span></p>
      <div class="exs-opts">${q.opts.map((o, i) => `<span>${nums[i]} ${escH(o[1])}</span>`).join('')}</div>
    </div>`;
  if (document.fonts && document.fonts.ready) await document.fonts.ready; // 글꼴이 다 읽힌 뒤에 재야 정확하다
  root.innerHTML = '';
  const pages = [];
  let page, list, cnt;
  const newPage = () => {
    page = document.createElement('div');
    page.className = 'page';
    page.innerHTML = `${pageHead('test', qs.length, '예문 빈칸')}<p class="exs-guide">${guide}</p><div class="exs-list"></div><div class="page-foot">시험지 0 / 0</div>`; // 쪽 번호 자리까지 넣고 재야 정확하다
    root.append(page);
    list = page.querySelector('.exs-list');
    cnt = 0;
    pages.push(page);
  };
  const fits = () => list.lastElementChild.getBoundingClientRect().bottom <= page.querySelector('.page-foot').getBoundingClientRect().top - 8;
  newPage();
  qs.forEach((q, i) => {
    if (cnt >= EX_PER_PAGE) newPage();
    list.insertAdjacentHTML('beforeend', itemHtml(i + 1, q));
    cnt++;
    if (cnt > 1 && !fits()) { const el = list.lastElementChild; newPage(); list.append(el); cnt = 1; }
  });
  pages.forEach((pg, i) => { pg.querySelector('.page-foot').textContent = `시험지 ${i + 1} / ${pages.length}`; });
  const blank = pages.length % 2 ? '<div class="page blank-page"><p>양면 인쇄용 빈 페이지</p></div>' : '';
  const ansPages = chunk(qs.map((q, i) => [i + 1, q]), EX_ANS_PER_PAGE);
  root.insertAdjacentHTML('beforeend', blank + ansPages.map((items, p) => `<div class="page">
      ${pageHead('answer', qs.length, '예문 빈칸 답안지')}
      <div class="exs-ans">${items.map(([n, q]) => `<div><span class="n">${n}.</span><b>${nums[q.opts.indexOf(q.w)]}</b> ${escH(q.w[1])}</div>`).join('')}</div>
      <div class="page-foot">답안지 ${p + 1} / ${ansPages.length}</div>
    </div>`).join(''));
  return { skipped: words.length - qs.length };
}
