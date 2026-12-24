// WORDS: [day, 영어, 한글 뜻] 목록 (words.js)
const $ = (id) => document.getElementById(id);
const DAYS = [...new Set(WORDS.map((w) => w[0]))].sort((a, b) => a - b);
const dayLabel = (d) => 'Day ' + String(d).padStart(2, '0');

/* 🔊 발음 듣기: 휴대폰에 들어 있는 읽어주기 기능(무료)을 쓴다 */
const CAN_SPEAK = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
if (!CAN_SPEAK) document.documentElement.classList.add('no-speak'); // 지원 안 하면 🔊 버튼을 숨긴다
// 읽기 좋게 다듬기: ⓝ·ⓥ-ing·~ 같은 기호와 [ ] 안 대체어는 빼고, ( )는 괄호만 뺀다
function sayText(t) {
  return String(t).split('=')[0]
    .replace(/\u2011/g, '-').replace(/[가-힣]+/g, ' ').replace(/\+/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ').replace(/[ⓐ-ⓩ](-ing)?/g, ' ').replace(/[~…]|\.\.\./g, ' ')
    .replace(/[()]/g, ' ').replace(/\//g, ', ').replace(/\s+/g, ' ').replace(/ ,/g, ',')
    .replace(/(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '').trim();
}
function speak(text) {
  if (!CAN_SPEAK) return;
  const u = new SpeechSynthesisUtterance(sayText(text));
  u.lang = 'en-US';
  u.rate = 0.9;
  const v = speechSynthesis.getVoices().find((x) => /^en(-|_)US/i.test(x.lang)) ||
            speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang));
  if (v) u.voice = v;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function show(id) {
  // 프로필 필수: 프로필 없이 첫 화면으로 가려 하면 프로필 만들기 화면으로 (profile.js)
  if (id === 'home' && typeof me === 'function' && !me()) { renderProfilePage(); return; }
  ['home', 'quiz', 'result', 'sheet', 'profilePage', 'notePage', 'quick', 'exam'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
  window.scrollTo(0, 0);
}

/* ---------- 시작 화면 ---------- */
function fillDays() {
  for (const sel of [$('dayFrom'), $('dayTo')]) {
    sel.innerHTML = DAYS.map((d) => `<option value="${d}">${dayLabel(d)}</option>`).join('');
  }
  $('dayFrom').value = DAYS[0];
  $('dayTo').value = DAYS[0];
}

function range() {
  let a = +$('dayFrom').value, b = +$('dayTo').value;
  if (a > b) [a, b] = [b, a];
  return [a, b];
}

// Day별 암기율에서 여러 Day를 골랐을 때 (예: 19, 29, 30). 비어 있으면 시작~끝 범위를 쓴다
let pickDays = new Set();
// 고른 Day 목록을 짧게: [19, 29, 30] → "19, 29~30"
function dayListText(days) {
  const runs = [];
  for (const d of [...days].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1];
    if (last && d === last[1] + 1) last[1] = d; else runs.push([d, d]);
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}~${b}`)).join(', ');
}
// 범위 고르는 방법: 'pick' 직접 고르기(암기율 표에서 Day 누르기) / 'range' 연속 범위(시작~끝)
let rangeMode = 'pick'; // 기본값: 직접 고르기
function setRangeMode(m) {
  rangeMode = m;
  document.querySelectorAll('#rangeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  $('pickBox').classList.toggle('hidden', m !== 'pick');
  $('rangeRow').classList.toggle('hidden', m !== 'range');
  if (typeof syncDayPicks === 'function') syncDayPicks(); // 암기율 칸 체크 표시 맞추기 (profile.js)
  updateCount();
}
function setPickDays(days) {
  pickDays = new Set(days);
  $('pickText').textContent = pickDays.size ? dayListText(pickDays) : '아직 없어요';
  $('pickClear').classList.toggle('hidden', !pickDays.size);
  $('pickInfo').classList.toggle('hidden', !pickDays.size);
  if (typeof syncDayPicks === 'function') syncDayPicks();
  updateCount();
}

function pool() {
  const [a, b] = range();
  const inRange = rangeMode === 'pick' ? (w) => pickDays.has(w[0]) : (w) => w[0] >= a && w[0] <= b;
  return WORDS.filter(inRange);
}
function rangeText() {
  const [a, b] = range();
  const days = rangeMode === 'pick' ? `Day ${dayListText(pickDays)}`
    : a === b ? dayLabel(a) : `${dayLabel(a)} ~ ${dayLabel(b)}`;
  return days;
}

function updateCount() {
  const n = pool().length;
  $('poolCount').textContent = n;
  $('count').max = n;
  const c = +$('count').value;
  $('useCount').textContent = Math.min(Math.max(0, Math.floor(c) || 0), n); // 실제로 나올 문제 수 / 선택된 범위의 단어 수
  $('pickWarn').classList.toggle('hidden', !(rangeMode === 'pick' && pickDays.size === 0));
  $('countWarn').innerHTML = ''; // 앞 숫자(나올 문제 수)/뒤 숫자(범위 단어 수)로 보여 주므로 따로 안내하지 않음
}

function wantedCount() {
  const n = pool().length;
  const c = Math.floor(+$('count').value) || 0;
  return Math.max(1, Math.min(c, n));
}

$('dayFrom').addEventListener('change', () => {
  if (+$('dayTo').value < +$('dayFrom').value) $('dayTo').value = $('dayFrom').value;
  setRangeMode('range');
});
$('dayTo').addEventListener('change', () => {
  if (+$('dayFrom').value > +$('dayTo').value) $('dayFrom').value = $('dayTo').value;
  setRangeMode('range');
});
$('pickClear').addEventListener('click', () => setPickDays([]));
$('rangeSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) setRangeMode(b.dataset.mode);
});
$('count').addEventListener('input', updateCount);
document.querySelectorAll('.chip[data-n]').forEach((b) =>
  b.addEventListener('click', () => { $('count').value = b.dataset.n; updateCount(); })
);
document.querySelectorAll('.step-btn').forEach((b) =>
  b.addEventListener('click', () => {
    const n = pool().length;
    const c = (Math.floor(+$('count').value) || 0) + +b.dataset.d;
    $('count').value = n ? Math.max(1, Math.min(c, n)) : Math.max(1, c); // 아직 범위를 안 골랐으면 그대로 더하기만
    updateCount();
  })
);
$('allBtn').addEventListener('click', () => { $('count').value = pool().length; updateCount(); });

/* ---------- 카드 테스트 ---------- */
// 단어를 보고 뜻을 떠올린 뒤, 정답을 확인하고 스스로 맞음 / 헷갈림 / 틀림을 고른다
let quiz = null;

// from: 테스트를 시작한 화면 ('home' 첫 화면 / 'note' 오답 노트) — 그만하기·결과 화면에서 그 화면으로 돌아간다
function startQuiz(words, from) {
  if (!words.length) return;
  if (!pfBeforeStart()) return; // 이어 풀던 테스트가 있으면 확인 (profile.js)
  quiz = { words, i: 0, marks: [], revealed: false, from: from || 'home' };
  window.SITE_SUB = `${DIV.name} 카드 테스트`; // 결과 이미지 부제목
  pfStart(quiz);
  show('quiz');
  renderCard();
}

function renderCard() {
  const total = quiz.words.length;
  $('undoBtn').classList.toggle('hidden', quiz.i === 0);
  const w = quiz.words[quiz.i];
  quiz.revealed = false;
  $('progressText').textContent = `${quiz.i + 1} / ${total}`;
  $('progressBar').style.width = (quiz.i / total) * 100 + '%';
  $('flashcard').classList.toggle('ex-mode', !!quiz.ex);
  $('fcTitle').textContent = quiz.ex ? '예문 카드' : '카드 테스트';
  if (quiz.ex) { // 📖 예문 카드 (exam.js): 앞면 = 예문 + 질문, 뒷면 = 뜻 + 해석
    const [mean, en, ko] = quiz.ex[quiz.i];
    exShown(quiz.words[quiz.i], quiz.ex[quiz.i]); // 다음에는 이 단어의 다른 예문이 나오게
    $('qWord').innerHTML = `<p class="ex-sentence">${boldHtml(en)}</p><p class="ex-q">여기서 <b class="ex-hl">${escH(boldText(en))}</b>의 뜻은?</p>`;
    $('qMeaning').innerHTML = `<span class="ex-ans">${escH(mean)}</span><span class="ex-ko">${escH(ko)}</span>`;
  } else {
    $('qWord').textContent = w[1];
    $('qMeaning').textContent = w[2];
  }
  $('qMeaning').classList.add('hidden');
  $('tapHint').classList.remove('hidden');
  $('flashcard').classList.remove('revealed');
  $('markBtns').classList.add('hidden');
  $('exPeekBtn').classList.add('hidden');
  $('exPeek').classList.add('hidden');
}

function reveal() {
  if (quiz.revealed) return;
  quiz.revealed = true;
  quiz.revealedAt = Date.now(); // 뜻이 나온 직후 같은 자리를 한 번 더 눌러 실수로 표시되지 않게
  $('qMeaning').classList.remove('hidden');
  $('tapHint').classList.add('hidden');
  $('flashcard').classList.add('revealed');
  $('markBtns').classList.remove('hidden');
  if (DIV.ex && !quiz.ex) $('exPeekBtn').classList.remove('hidden'); // 💬 예문 보기 (exam.js)
}

// ↶ 이전 카드: 방금 누른 ✅⭐❌를 취소하고 그 카드로 돌아간다 (뜻이 보이는 상태로)
function undoMark() {
  if (!quiz || !quiz.marks.length) return;
  const m = quiz.marks.pop();
  pfUnmark(m.word, m.kind, m.prevOk, !!quiz.ex);
  quiz.i--;
  renderCard();
  reveal();
  quiz.revealedAt = 0; // 되돌린 카드는 바로 다시 고를 수 있게
}

function mark(kind) {
  if (!quiz.revealed) return;
  if (Date.now() - (quiz.revealedAt || 0) < 350) return; // 카드를 누르자마자(0.35초 안) 버튼이 눌린 건 무시
  const prevOk = pfMark(quiz.words[quiz.i], kind, !!quiz.ex); // 프로필 기록: 오답 노트, Day별 진도, 이어서 풀기
  quiz.marks.push({ word: quiz.words[quiz.i], kind, prevOk });
  quiz.i++;
  if (quiz.i >= quiz.words.length) showResult();
  else renderCard();
}

$('flashcard').addEventListener('click', reveal);
$('speakBtn').addEventListener('click', (e) => { e.stopPropagation(); speak(quiz.ex ? quiz.ex[quiz.i][1].replace(/\*/g, '') : quiz.words[quiz.i][1]); });
$('undoBtn').addEventListener('click', (e) => { e.stopPropagation(); undoMark(); });
document.querySelectorAll('.mark').forEach((b) =>
  b.addEventListener('click', (e) => { e.stopPropagation(); mark(b.dataset.mark); })
);

document.addEventListener('keydown', (e) => {
  if ($('quiz').classList.contains('hidden')) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); }
  else if (e.key === '1') mark('good');
  else if (e.key === '2') mark('save');
  else if (e.key === '3') mark('bad');
  else if (e.key === 'Backspace') { e.preventDefault(); undoMark(); }
});

$('quitQuiz').addEventListener('click', () => {
  if (!quiz.marks.length) { if (!quiz.ex) pfFinish(); quizBack(); return; }
  if (confirm('테스트를 그만하고 지금까지 결과를 볼까요?')) showResult();
});

const TAG = { bad: '❌', save: '⭐' };

function showResult() {
  $('goHome').textContent = quiz.from === 'note' ? '오답 노트로' : '처음으로';
  if (quiz.blank || quiz.ex) renderProfileCard(); // 예문 테스트는 이어 풀기 기록과 상관없음
  else pfFinish(); // 다 풀었으니 이어서 풀기 기록은 지운다
  if (quiz.marks.length === quiz.words.length) pfCompleted(); // 끝까지 다 풀었을 때만 오늘 공부한 날로 기록
  const total = quiz.marks.length;
  const n = (k) => quiz.marks.filter((m) => m.kind === k).length;
  const good = n('good'), save = n('save'), bad = n('bad');
  $('totalText').textContent = `총 ${total}문제`;
  $('cntGood').textContent = good;
  $('cntSave').textContent = save;
  $('cntBad').textContent = bad;
  $('perfectMsg').classList.toggle('hidden', save + bad > 0);

  // 틀린 단어 먼저, 그다음 헷갈린 단어
  const review = [...quiz.marks.filter((m) => m.kind === 'bad'), ...quiz.marks.filter((m) => m.kind === 'save')];
  quiz.review = review.map((m) => m.word);
  quiz.reviewMarks = review;
  quiz.counts = { good, save, bad };
  $('reviewWrap').classList.toggle('hidden', review.length === 0);
  $('retryReview').classList.toggle('hidden', review.length === 0);
  $('reviewCount').textContent = `${review.length}개`;
  $('reviewList').innerHTML = '';
  for (const m of review) {
    const tr = document.createElement('tr');
    [[TAG[m.kind], 'tag'], [m.word[1], 'en'], [m.word[2], 'ko']].forEach(([t, cls]) => {
      const td = document.createElement('td');
      td.className = cls;
      td.textContent = t;
      tr.append(td);
    });
    $('reviewList').append(tr);
  }
  show('result');
  showReviewImage(review, quiz.counts);
}

// 범위에 단어가 없으면(Day를 안 골랐으면) 안내하고 범위 선택 칸으로 보낸다
function needWords() {
  if (pool().length) return true;
  alert(rangeMode === 'pick' ? '먼저 Day별 암기율 표에서 Day를 선택해 주세요.' : '선택한 범위에 단어가 없어요.');
  $('rangeCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  return false;
}
$('startTest').addEventListener('click', () => { if (needWords()) startQuiz(shuffle(pool()).slice(0, wantedCount())); });
$('retryReview').addEventListener('click', () => {
  if (quiz.ex) startExCard(shuffle(quiz.review), quiz.from); // 예문 카드 → 예문 카드로 다시
  else if (quiz.blank) startExam(shuffle(quiz.review), quiz.from); // 예문 빈칸 → 예문 빈칸으로 다시
  else startQuiz(shuffle(quiz.review), quiz.from);
});
function quizBack() { if (quiz && quiz.from === 'note' && me()) renderNotePage(false); else show('home'); }
$('goHome').addEventListener('click', quizBack);
// 결과를 이미지로 그려서 결과 화면에 바로 보여준다 (꾹 눌러 저장)
let imgJob = 0;
async function showReviewImage(review, counts) {
  const job = ++imgJob;
  $('resultSummary').classList.remove('hidden');
  $('reviewWrap').classList.toggle('hidden', review.length === 0);
  $('reviewImgWrap').classList.add('hidden');
  if (!review.length) return;
  const hasCat = typeof CATS !== 'undefined' && typeof catOf === 'function';
  const rows = review.map((m) => ({
    kind: m.kind, en: m.word[1], ko: m.word[2], cat: hasCat ? CATS[catOf(m.word[0])] : '',
  }));
  try {
    const cv = await drawReviewImage(rows, counts);
    if (job !== imgJob) return; // 그사이 다른 결과로 바뀌었으면 버린다
    $('reviewImg').src = cv.toDataURL('image/png');
    $('resultSummary').classList.add('hidden');
    $('reviewWrap').classList.add('hidden');
    $('reviewImgWrap').classList.remove('hidden');
  } catch (e) {
    // 이미지를 못 만들면 원래 목록을 그대로 보여준다
  }
}

/* ---------- 시험지 만들기 ---------- */
const TEST_PER_PAGE = 50;   // 2단 x 25줄
const ANSWER_PER_PAGE = 50; // 2단 x 25줄 (시험지와 같게)

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

function pageHead(kind, total, tag) {
  const info = kind === 'test'
    ? `<span>이름 <span class="blank"></span></span><span>점수 <span class="blank"></span> / ${total}</span>`
    : '';
  return `
    <div class="page-head">
      <div class="title-row">
        <h3>단어왕 ${esc(DIV.name)} <span class="range">${esc(noteSheet ? noteSheet.label : rangeText())}</span></h3>
        <span class="tag">${tag || (kind === 'test' ? '시험지' : '답안지')}</span>
      </div>
      <div class="info-row">
        <span>${total}문항</span>
        ${info}
      </div>
    </div>`;
}

function buildPages(words, kind) {
  const per = kind === 'test' ? TEST_PER_PAGE : ANSWER_PER_PAGE;
  const pages = chunk(words.map((w, i) => [i + 1, w]), per);
  return pages.map((items, p) => {
    const half = Math.ceil(per / 2);
    const cols = [items.slice(0, half), items.slice(half)];
    const colHtml = cols.map((c) => `<div class="col">${c.map(([n, w]) =>
      kind === 'test'
        ? `<div class="item"><span class="n">${n}.</span><span class="en">${esc(w[1])}</span></div>`
        : `<div class="ans-item"><span class="n">${n}.</span><span class="en">${esc(w[1])}</span><span class="ko">${esc(w[2])}</span></div>`
    ).join('')}</div>`).join('');
    return `<div class="page">
      ${pageHead(kind, words.length)}
      <div class="page-cols">${colHtml}</div>
      <div class="page-foot">${kind === 'test' ? '시험지' : '답안지'} ${p + 1} / ${pages.length}</div>
    </div>`;
  }).join('');
}

// 오답 노트로 만든 시험지: 정해진 단어 목록과 머리글 (null이면 보통 시험지)
let noteSheet = null; // { words, label }
// 시험지 종류: 'word' 단어 시험지 / 'ex' 예문 빈칸 시험지 (예문이 있는 부문만, exam.js)
let sheetKind = 'word';
async function makeSheet() {
  const words = noteSheet ? shuffle(noteSheet.words) : shuffle(pool()).slice(0, wantedCount());
  show('sheet');
  $('sheetKind').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === sheetKind));
  $('sheetNote').classList.add('hidden');
  if (sheetKind === 'ex') {
    // 다른 브라우저로 넘어와 바로 여는 경우: exam.js 가 아직 안 읽혔으면 기다린다
    if (typeof loadExamples === 'undefined') await new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }));
    try { await loadExamples(); } catch (e) { alert('예문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); sheetKind = 'word'; return makeSheet(); }
    const r = await buildExSheet(words, $('pages'));
    if (!r) { alert('고른 단어가 전치사·접속사뿐이라 예문 빈칸 시험지를 만들 수 없어요.\n(빈칸에 답이 여러 개가 될 수 있어서 빼고 있어요)'); sheetKind = 'word'; return makeSheet(); }
    if (r.skipped) {
      $('sheetNote').textContent = `전치사·접속사 ${r.skipped}개는 빠졌어요. (빈칸에 답이 여러 개가 될 수 있어서)`;
      $('sheetNote').classList.remove('hidden');
    }
    return;
  }
  // 시험지 쪽수가 홀수면 빈 페이지를 한 장 넣어서, 양면 인쇄 때 답안지가 새 종이에서 시작하게 한다
  const testPages = Math.ceil(words.length / TEST_PER_PAGE);
  const blank = testPages % 2 ? '<div class="page blank-page"><p>양면 인쇄용 빈 페이지</p></div>' : '';
  $('pages').innerHTML = buildPages(words, 'test') + blank + buildPages(words, 'answer');
}
function makeNoteSheet(words, label) {
  noteSheet = { words, label };
  makeSheet();
}

$('makeSheet').addEventListener('click', () => { if (!needWords()) return; noteSheet = null; makeSheet(); });
$('reshuffle').addEventListener('click', makeSheet);
$('sheetKind').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.dataset.k === sheetKind) return;
  if (b.dataset.k === 'ex' && !DIV.ex) { alert('예문 빈칸 시험지는 준비 중이에요.\n조금만 기다려 주세요!'); return; }
  sheetKind = b.dataset.k;
  makeSheet();
});
$('sheetBack').addEventListener('click', () => { if (noteSheet && me()) renderNotePage(false); else show('home'); });

/* ---------- 인쇄 / PDF 저장 ----------
   카카오톡, 네이버 앱 등 앱 안의 브라우저는 인쇄 기능이 없어서
   크롬이나 사파리 같은 일반 브라우저로 열어 준다. */
const UA = navigator.userAgent;
const IN_APP = {
  kakao: /KAKAOTALK/i.test(UA),
  line: /\bLine\//i.test(UA),
  other: /NAVER\(inapp|DaumApps|Instagram|FBAN|FBAV|everytimeApp|BAND\//i.test(UA),
};

// 지금 고른 범위와 개수를 주소에 담아서, 새 브라우저에서 바로 시험지가 열리게 한다
function sheetUrl() {
  const [a, b] = range();
  const u = new URL(location.href);
  u.hash = '';
  if (noteSheet) {
    const idx = noteSheet.words.map((w) => WORDS.indexOf(w)).filter((i) => i >= 0);
    u.search = `?d=${D}&sheet=1&w=${idx.join(',')}&label=${encodeURIComponent(noteSheet.label)}` + (sheetKind === 'ex' ? '&kind=ex' : '');
    return u.toString();
  }
  u.search = `?d=${D}&sheet=1&from=${a}&to=${b}&n=${wantedCount()}` +
    (rangeMode === 'pick' ? `&days=${[...pickDays].join(',')}` : '') + (sheetKind === 'ex' ? '&kind=ex' : '');
  return u.toString();
}

$('printBtn').addEventListener('click', () => {
  if (IN_APP.kakao) {
    alert('카카오톡 안에서는 인쇄가 안 돼서 다른 브라우저로 열게요.\n열린 화면에서 다시 “인쇄 / PDF 저장”을 눌러 주세요.');
    location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(sheetUrl());
    return;
  }
  if (IN_APP.line) {
    location.href = sheetUrl() + '&openExternalBrowser=1';
    return;
  }
  if (IN_APP.other || typeof window.print !== 'function') {
    alert('이 앱 안에서는 인쇄가 안 돼요.\n화면 오른쪽 위(또는 아래)의 ⋮ / ··· 메뉴에서 “다른 브라우저로 열기”를 누른 뒤 다시 시도해 주세요.');
    return;
  }
  window.print();
});

fillDays();
updateCount();

// 공지 (index.html 위쪽 NOTICE): 범위가 적혀 있으면 '이 범위 선택'으로 바로 고른다
(function setupNotice() {
  const n = NOTICE[D];
  if (!n || !n.text) return;
  $('noticeText').textContent = n.text;
  $('notice').classList.remove('hidden');
  if (!(DAYS.includes(+n.from) && DAYS.includes(+n.to))) return;
  $('noticeBtn').classList.remove('hidden');
  $('noticeBtn').addEventListener('click', () => {
    $('dayFrom').value = n.from;
    $('dayTo').value = n.to;
    setRangeMode('range');
    $('rangeCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();

// 주소에 시험지 정보가 있으면 (다른 브라우저로 넘어온 경우) 바로 시험지를 연다
(function openSheetFromUrl() {
  const q = new URLSearchParams(location.search);
  if (!q.get('sheet')) return;
  if (q.get('kind') === 'ex' && DIV.ex) sheetKind = 'ex';
  if (q.get('w')) { // 오답 노트 시험지
    const ws = q.get('w').split(',').map(Number).map((i) => WORDS[i]).filter(Boolean);
    makeNoteSheet(ws, q.get('label') || '오답 노트');
    history.replaceState(null, '', location.pathname + '?d=' + D);
    return;
  }
  const a = +q.get('from'), b = +q.get('to'), n = +q.get('n');
  if (DAYS.includes(a)) $('dayFrom').value = a;
  if (DAYS.includes(b)) $('dayTo').value = b;
  if (n > 0) $('count').value = n;
  const days = (q.get('days') || '').split(',').map(Number).filter((d) => DAYS.includes(d));
  if (days.length) { setPickDays(days); setRangeMode('pick'); } else setRangeMode('range'); // 연속 범위로 만든 시험지
  updateCount();
  makeSheet();
  history.replaceState(null, '', location.pathname + '?d=' + D);
})();
