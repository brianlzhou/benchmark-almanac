// P-MMEval evaluates LLMs across 10 languages and eight benchmarks spanning understanding, coding, math, logic, knowledge, instruction following and translation.
// Table 3 reports all eight tasks along with two published averages (AVG_S for five capability-specialized tasks and AVG_U for two understanding tasks) for 20 models.
// Because the tasks use different metrics (accuracy, Pass@1 and Flores-200 BLEU), this importer does not fabricate an overall average and uses the paper's published AVG_S as the primary headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2411.09116';

const board: Leaderboard = {
  benchmark: 'p-mmeval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2411.09116',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2411.09116 with robots.txt allowing HTML access.',
  aliases: {
    'Gemma2-2B': 'gemma-2-2b-it',
  },
  headline: 'Table 3 reports separate capability-specialized (AVG_S) and understanding (AVG_U) averages plus Flores-200 BLEU without a combined total, so this uses the published AVG_S score as the headline.',
  parts: {
    xnli: { name: 'XNLI', group: 'Understanding', unit: '%', better: 'higher' },
    mhellaswag: { name: 'MHellaSwag', group: 'Understanding', unit: '%', better: 'higher' },
    humanevalXl: { name: 'HumanEval-XL', group: 'Capability-specialized', unit: '%', better: 'higher' },
    mgsm: { name: 'MGSM', group: 'Capability-specialized', unit: '%', better: 'higher' },
    mlogiqa: { name: 'MLogiQA', group: 'Capability-specialized', unit: '%', better: 'higher' },
    mmmlu: { name: 'MMMLU', group: 'Capability-specialized', unit: '%', better: 'higher' },
    mifeval: { name: 'MIFEval', group: 'Capability-specialized', unit: '%', better: 'higher' },
  },
  stats: {
    avgU: { name: 'Understanding average (AVG_U)', unit: 'score', better: 'higher' },
    flores200: { name: 'Flores-200 (BLEU)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'XNLI' && g[1]?.[9] === 'AVG_S' && g[1]?.[10] === 'AVG_U');
    if (!t) throw new Error('P-MMEval Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[9]);
      if (!model || /^(Open-source|Closed-source)/i.test(model) || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['xnli', 1], ['mhellaswag', 2], ['humanevalXl', 3], ['mgsm', 4],
        ['mlogiqa', 5], ['mmmlu', 6], ['mifeval', 7], ['flores200', 8], ['avgU', 10],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 20);
  },
};

export default board;
