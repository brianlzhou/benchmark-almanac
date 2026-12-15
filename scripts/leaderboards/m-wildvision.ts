// m-WildVision evaluates vision-language models across 23 languages on WildVision prompts via pairwise LLM-judge win rates.
// Reads Tables 10 and 13 from the Cohere Aya Vision arXiv HTML paper, reporting each model's average win rate (%) against Aya-Vision-8B or Aya-Vision-32B.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.08751';

const board: Leaderboard = {
  benchmark: 'm-wildvision',
  url: 'https://arxiv.org/abs/2505.08751',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average win rate (%) across 23 languages against Aya-Vision-8B (Table 10) or Aya-Vision-32B (Table 13), with tie rate and opponent win rate in stats.',
  stats: {
    tieRate: { name: 'Tie rate', unit: '%', better: 'higher' },
    anchorWinRate: { name: 'Anchor model win rate', unit: '%', better: 'lower' },
  },
  aliases: {
    'Llama-3.2-11B-Vision': 'llama-3-2-11b',
    'Qwen-2.5-VL-7B': 'qwen2-5-vl-7b',
    'Molmo-7B-D': 'molmo-7b-d',
    'Pixtral-12B': 'pixtral-12b',
    'Qwen-2.5-VL-72B': 'qwen2-5-vl-72b',
    'Llama-3.2-90B-Vision': 'llama-3-2-90b',
    'Molmo-72B': 'molmo-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html);
    const t8 = tables.find((t) => t[0]?.includes('Aya-Vision-8B') && t[1]?.includes('Pixtral-12B') && t.some((r) => r[0] === 'avg' && r[1] === '64.5'));
    const t32 = tables.find((t) => t[0]?.includes('Aya-Vision-32B') && t[1]?.includes('Molmo-72B') && t.some((r) => r[0] === 'avg' && r[1] === '53.3'));
    if (!t8 || !t32) throw new Error('m-WildVision Tables 10/13 missing');
    const rows: LeaderboardRow[] = [];
    for (const [tbl, anchor] of [[t8, 'vs Aya-Vision-8B'], [t32, 'vs Aya-Vision-32B']] as const) {
      const avg = tbl.find((r) => r[0]?.trim().toLowerCase() === 'avg');
      if (!avg) continue;
      for (let c = 1; c + 2 < tbl[1].length; c += 3) {
        const model = (tbl[1][c] ?? '').trim();
        const anchorWin = num(avg[c]);
        const modelWin = num(avg[c + 1]);
        const tie = num(avg[c + 2]);
        if (!model || modelWin === undefined) continue;
        const metrics: Record<string, number> = {};
        if (tie !== undefined) metrics.tieRate = tie;
        if (anchorWin !== undefined) metrics.anchorWinRate = anchorWin;
        rows.push({
          model,
          setting: anchor,
          score: modelWin,
          metrics,
        });
      }
    }
    return checked(rows, 9);
  },
};

export default board;
