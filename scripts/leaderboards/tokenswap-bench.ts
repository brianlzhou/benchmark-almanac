// TokenSwap-Bench. Project page, Table 6, HTML lines 241 to 275 and 385 to 418.
// Table 6 labels the columns Text, Image and Gap in that order. Multiply each fraction by 100.
// Use the authors’ reasoning group and the original gap, which can differ from the difference between the rounded accuracies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://dongxzz.github.io/TokenSwap/";
const id = "tokenswap-bench";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["leaderboard (Table 6)", "text: r[1], img: r[2], gap: r[3]", "text: 'Text', img: 'Image', gap: 'Gap'", "image-interleaved inputs"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const reasoning = text.match(/var R = new Set\(\[([\s\S]+?)\]\);/)?.[1];
  const data = text.match(/var raw = \[([\s\S]+?)\];/)?.[1];
  if (!reasoning || !data) throw new Error('TokenSwap classification or table missing');
  const thinking = new Set(Array.from(reasoning.matchAll(/'([^']+)'/g), m => m[1]));
  const rows: LeaderboardRow[] = [];
  const pct = (v: string) => Number((Number(v) * 100).toFixed(4));
  const cell = /\['([^']+)',\s*([01]?\.\d+),\s*([01]?\.\d+),\s*(-?[01]?\.\d+)\]/g;
  if (data.replace(cell, '').replace(/[,\s]/g, '')) throw new Error('Unexpected TokenSwap result');
  for (const match of data.matchAll(cell)) {
    const [, model, t, v, g] = match;
    const score = pct(v), baseline = pct(t), gap = pct(g);
    if (score > 100 || baseline > 100 || Math.abs(baseline - score - gap) > 0.16) throw new Error('Invalid TokenSwap accuracy');
    const name = model.startsWith('Gemini-2.5-Flash') ? model + ' (snapshot unspecified)' : model;
    rows.push({ model: name, setting: thinking.has(model) ? 'Reasoning' : 'Non-reasoning', score, metrics: { text: baseline, gap } });
  }
  if (thinking.size !== 16 || rows.filter(r => r.setting === 'Reasoning').length !== thinking.size) {
    throw new Error('TokenSwap reasoning labels changed');
  }
  return checked(rows, 42);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://dongxzz.github.io/TokenSwap/",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://neurips.cc/virtual/2026/poster/152684",
  headline: "Image-interleaved accuracy across TokenSwap, with text-only accuracy and the published modality gap in percentage points. The project page sorts by gap.",
  stats: {
    text: { name: "Text-only accuracy", unit: "%", better: "higher" },
    gap: { name: "Modality gap", unit: "score", better: "lower", note: "The authors report the drop from text to image-interleaved accuracy in percentage points." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
