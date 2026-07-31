// 筆順資料模組：讀取 KanjiVG 的筆順 SVG（assets/strokes/raw/<codepoint>.svg），
// 解析出每一劃的路徑，並組成可用來做「逐劃顯示」動畫與書寫練習描摹格線的資料。
// 資料來源：KanjiVG (https://github.com/KanjiVG/kanjivg)，CC BY-SA 3.0 授權。

const VIEWBOX_SIZE = 109; // KanjiVG 原始 SVG 皆為 0 0 109 109
const cache = new Map();

function codepointHex(char) {
  return char.codePointAt(0).toString(16).padStart(5, "0");
}

async function fetchGlyphPaths(char) {
  const code = codepointHex(char);
  if (cache.has(code)) return cache.get(code);
  const promise = (async () => {
    try {
      const res = await fetch(`assets/strokes/raw/${code}.svg`);
      if (!res.ok) throw new Error(`stroke svg not found: ${code}`);
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const paths = Array.from(doc.querySelectorAll("path")).map((p) => p.getAttribute("d"));
      return paths;
    } catch (e) {
      console.warn("無法載入筆順資料", char, e);
      return [];
    }
  })();
  cache.set(code, promise);
  return promise;
}

/**
 * 取得一個假名（可能是 1 或 2 個字元，如拗音「きゃ」）的筆順分解資料。
 * 回傳 { strokes: [{ d, offsetX, offsetY, scale }], viewBox }
 * 多字元的假名會將第二個字（小字）縮小並位移，並排呈現。
 */
export async function getStrokeLayout(character) {
  const chars = Array.from(character);
  const groups = await Promise.all(chars.map(fetchGlyphPaths));

  if (chars.length === 1) {
    return {
      viewBox: `0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`,
      strokes: groups[0].map((d) => ({ d, transform: "" })),
    };
  }

  // 兩個字元：主字放大在左側，小字（拗音的や/ゆ/よ）縮小放在右下
  const mainScale = 0.82;
  const smallScale = 0.52;
  const width = VIEWBOX_SIZE * 1.55;
  const height = VIEWBOX_SIZE;
  const mainOffsetX = 0;
  const mainOffsetY = (height - VIEWBOX_SIZE * mainScale) / 2;
  const smallOffsetX = VIEWBOX_SIZE * mainScale + 6;
  const smallOffsetY = height - VIEWBOX_SIZE * smallScale - 4;

  const strokes = [];
  groups[0].forEach((d) => {
    strokes.push({ d, transform: `translate(${mainOffsetX} ${mainOffsetY}) scale(${mainScale})` });
  });
  (groups[1] || []).forEach((d) => {
    strokes.push({ d, transform: `translate(${smallOffsetX} ${smallOffsetY}) scale(${smallScale})` });
  });

  return { viewBox: `0 0 ${width} ${height}`, strokes };
}

/**
 * 產生靜態的「淡淡格線描摹底圖」SVG 字串（書寫練習用背景）。
 */
export async function getGuideSvgMarkup(character) {
  const layout = await getStrokeLayout(character);
  const paths = layout.strokes
    .map(
      (s) =>
        `<path d="${s.d}" transform="${s.transform}" fill="none" stroke="#2b2b2b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");
  return `<svg class="guide-svg" viewBox="${layout.viewBox}" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
}
