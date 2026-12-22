/* 📖 예문 테스트: 예문 단어장의 문장으로 자동 출제, 바로 채점
   - 유형 1 뜻 O/X: 예문 속 강조 단어의 뜻이 맞는지 (맞는 뜻 또는 다른 단어의 뜻이 나온다)
   - 유형 2 빈칸 5지선다: 예문의 강조 단어 자리가 빈칸, 해석을 보고 고른다
   - 고른 범위에서 단어마다 예문 하나씩. 맞으면 ✅, 틀리면 ❌ (오답 노트에 들어감)
   - 예문 데이터(words/부문-ex.js)는 이 버튼을 누를 때만 불러온다 → 평소에는 가볍다
   - 오답 보기는 같은 Day의 다른 단어에서 고르고, 뜻이 같은 단어(under/below 등)는 빼서 정답이 두 개가 되지 않게 한다 */

let ex = null; // { qs: [문제], i, marks: [{ word, kind }], answered }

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
const posOf = (w) => (w[2].match(/^\[([^\]]+)\]/) || [])[1] || '';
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
const sameMeaning = (a, b) => { const B = coresOf(b); return [...coresOf(a)].some((c) => B.has(c)); };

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
  const hits = (t) => t.toLowerCase().split(/[^a-z']+/).filter(Boolean).some((x) => head.includes(x));
  const bolds = parts.filter((p) => p.bold);
  const someHit = bolds.some((p) => hits(p.t));
  return parts.map((p) => {
    if (!p.bold) return escH(p.t);
    if (someHit && !hits(p.t)) return `<b class="ex-keep">${escH(p.t)}</b>`;
    const m = p.t.match(/^(.*?)([.,!?;:]*)$/);
    return `<span class="ex-blank">${'\u00a0'.repeat(10)}</span>${escH(m[2])}`;
  }).join('');
}
const boldHtml = (en) => exParts(en).map((p) => (p.bold ? `<b class="ex-hl">${escH(p.t)}</b>` : escH(p.t))).join('');
const boldText = (en) => exParts(en).filter((p) => p.bold).map((p) => p.t.replace(/[.,!?;:]+$/, '')).join(' … ');
const plainText = (en) => en.replace(/\*/g, '');

function makeQuestion(w) {
  const list = EXAMPLES[WORD_IDX.get(w)];
  const e = list[Math.floor(Math.random() * list.length)];
  const [mean, en, ko] = e;
  // 전치사·접속사는 빈칸에 다른 보기(that, when 등)도 문법상 들어갈 수 있어서 뜻 O/X로만 낸다
  const oxOnly = /^(전|접|관대)/.test(posOf(w));
  if (oxOnly || Math.random() < 0.5) {
    // 뜻 O/X: 반은 맞는 뜻, 반은 다른 단어의 뜻
    const truth = Math.random() < 0.5;
    let shown = mean;
    if (!truth) {
      const d = distractors(w, 1)[0];
      if (!d) return { type: 'ox', w, mean, en, ko, shown: mean, truth: true };
      const dl = EXAMPLES[WORD_IDX.get(d)];
      shown = dl[Math.floor(Math.random() * dl.length)][0];
    }
    return { type: 'ox', w, mean, en, ko, shown, truth };
  }
  const opts = shuffle([w, ...distractors(w, 4)]);
  return { type: 'blank', w, mean, en, ko, opts };
}

async function startExam(words, from) {
  if (!me()) { renderProfilePage(); return; }
  try { await loadExamples(); } catch (e) { alert('예문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  const usable = words.filter((w) => (EXAMPLES[WORD_IDX.get(w)] || []).length);
  if (!usable.length) { alert('이 범위에는 예문이 없어요.'); return; }
  ex = { qs: usable.map(makeQuestion), i: 0, marks: [], answered: false, from: from || 'home' };
  show('exam');
  renderExam();
}

function renderExam() {
  const q = ex.qs[ex.i], n = ex.qs.length;
  ex.answered = false;
  $('examProgress').textContent = `${ex.i + 1} / ${n}`;
  $('examBar').style.width = (ex.i / n) * 100 + '%';
  $('examType').textContent = q.type === 'ox' ? '뜻 O / X' : '빈칸 고르기';
  $('examSentence').innerHTML = q.type === 'ox' ? boldHtml(q.en) : blankHtml(q.w, q.en);
  $('examKo').textContent = q.ko;
  $('examKo').classList.toggle('hidden', q.type === 'ox'); // O/X는 해석이 답이 되므로 채점 뒤에 보여 준다
  if (q.type === 'ox') {
    $('examAsk').innerHTML = `여기서 <b class="ex-hl">${escH(boldText(q.en))}</b>의 뜻이<br>「<b>${escH(q.shown)}</b>」 맞나요?`;
    $('examOpts').className = 'ex-opts ox';
    $('examOpts').innerHTML = '<button type="button" class="ex-opt" data-a="o">⭕ 맞아요</button><button type="button" class="ex-opt" data-a="x">❌ 아니에요</button>';
  } else {
    $('examAsk').textContent = '빈칸에 알맞은 것을 고르세요.';
    $('examOpts').className = 'ex-opts five';
    $('examOpts').innerHTML = q.opts.map((o, i) => `<button type="button" class="ex-opt" data-a="${i}"><span class="ex-no">${'①②③④⑤'[i]}</span> ${escH(o[1])}</button>`).join('');
  }
  $('examFeedback').classList.add('hidden');
  $('examNext').classList.add('hidden');
}

function answerExam(a) {
  if (ex.answered) return;
  ex.answered = true;
  const q = ex.qs[ex.i];
  const btns = [...$('examOpts').querySelectorAll('.ex-opt')];
  let right;
  if (q.type === 'ox') {
    right = (a === 'o') === q.truth;
    btns.forEach((b) => b.classList.add(b.dataset.a === (q.truth ? 'o' : 'x') ? 'right' : b.dataset.a === a ? 'wrong' : 'dim'));
  } else {
    const ans = q.opts.indexOf(q.w);
    right = +a === ans;
    btns.forEach((b, i) => b.classList.add(i === ans ? 'right' : String(i) === a ? 'wrong' : 'dim'));
    $('examSentence').innerHTML = boldHtml(q.en); // 정답을 넣은 문장으로
  }
  const kind = right ? 'good' : 'bad';
  pfMark(q.w, kind, true); // 오답 노트·Day별 암기율 기록 (이어 풀기 기록은 건드리지 않음)
  ex.marks.push({ word: q.w, kind });
  $('examKo').classList.remove('hidden');
  $('examFeedback').innerHTML = `<p class="ex-res ${right ? 'ok' : 'no'}">${right ? '⭕ 정답!' : '❌ 오답'}</p>
    <p class="ex-mean"><b>${escH(q.w[1])}</b> <span class="say ex-say" data-say="${escH(plainText(q.en))}">🔊</span><br>이 예문에서: ${escH(q.mean)}</p>`;
  $('examFeedback').classList.remove('hidden');
  $('examNext').textContent = ex.i === ex.qs.length - 1 ? '🏁 결과 보기' : '다음 →';
  $('examNext').classList.remove('hidden');
  $('examNext').scrollIntoView({ behavior: 'smooth', block: 'end' }); // 채점 결과가 '다음' 버튼에 가리지 않게
}

function finishExam() {
  // 결과 화면은 카드 테스트와 같은 것을 쓴다
  quiz = { words: ex.qs.map((q) => q.w), marks: ex.marks, from: 'exam', i: ex.marks.length };
  window.SITE_SUB = `${DIV.name} 예문 테스트`;
  showResult();
}

$('examOpts').addEventListener('click', (e) => { const b = e.target.closest('.ex-opt'); if (b) answerExam(b.dataset.a); });
$('examFeedback').addEventListener('click', (e) => { const s = e.target.closest('[data-say]'); if (s) speak(s.dataset.say); });
$('examNext').addEventListener('click', () => {
  if (ex.i < ex.qs.length - 1) { ex.i++; renderExam(); window.scrollTo(0, 0); } else finishExam();
});
$('quitExam').addEventListener('click', () => {
  if (!ex.marks.length) { show('home'); return; }
  if (confirm('예문 테스트를 그만하고 지금까지 결과를 볼까요?')) finishExam();
});
$('startExam').addEventListener('click', () => { if (needWords()) startExam(shuffle(pool()).slice(0, wantedCount())); });
