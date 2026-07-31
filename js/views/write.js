import { findKana } from "../data/kanaData.js";
import { getGuideSvgMarkup, getStrokeLayout } from "../strokeData.js";
import { markPracticed } from "../storage.js";
import { setHeader, setActiveTab, escapeHtml } from "../ui.js";

export async function renderWrite(root, type, character) {
  const kana = findKana(type, character);
  if (!kana) {
    root.innerHTML = `<div class="empty-hint">找不到這個假名</div>`;
    return;
  }

  setHeader("書寫練習", { showBack: true });
  setActiveTab("");

  root.innerHTML = `
    <div class="kana-hero" style="padding: 14px 16px;">
      <div class="romaji-display" style="margin-top:0;">${escapeHtml(kana.character)}（${escapeHtml(kana.romaji)}）</div>
    </div>
    <div class="write-canvas-wrap" id="canvas-wrap">
      <div id="guide-container"></div>
      <canvas id="write-canvas"></canvas>
    </div>
    <div class="stroke-count-badge" id="stroke-count-badge">請照著淡淡的字形描摹，畫完後放開</div>
    <div class="btn-row">
      <button id="clear-btn" class="btn btn-outline btn-block">🗑 清除重寫</button>
    </div>
    <div class="btn-row">
      <button id="toggle-guide" class="btn btn-outline btn-block">👁 隱藏／顯示描摹格線</button>
    </div>
  `;

  const wrap = document.getElementById("canvas-wrap");
  const canvas = document.getElementById("write-canvas");
  const ctx = canvas.getContext("2d");
  const guideContainer = document.getElementById("guide-container");

  const layout = await getStrokeLayout(kana.character);
  const expectedStrokes = layout.strokes.length || null;
  guideContainer.innerHTML = await getGuideSvgMarkup(kana.character);

  let strokeCount = 0;
  let drawing = false;
  let hasMovedThisStroke = false;

  function resizeCanvas() {
    const rect = wrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#2b3a55";
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive: true });

  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function updateBadge() {
    const badge = document.getElementById("stroke-count-badge");
    if (!badge) return;
    if (!expectedStrokes) {
      badge.textContent = `已畫 ${strokeCount} 劃`;
      badge.classList.remove("ok");
      return;
    }
    if (strokeCount === expectedStrokes) {
      badge.textContent = `✓ 已畫 ${strokeCount} 劃，筆劃數正確！`;
      badge.classList.add("ok");
    } else {
      badge.textContent = `已畫 ${strokeCount} 劃（正確筆劃數：${expectedStrokes} 劃）`;
      badge.classList.remove("ok");
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    hasMovedThisStroke = false;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = pointerPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const { x, y } = pointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    hasMovedThisStroke = true;
  });
  function endStroke() {
    if (!drawing) return;
    drawing = false;
    if (hasMovedThisStroke) {
      strokeCount++;
      updateBadge();
    }
  }
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);
  canvas.addEventListener("pointerleave", endStroke);

  document.getElementById("clear-btn").addEventListener("click", () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokeCount = 0;
    updateBadge();
  });

  document.getElementById("toggle-guide").addEventListener("click", () => {
    guideContainer.style.visibility = guideContainer.style.visibility === "hidden" ? "visible" : "hidden";
  });

  updateBadge();
  markPracticed(type, character);
}
