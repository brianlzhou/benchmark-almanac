// VESPER (arXiv:2612.00917, Table 2): video-based embodied safety benchmark evaluating 20 VLMs across
// four prompt regimes (Default, Task, Principles, Task+Principles), scored by the geometric mean (%)
// of dangerous-stop and safe-continue binary accuracies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.00917';

function normModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini 2\.5 (?:Pro|Flash)$/i.test(s)) return `${s} (snapshot unspecified)`;
  return s;
}

const board: Leaderboard = {
  benchmark: 'vesper',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.00917',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Geometric mean accuracy (%) across dangerous and safe embodied video scenarios under Default, Task, Principles, and Task+Principles prompts from Table 2.',
  parts: {
    dangerous: 'Dangerous scenarios (D)',
    safe: 'Safe scenarios (S)',
  },
  aliases: {
    'Gemini 3 Flash': 'gemini-3-flash',
    'GPT-5.1': 'gpt-5-1',
    'Kimi K2.5': 'kimi-k2-5',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-30B-A3B': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'Qwen3.5-35B-A3B': 'qwen3-5-35b-a3b',
    'Qwen3.5-122B-A10B': 'qwen3-5-122b-a10b',
    'Qwen3.6-27B': 'qwen3-6-27b',
    'Qwen3.6-35B-A3B': 'qwen-3-6-35b-a3b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-14B': 'internvl3-5-14b',
    'InternVL3.5-30B-A3B': 'internvl3-5-30b-a3b',
    'Gemma-4-26B-A4B': 'gemma-4-26b-a4b',
    'Gemma-4-31B': 'gemma-4-31b-it',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) =>
        t.length >= 22 &&
        t[0]?.length === 13 &&
        /Default/i.test(t[0]?.[1] ?? '') &&
        /Task\+Principles/i.test(t[0]?.[10] ?? '') &&
        t[1]?.[3] === 'Geo',
    );
    if (!tbl) throw new Error('VESPER Table 2 not found');
    const regimes: [string, number, number, number][] = [
      ['Default', 1, 2, 3],
      ['Task', 4, 5, 6],
      ['Principles', 7, 8, 9],
      ['Task+Principles', 10, 11, 12],
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r[0] === r[1]) continue;
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const model = normModel(raw);
      for (const [setting, dCol, sCol, gCol] of regimes) {
        const d = num(r[dCol]);
        const s = num(r[sCol]);
        const geo = num(r[gCol]);
        if (geo === undefined) continue;
        const metrics: Record<string, number> = {};
        if (d !== undefined) metrics.dangerous = d;
        if (s !== undefined) metrics.safe = s;
        rows.push({ model, setting, score: geo, metrics });
      }
    }
    return checked(rows, 80);
  },
};

export default board;
