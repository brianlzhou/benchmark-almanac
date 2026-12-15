// Chinese Tool-Use Benchmark evaluates ReAct-prompted tool selection, argument accuracy, and false positive rate on unseen tools.
// Reads Table 6 from the Qwen Technical Report arXiv HTML paper, using Tool Selection Accuracy (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2309.16609';

const parseCell = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const cleaned = s.replace(/^0\s+(?=\d)/, '').trim();
  return num(cleaned);
};

const board: Leaderboard = {
  benchmark: 'chinese-tool-use-benchmark',
  url: 'https://arxiv.org/abs/2309.16609',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  aliases: {
    'Qwen-Chat 1.8B': 'qwen-1-8b',
    'Qwen-Chat 7B': 'qwen-7b',
    'Qwen-Chat 14B': 'qwen-14b',
  },
  stats: {
    toolInputRougeL: { name: 'Tool input ROUGE-L', unit: '%', better: 'higher' },
    falsePositiveError: { name: 'False positive error', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.some((c) => /Tool Selection/i.test(c)) && t[0]?.some((c) => /False Positive/i.test(c)));
    if (!table) throw new Error('Chinese Tool-Use Benchmark Table 6 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const raw = r[0]?.trim();
      const params = r[1]?.trim();
      const score = parseCell(r[2]);
      if (!raw || score === undefined) continue;
      const model = params && params !== '-' ? `${raw} ${params}` : raw;
      const metrics: Record<string, number> = {};
      const rouge = parseCell(r[3]); if (rouge !== undefined) metrics.toolInputRougeL = rouge;
      const fp = parseCell(r[4]); if (fp !== undefined) metrics.falsePositiveError = fp;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
