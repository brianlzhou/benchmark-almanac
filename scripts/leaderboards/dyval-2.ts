// The source reports no overall score. The headline is the plain mean probing accuracy (%) across MMLU, GSM8K, ARC-C, and BBH (partial), computed by this importer.
// Reads Table 2 from the DyVal 2 arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2402.14865';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'dyval-2',
  url: 'https://arxiv.org/abs/2402.14865',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 2 reports probing accuracy on four base datasets without an overall column, so this is the plain mean across MMLU, GSM8K, ARC-C, and BBH (partial).',
  parts: {
    mmlu: 'MMLU (probing)',
    gsm8k: 'GSM8K (probing)',
    arcC: 'ARC-C (probing)',
    bbh: 'BBH partial (probing)',
  },
  aliases: {
    'Gemini Pro': 'gemini-1-0-pro',
    'Llama2-70b-chat': 'llama-2-chat-70b',
    'Yi-34b': 'yi-34b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.[0] === 'Model' && t[1]?.[0] === 'Dataset' && t[1]?.includes('Vanilla') && t[1]?.includes('Ours'));
    if (!table) throw new Error('DyVal 2 Table 2 missing');
    const dsKeys = ['mmlu', 'gsm8k', 'arcC', 'bbh'];
    const rows: LeaderboardRow[] = [];
    for (let col = 1; col + 2 < table[0].length; col += 3) {
      const model = table[0][col]?.trim();
      if (!model) continue;
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      dsKeys.forEach((k, idx) => {
        const v = num(table[2 + idx]?.[col + 1]);
        if (v !== undefined) { metrics[k] = v; vals.push(v); }
      });
      if (vals.length < 4) continue;
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
