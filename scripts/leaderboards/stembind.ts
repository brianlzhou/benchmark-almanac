// StemBind. Authors’ full benchmark leaderboard, rows 1 to 24, HTML lines 193 to 223.
// Use the published Full column. The authors order the models by Full accuracy.
// A negative drop means the model scored higher on Full than on Rule.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = "https://hexixiang.github.io/StemBind";
const id = "stembind";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["All 24 models on the full benchmark", "<table id=\"lb\">", "Overall P / R / F accuracy (%)"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const table = tables(text).find(t => t[0]?.map(c => c.text).join('|') === '#|Model|Type|P|R|F|R − F');
  if (!table) throw new Error('StemBind leaderboard columns changed');
  const rows: LeaderboardRow[] = table.slice(1).map((cells, i) => {
    const [rank, model, type, ...values] = cells.map(c => c.text);
    if (Number(rank) !== i + 1 || !['Open', 'Proprietary'].includes(type) || values.length !== 4 ||
        !values.every(s => /^[+-]?\d+(\.\d+)?$/.test(s))) throw new Error('Unexpected StemBind row');
    const [perception, rule, score, drop] = values.map(Number);
    if ([perception, rule, score].some(n => n < 0 || n > 100) || Math.abs(rule - score - drop) > 0.11) {
      throw new Error('Invalid StemBind percentage or drop');
    }
    return { model, open: type === 'Open', score, metrics: { perception, rule, drop } };
  });
  return checked(rows, 24);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://hexixiang.github.io/StemBind/#leaderboard",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://neurips.cc/virtual/2026/poster/139814",
  headline: "Full-item accuracy on StemBind. The leaderboard reports Perception and Rule accuracy separately, along with the signed rule-to-full drop.",
  parts: {
    perception: { name: "Perception", unit: "%", better: "higher", group: "Stage" },
    rule: { name: "Rule", unit: "%", better: "higher", group: "Stage" },
  },
  stats: {
    drop: { name: "Rule minus Full", unit: "score", note: "Signed gap in percentage points. Negative values mean higher Full accuracy." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
