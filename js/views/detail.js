import { findKana, getKanaList, CATEGORY_LABELS } from "../data/kanaData.js";
import { getStrokeLayout } from "../strokeData.js";
import { speak } from "../tts.js";
import { getEntry, markLearned, markPracticed } from "../storage.js";
import { setHeader, setActiveTab, navigate, escapeHtml } from "../ui.js";

let strokeState = { step: 1, total: 0, playing: false, timer: null };

function buildStrokeSvg(layout) {
  const paths = layout.strokes
    .map(
      (s, i) =>
        `<path class="stroke" data-idx="${i}" d="${s.d}" transform="${s.transform}" fill="none" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");
  return `<svg viewBox="${layout.viewBox}" xmlns="http://www.w3.org/2000/svg">
    <line class="grid-guide" x1="0" y1="50%" x2="100%" y2="50%"/>
    <line class="grid-guide" x1="50%" y1="0" x2="50%" y2="100%"/>
    ${paths}
  </svg>`;
}

function updateStrokeDisplay(svgEl, step) {
  const paths = svgEl.querySelectorAll("path.stroke");
  paths.forEach((p, idx) => {
    if (!p.dataset.len) p.dataset.len = String(p.getTotalLength());
    const len = p.dataset.len;
    if (idx < step) {
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = "0";
      p.style.stroke = idx === step - 1 ? "#c9432b" : "#2b2b2b";
    } else {
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
    }
  });
}

function stopPlaying() {
  strokeState.playing = false;
  if (strokeState.timer) clearTimeout(strokeState.timer);
  strokeState.timer = null;
}

export async function renderDetail(root, type, character) {
  const kana = findKana(type, character);
  if (!kana) {
    root.innerHTML = `<div class="empty-hint">找不到這個假名</div>`;
    return;
  }

  setHeader(type === "hiragana" ? "平假名學習" : "片假名學習", { showBack: true });
  setActiveTab("");
  markPracticed(type, character);

  const entry = getEntry(type, character);
  const list = getKanaList(type);
  const idx = list.findIndex((k) => k.character === character);
  const prevKana = list[idx - 1];
  const nextKana = list[idx + 1];

  root.innerHTML = `
    <div class="kana-hero">
      <div class="char-display">${escapeHtml(kana.character)}</div>
      <div class="romaji-display">${escapeHtml(kana.romaji)}</div>
      <div class="category-tag">${CATEGORY_LABELS[kana.category]}</div>
      <div style="margin-top:18px; display:flex; justify-content:center;">
        <button id="play-main" class="play-btn-lg">🔊</button>
      </div>
    </div>

    <div class="card">
      <h2>✏️ 筆順分解</h2>
      <div class="stroke-viewer">
        <div id="stroke-svg-wrap"></div>
        <div class="stroke-controls">
          <button id="stroke-prev">◀</button>
          <div class="stroke-step-label" id="stroke-label">載入中...</div>
          <button id="stroke-next">▶</button>
        </div>
        <button id="stroke-play" class="btn btn-outline">▶ 播放筆順動畫</button>
      </div>
    </div>

    <div class="card">
      <h2>📖 例字</h2>
      ${kana.exampleWords
        .map(
          (w, i) => `
        <div class="example-word">
          <div>
            <div class="word-jp">${escapeHtml(w.word)}</div>
            <div class="word-romaji">${escapeHtml(w.romaji)}</div>
            <div class="word-meaning">${escapeHtml(w.meaning)}</div>
          </div>
          <button class="play-btn" data-word-idx="${i}">🔊</button>
        </div>`
        )
        .join("")}
    </div>

    <div class="btn-row">
      <button id="mark-learned" class="btn ${entry.learned ? "btn-secondary" : "btn-outline"} btn-block">
        ${entry.learned ? "✓ 已標記學會" : "標記為已學會"}
      </button>
    </div>
    <div class="btn-row">
      <button id="go-write" class="btn btn-primary btn-block">✍️ 書寫練習</button>
    </div>
    <div class="btn-row">
      <button id="go-prev" class="btn btn-outline" ${prevKana ? "" : "disabled"}>← ${prevKana ? escapeHtml(prevKana.character) : ""}</button>
      <button id="go-next" class="btn btn-outline" ${nextKana ? "" : "disabled"}>${nextKana ? escapeHtml(nextKana.character) : ""} →</button>
    </div>
  `;

  document.getElementById("play-main").addEventListener("click", () => speak(kana.character, { audioUrl: kana.audioUrl }));

  root.querySelectorAll(".play-btn[data-word-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const w = kana.exampleWords[Number(btn.dataset.wordIdx)];
      speak(w.word, { audioUrl: w.audioUrl });
    });
  });

  document.getElementById("mark-learned").addEventListener("click", (e) => {
    markLearned(type, character);
    e.target.textContent = "✓ 已標記學會";
    e.target.classList.remove("btn-outline");
    e.target.classList.add("btn-secondary");
  });

  document.getElementById("go-write").addEventListener("click", () => {
    navigate(`#/write/${type}/${encodeURIComponent(character)}`);
  });
  if (prevKana) document.getElementById("go-prev").addEventListener("click", () => navigate(`#/detail/${type}/${encodeURIComponent(prevKana.character)}`));
  if (nextKana) document.getElementById("go-next").addEventListener("click", () => navigate(`#/detail/${type}/${encodeURIComponent(nextKana.character)}`));

  // 載入筆順資料
  stopPlaying();
  const layout = await getStrokeLayout(kana.character);
  const wrap = document.getElementById("stroke-svg-wrap");
  if (!wrap) return; // 使用者已經切換頁面
  wrap.innerHTML = buildStrokeSvg(layout);
  const svgEl = wrap.querySelector("svg");
  strokeState = { step: 1, total: layout.strokes.length, playing: false, timer: null };

  function refreshLabel() {
    document.getElementById("stroke-label").textContent = `第 ${strokeState.step} 劃 / 共 ${strokeState.total} 劃`;
  }

  function goToStep(n) {
    strokeState.step = Math.min(Math.max(n, 1), strokeState.total || 1);
    updateStrokeDisplay(svgEl, strokeState.step);
    refreshLabel();
  }

  goToStep(1);

  document.getElementById("stroke-prev").addEventListener("click", () => {
    stopPlaying();
    goToStep(strokeState.step - 1);
  });
  document.getElementById("stroke-next").addEventListener("click", () => {
    stopPlaying();
    goToStep(strokeState.step + 1);
  });
  document.getElementById("stroke-play").addEventListener("click", () => {
    stopPlaying();
    strokeState.playing = true;
    goToStep(1);
    const advance = () => {
      if (!strokeState.playing) return;
      if (strokeState.step >= strokeState.total) {
        strokeState.playing = false;
        return;
      }
      strokeState.timer = setTimeout(() => {
        goToStep(strokeState.step + 1);
        advance();
      }, 700);
    };
    advance();
  });
}
