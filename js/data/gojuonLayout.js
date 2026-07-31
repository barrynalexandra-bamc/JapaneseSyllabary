// 傳統五十音圖的「橫列直行」排版（含空格），用於首頁總表的清音區塊。
// null 代表該格在傳統五十音圖中沒有對應的假名（例如 や行的い/え）。
export const HIRAGANA_SEION_TABLE = [
  ["あ", "い", "う", "え", "お"],
  ["か", "き", "く", "け", "こ"],
  ["さ", "し", "す", "せ", "そ"],
  ["た", "ち", "つ", "て", "と"],
  ["な", "に", "ぬ", "ね", "の"],
  ["は", "ひ", "ふ", "へ", "ほ"],
  ["ま", "み", "む", "め", "も"],
  ["や", null, "ゆ", null, "よ"],
  ["ら", "り", "る", "れ", "ろ"],
  ["わ", null, null, null, "を"],
];
export const HIRAGANA_N = "ん";

export const KATAKANA_SEION_TABLE = [
  ["ア", "イ", "ウ", "エ", "オ"],
  ["カ", "キ", "ク", "ケ", "コ"],
  ["サ", "シ", "ス", "セ", "ソ"],
  ["タ", "チ", "ツ", "テ", "ト"],
  ["ナ", "ニ", "ヌ", "ネ", "ノ"],
  ["ハ", "ヒ", "フ", "ヘ", "ホ"],
  ["マ", "ミ", "ム", "メ", "モ"],
  ["ヤ", null, "ユ", null, "ヨ"],
  ["ラ", "リ", "ル", "レ", "ロ"],
  ["ワ", null, null, null, "ヲ"],
];
export const KATAKANA_N = "ン";

export function getSeionTable(type) {
  return type === "hiragana" ? HIRAGANA_SEION_TABLE : KATAKANA_SEION_TABLE;
}
export function getNChar(type) {
  return type === "hiragana" ? HIRAGANA_N : KATAKANA_N;
}

export function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
