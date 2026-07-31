import { getKanaList, groupByCategory, ALL_KANA, CATEGORY_LABELS } from "../data/kanaData.js";
import { getSeionTable, getNChar, chunk } from "../data/gojuonLayout.js";
import { getAllProgress, getStats } from "../storage.js";
import { setHeader, setActiveTab, navigate, escapeHtml } from "../ui.js";

const LAST_TYPE_KEY = "kana-app-last-type";

function getLastType() {
  return localStorage.getItem(LAST_TYPE_KEY) === "katakana" ? "katakana" : "hiragana";
}

function tileHtml(type, kana, progress) {
  if (!kana) return `<div class="kana-tile empty"></div>`;
  const entry = progress[`${type}:${kana.character}`];
  const learned = entry?.learned;
  return `
    <div class="kana-tile ${learned ? "learned" : ""}" data-char="${escapeHtml(kana.character)}">
      ${learned ? '<span class="check">✓</span>' : ""}
      <div class="char">${escapeHtml(kana.character)}</div>
      <div class="romaji">${escapeHtml(kana.romaji)}</div>
    </div>`;
}

function findInList(list, char) {
  return list.find((k) => k.character === char) || null;
}

export function renderHome(root) {
  setHeader("五十音學習", { showBack: false });
  setActiveTab("home");

  const type = getLastType();
  const progress = getAllProgress();
  const stats = getStats(ALL_KANA);
  const s = stats[type];
  const list = getKanaList(type);
  const groups = groupByCategory(type);

  const seionTable = getSeionTable(type);
  const nChar = getNChar(type);

  const seionRowsHtml = seionTable
    .map((row) => {
      const cells = row.map((ch) => tileHtml(type, ch ? findInList(list, ch) : null, progress)).join("");
      return cells;
    })
    .join("");

  const nTile = tileHtml(type, findInList(list, nChar), progress);

  function sectionHtml(catKey, groupSize) {
    const items = groups[catKey] || [];
    if (items.length === 0) return "";
    const rows = chunk(items, groupSize)
      .map((row) => row.map((k) => tileHtml(type, k, progress)).join(""))
      .join("");
    return `
      <div class="kana-section-title">${CATEGORY_LABELS[catKey]}</div>
      <div class="kana-grid">${rows}</div>
    `;
  }

  root.innerHTML = `
    <div class="type-toggle">
      <button data-type="hiragana" class="${type === "hiragana" ? "active" : ""}">平假名 ひらがな</button>
      <button data-type="katakana" class="${type === "katakana" ? "active" : ""}">片假名 カタカナ</button>
    </div>

    <div class="progress-banner">
      <div class="label"><span>學習進度</span><span>${s.learned} / ${s.total} 已學習</span></div>
      <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${s.total ? (s.learned / s.total) * 100 : 0}%"></div></div>
    </div>

    <div class="kana-section-title">清音</div>
    <div class="kana-grid">${seionRowsHtml}</div>
    <div class="kana-section-title">撥音</div>
    <div class="kana-grid">${nTile}<div class="kana-tile empty"></div><div class="kana-tile empty"></div><div class="kana-tile empty"></div><div class="kana-tile empty"></div></div>

    ${sectionHtml("dakuon", 5)}
    ${sectionHtml("handakuon", 5)}
    ${sectionHtml("youon", 3)}
  `;

  root.querySelectorAll(".type-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      localStorage.setItem(LAST_TYPE_KEY, btn.dataset.type);
      renderHome(root);
    });
  });

  root.querySelectorAll(".kana-tile[data-char]").forEach((tile) => {
    tile.addEventListener("click", () => {
      navigate(`#/detail/${type}/${encodeURIComponent(tile.dataset.char)}`);
    });
  });
}
