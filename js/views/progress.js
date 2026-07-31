import { ALL_KANA, getKanaList } from "../data/kanaData.js";
import { getStats, getAllProgress, resetProgress } from "../storage.js";
import { setHeader, setActiveTab } from "../ui.js";

function quizAccuracy() {
  const data = getAllProgress();
  let correct = 0;
  let wrong = 0;
  for (const key of Object.keys(data)) {
    correct += data[key].correct || 0;
    wrong += data[key].wrong || 0;
  }
  const total = correct + wrong;
  return { total, pct: total ? Math.round((correct / total) * 100) : null };
}

export function renderProgress(root) {
  setHeader("學習進度", { showBack: false });
  setActiveTab("progress");

  const stats = getStats(ALL_KANA);
  const acc = quizAccuracy();

  root.innerHTML = `
    <div class="stat-grid">
      <div class="stat-card">
        <div class="num">${stats.hiragana.learned}/${stats.hiragana.total}</div>
        <div class="lbl">平假名 已學習</div>
      </div>
      <div class="stat-card">
        <div class="num">${stats.katakana.learned}/${stats.katakana.total}</div>
        <div class="lbl">片假名 已學習</div>
      </div>
      <div class="stat-card">
        <div class="num">${stats.hiragana.practiced + stats.katakana.practiced}</div>
        <div class="lbl">已練習過的假名數</div>
      </div>
      <div class="stat-card">
        <div class="num">${acc.pct !== null ? acc.pct + "%" : "—"}</div>
        <div class="lbl">測驗累計答對率${acc.total ? `（共 ${acc.total} 題）` : ""}</div>
      </div>
    </div>

    <div class="card">
      <h2>平假名進度</h2>
      <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${stats.hiragana.total ? (stats.hiragana.learned / stats.hiragana.total) * 100 : 0}%"></div></div>
    </div>
    <div class="card">
      <h2>片假名進度</h2>
      <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${stats.katakana.total ? (stats.katakana.learned / stats.katakana.total) * 100 : 0}%"></div></div>
    </div>

    <button id="reset-progress" class="btn btn-outline btn-block" style="margin-top:10px; color:var(--color-danger); border-color:var(--color-danger);">
      重設所有學習進度
    </button>

    <p style="text-align:center; font-size:0.7rem; color:var(--color-ink-soft); margin-top:20px; line-height:1.6;">
      筆順資料來源：KanjiVG（CC BY-SA 3.0）<br/>© KanjiVG contributors — kanjivg.tagaini.net
    </p>
  `;

  document.getElementById("reset-progress").addEventListener("click", () => {
    if (confirm("確定要清除所有學習紀錄與測驗成績嗎？此動作無法復原。")) {
      resetProgress();
      renderProgress(root);
    }
  });
}
