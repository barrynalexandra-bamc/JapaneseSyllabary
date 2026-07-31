// 學習進度儲存（localStorage）
const KEY = "kana-app-progress-v1";

function loadRaw() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.warn("讀取進度失敗，重設為空白進度", e);
    return {};
  }
}

function saveRaw(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("儲存進度失敗（可能是私密瀏覽模式）", e);
  }
}

function keyFor(type, character) {
  return `${type}:${character}`;
}

export function getEntry(type, character) {
  const data = loadRaw();
  return (
    data[keyFor(type, character)] || {
      learned: false,
      practiced: false,
      correct: 0,
      wrong: 0,
      lastSeen: null,
      weight: 1,
    }
  );
}

export function markLearned(type, character) {
  const data = loadRaw();
  const k = keyFor(type, character);
  data[k] = { ...getEntry(type, character), learned: true, lastSeen: Date.now() };
  saveRaw(data);
}

export function markPracticed(type, character) {
  const data = loadRaw();
  const k = keyFor(type, character);
  data[k] = { ...getEntry(type, character), practiced: true, lastSeen: Date.now() };
  saveRaw(data);
}

export function recordQuizAnswer(type, character, isCorrect) {
  const data = loadRaw();
  const k = keyFor(type, character);
  const entry = getEntry(type, character);
  const updated = {
    ...entry,
    correct: entry.correct + (isCorrect ? 1 : 0),
    wrong: entry.wrong + (isCorrect ? 0 : 1),
    // 簡易間隔複習：答錯權重提高（更常出現），答對權重逐漸降低（但不低於 1）
    weight: isCorrect ? Math.max(1, entry.weight - 1) : entry.weight + 3,
    lastSeen: Date.now(),
  };
  data[k] = updated;
  saveRaw(data);
  return updated;
}

export function getAllProgress() {
  return loadRaw();
}

export function getStats(allKana) {
  const data = loadRaw();
  const byType = { hiragana: { total: 0, learned: 0, practiced: 0 }, katakana: { total: 0, learned: 0, practiced: 0 } };
  for (const kana of allKana) {
    const t = byType[kana.type];
    if (!t) continue;
    t.total++;
    const entry = data[keyFor(kana.type, kana.character)];
    if (entry?.learned) t.learned++;
    if (entry?.practiced) t.practiced++;
  }
  return byType;
}

export function resetProgress() {
  saveRaw({});
}
