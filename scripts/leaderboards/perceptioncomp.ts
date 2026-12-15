// PerceptionComp (arXiv:2603.26653, Table 2): fine-grained video perception accuracy across seven
// domain categories and three difficulty levels for proprietary and open-source multimodal LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.26653';

const PARTS = [
  ['outdoor', 'Outdoor', 3],
  ['shopping', 'Shopping', 4],
  ['sport', 'Sport', 5],
  ['home', 'Home', 6],
  ['show', 'Show', 7],
  ['movie', 'Movie', 8],
  ['game', 'Game', 9],
] as const;

function cleanName(raw: string, size: string): string {
  const base = raw
    .replace(/\s+[A-Z][a-zA-Z-]+\s+et\s+al\.[\s\S]*$/, '')
    .replace(/\s+\(\d{4}\).*$/, '')
    .trim();
  if (/^(?:Gemini-2\.5-Flash|GPT-4o-latest)$/i.test(base)) return `${base} (snapshot unspecified)`;
  if (!size || size === '-' || base.includes(size) || /^GLM-4\.5V$/i.test(base)) return base;
  return `${base}-${size}`;
}

const board: Leaderboard = {
  benchmark: 'perceptioncomp',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.26653',
  feed: FEED,
  terms: 'Static paper table from arXiv:2603.26653 under the arXiv non-exclusive distribution license.',
  headline: 'Overall accuracy across seven video perception categories and three difficulty levels, in percent, Table 2.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  stats: {
    level1: { name: 'Level 1 accuracy', unit: '%', better: 'higher' },
    level2: { name: 'Level 2 accuracy', unit: '%', better: 'higher' },
    level3: { name: 'Level 3 accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-o3': 'o3',
    'Seed-2.0-Pro': 'seed-2-0-pro',
    'InternVL-3.5-8B': 'internvl3-5-8b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-30B': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-235B': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-Thinking-8B': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-Thinking-30B': 'qwen3-vl-30b-a3b-thinking',
    'Qwen3-VL-Thinking-235B': 'qwen3-vl-235b-a22b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 25 && t[0].length === 14 && /Accuracy by Category/i.test(t[0].join(' ')),
    );
    if (!tbl) throw new Error('arXiv:2603.26653 Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < tbl.length; i++) {
      const cells = tbl[i].map((c) => c.trim());
      if (cells[0] === cells[1] && cells[0] === cells[13]) continue;
      if (/Human|Expert/i.test(cells[0])) continue;
      const overall = num(cells[13]);
      if (overall === undefined) continue;
      const model = cleanName(cells[0], cells[1]);
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of PARTS) {
        const v = num(cells[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      const l1 = num(cells[10]);
      const l2 = num(cells[11]);
      const l3 = num(cells[12]);
      if (l1 !== undefined) metrics.level1 = l1;
      if (l2 !== undefined) metrics.level2 = l2;
      if (l3 !== undefined) metrics.level3 = l3;
      rows.push({ model, score: overall, metrics });
    }
    return checked(rows, 23);
  },
};
export default board;
