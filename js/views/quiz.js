import { ALL_KANA, getKanaList } from "../data/kanaData.js";
import { getAllProgress, recordQuizAnswer } from "../storage.js";
import { speak } from "../tts.js";
import { setHeader, setActiveTab, escapeHtml } from "../ui.js";

const QUIZ_LENGTHS = [10, 20];

function weightedSample(items, weights, n) {
  // 加權抽樣（不重複）：key = random ^ (1/weight)，取 key 最大的 n 筆
  const keyed = items.map((item, i) => ({
    item,
    key: Math.pow(Math.random(), 1 / Math.max(0.5, weights[i])),
  }));
  keyed.sort((a, b) => b.key - a.key);
  return keyed.slice(0, n).map((k) => k.item);
}

function buildPool(scope) {
  if (scope === "hiragana") return getKanaList("hiragana");
  if (scope === "katakana") return getKanaList("katakana");
  return ALL_KANA;
}

function pickDistractors(pool, correct, count) {
  const candidates = pool.filter((k) => k.character !== correct.character && k.type === correct.type);
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

let session = null; // { questions: [{kana, mode}], index, correctCount, results: [] }

function buildQuestions(scope, length) {
  const pool = buildPool(scope);
  const progress = getAllProgress();
  const weights = pool.map((k) => progress[`${k.type}:${k.character}`]?.weight ?? 1);
  const chosen = weightedSample(pool, weights, Math.min(length, pool.length));
  return chosen.map((kana) => ({
    kana,
    mode: Math.random() < 0.5 ? "char-to-romaji" : "audio-to-char",
  }));
}

function renderStartScreen(root) {
  setHeader("測驗複習", { showBack: false });
  setActiveTab("quiz");
  root.innerHTML = `
    <div class="card">
      <h2>選擇測驗範圍</h2>
      <div class="type-toggle" id="scope-toggle">
        <button data-scope="hiragana" class="active">平假名</button>
        <button data-scope="katakana">片假名</button>
        <button data-scope="all">混合</button>
      </div>
    </div>
    <div class="card">
      <h2>題數</h2>
      <div class="type-toggle" id="length-toggle">
        ${QUIZ_LENGTHS.map((n, i) => `<button data-len="${n}" class="${i === 0 ? "active" : ""}">${n} 題</button>`).join("")}
      </div>
    </div>
    <div class="card">
      <p style="color:var(--color-ink-soft); font-size:0.85rem; line-height:1.6; margin:0;">
        題型會隨機出現「看假名選發音」或「聽發音選假名」兩種。答錯的假名之後會更常出現，幫助加強記憶。
      </p>
    </div>
    <button id="start-quiz" class="btn btn-primary btn-block">開始測驗</button>
  `;

  let scope = "hiragana";
  let length = QUIZ_LENGTHS[0];

  root.querySelectorAll("#scope-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      root.querySelectorAll("#scope-toggle button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      scope = btn.dataset.scope;
    });
  });
  root.querySelectorAll("#length-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      root.querySelectorAll("#length-toggle button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      length = Number(btn.dataset.len);
    });
  });

  document.getElementById("start-quiz").addEventListener("click", () => {
    session = {
      questions: buildQuestions(scope, length),
      index: 0,
      correctCount: 0,
    };
    renderQuestion(root);
  });
}

function renderQuestion(root) {
  const q = session.questions[session.index];
  const pool = buildPool("all");
  const distractors = pickDistractors(pool, q.kana, 3);
  const options = shuffle([q.kana, ...distractors]);

  setHeader("測驗複習", { showBack: false });

  const promptHtml =
    q.mode === "char-to-romaji"
      ? `<div class="prompt-char">${escapeHtml(q.kana.character)}</div><div class="prompt-hint">請選出正確的羅馬拼音</div>`
      : `<div class="prompt-hint" style="margin-bottom:10px;">請聽發音，選出正確的假名</div><button id="quiz-play" class="play-btn-lg">🔊</button>`;

  const optionsHtml = options
    .map((opt) => {
      const label = q.mode === "char-to-romaji" ? opt.romaji : opt.character;
      return `<button class="quiz-option" data-char="${escapeHtml(opt.character)}" data-type="${opt.type}">${escapeHtml(label)}</button>`;
    })
    .join("");

  root.innerHTML = `
    <div class="quiz-progress">第 ${session.index + 1} / ${session.questions.length} 題　答對 ${session.correctCount} 題</div>
    <div class="quiz-question">${promptHtml}</div>
    <div class="quiz-options">${optionsHtml}</div>
  `;

  if (q.mode === "audio-to-char") {
    const playIt = () => speak(q.kana.character, { audioUrl: q.kana.audioUrl });
    document.getElementById("quiz-play").addEventListener("click", playIt);
    setTimeout(playIt, 300);
  }

  let answered = false;
  root.querySelectorAll(".quiz-option").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (answered) return;
      answered = true;
      const isCorrect = btn.dataset.char === q.kana.character;
      recordQuizAnswer(q.kana.type, q.kana.character, isCorrect);
      if (isCorrect) session.correctCount++;

      root.querySelectorAll(".quiz-option").forEach((b) => {
        if (b.dataset.char === q.kana.character) b.classList.add("correct");
        else if (b === btn) b.classList.add("wrong");
      });

      setTimeout(() => {
        session.index++;
        if (session.index >= session.questions.length) {
          renderResult(root);
        } else {
          renderQuestion(root);
        }
      }, 900);
    });
  });
}

function renderResult(root) {
  setHeader("測驗結果", { showBack: false });
  const total = session.questions.length;
  const correct = session.correctCount;
  const pct = Math.round((correct / total) * 100);
  root.innerHTML = `
    <div class="quiz-result-banner">
      <div class="score">${correct} / ${total}</div>
      <p style="color:var(--color-ink-soft);">答對率 ${pct}%</p>
    </div>
    <button id="retry-quiz" class="btn btn-primary btn-block">再測一次</button>
  `;
  document.getElementById("retry-quiz").addEventListener("click", () => {
    session = null;
    renderStartScreen(root);
  });
}

export function renderQuiz(root) {
  session = null;
  renderStartScreen(root);
}
