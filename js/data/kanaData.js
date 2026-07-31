import { HIRAGANA } from "./hiragana.js";
import { KATAKANA } from "./katakana.js";

export const ALL_KANA = [...HIRAGANA, ...KATAKANA];

export const CATEGORY_LABELS = {
  seion: "清音",
  dakuon: "濁音",
  handakuon: "半濁音",
  youon: "拗音",
};

export const CATEGORY_ORDER = ["seion", "dakuon", "handakuon", "youon"];

export function getKanaList(type) {
  return type === "hiragana" ? HIRAGANA : KATAKANA;
}

export function findKana(type, character) {
  return getKanaList(type).find((k) => k.character === character);
}

export function groupByCategory(type) {
  const list = getKanaList(type);
  const groups = {};
  for (const cat of CATEGORY_ORDER) groups[cat] = [];
  for (const kana of list) {
    if (!groups[kana.category]) groups[kana.category] = [];
    groups[kana.category].push(kana);
  }
  return groups;
}
