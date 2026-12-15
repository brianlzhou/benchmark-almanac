// Translated ARC-Challenge, HellaSwag, and MMLU (arXiv:2401.04088, Mixtral of Experts Table 4):
// multilingual evaluation across French, German, Spanish, and Italian translations of ARC-c, HellaSwag,
// and MMLU, reporting plain unweighted mean accuracy (%) across all 12 language-benchmark cells.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2401.04088';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'translated-arc-hellaswag-mmlu-mistral',
  static: 'paper',
  url: 'https://arxiv.org/abs/2401.04088',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean accuracy (%) across French, German, Spanish, and Italian translations of ARC-Challenge, HellaSwag, and MMLU from Table 4.',
  parts: {
    french: 'French mean',
    german: 'German mean',
    spanish: 'Spanish mean',
    italian: 'Italian mean',
    arcC: 'ARC-Challenge mean',
    hellaswag: 'HellaSwag mean',
    mmlu: 'MMLU mean',
  },
  aliases: {
    'LLaMA 1 33B': 'llama-33b',
    'LLaMA 2 70B': 'llama-2-70b',
    'Mixtral 8x7B': 'mixtral-8x7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length === 5 && /French/i.test(t[0]?.join(' ') ?? '') && /Italian/i.test(t[0]?.join(' ') ?? ''));
    if (!tbl) throw new Error('Mixtral Table 4 multilingual benchmark table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = (r[0] ?? '').trim();
      const nums = r.slice(2).map((c) => (/%/.test(c) ? num(c) : undefined)).filter((v): v is number => v !== undefined);
      if (!model || nums.length !== 12) continue;
      // Order: [FR: arc, hs, mmlu], [DE: arc, hs, mmlu], [ES: arc, hs, mmlu], [IT: arc, hs, mmlu]
      const fr = r2((nums[0] + nums[1] + nums[2]) / 3);
      const de = r2((nums[3] + nums[4] + nums[5]) / 3);
      const es = r2((nums[6] + nums[7] + nums[8]) / 3);
      const it = r2((nums[9] + nums[10] + nums[11]) / 3);
      const arcC = r2((nums[0] + nums[3] + nums[6] + nums[9]) / 4);
      const hellaswag = r2((nums[1] + nums[4] + nums[7] + nums[10]) / 4);
      const mmlu = r2((nums[2] + nums[5] + nums[8] + nums[11]) / 4);
      rows.push({
        model,
        score: r2(nums.reduce((a, b) => a + b, 0) / 12),
        metrics: { french: fr, german: de, spanish: es, italian: it, arcC, hellaswag, mmlu },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
