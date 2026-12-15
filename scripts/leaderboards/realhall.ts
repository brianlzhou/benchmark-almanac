// RealHall evaluates hallucination detection methods on open- and closed-domain answers.
// The importer reads the paper's aggregate AUROC table, where higher AUROC is better.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/2310.18344';
const board: Leaderboard = {
  benchmark: 'realhall', static: 'paper', url: URL, feed: URL, terms: PAPER_TERMS,
  stats: {
    responseEstimate: { name: 'Estimated additional responses per example', unit: 'count', better: 'lower', note: 'Table 5 expresses compute per response evaluated in units of additional LLM responses.' },
    completionsPlusModel: { name: 'Completions before additional model processing', unit: 'count', note: 'Table 5 footnote b defines >N as N completions plus computation by a neural model. The count excludes that extra work.' },
    responseUpperLimit: { name: 'Upper limit on estimated responses per example', unit: 'count', note: 'Table 5 gives an inclusive upper bound on compute in units of additional LLM responses.' },
  },
  async fetch() {
    const tables = paperTables(await paperHtml(URL)).map(grid);
    const expense = tables.find(t => t[0][0] === 'Metric' && t[0][4] === 'Cost/ex b');
    if (!expense) throw new Error('RealHall Table 5 missing');
    // Section 4 footnote 4 shortens G-Eval-3.5 to G-Eval in the results.
    const labels: Record<string, string> = {
      ChainPoll: 'ChainPoll (ours)', 'G-Eval': 'G-Eval-3.5 f', 'SelfCheck-Bertscore': 'SelfCheck-BertScore',
    };
    const table = tables.find((rows) => rows[0]?.join('|') === 'Metric|Aggregate AUROC');
    if (!table) throw new Error('RealHall aggregate AUROC table missing');
    const rows: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const score = Number(cells[1]);
      if (!cells[0] || !Number.isFinite(score) || cells[0] === 'Random Guessing') continue;
      const model = cells[0];
      const estimate = expense.slice(1).find(r => r[0].replace(/ \[ \d+ \]$/, '') === (labels[model] ?? model))?.[4];
      const metrics: Record<string, number> = {};
      if (estimate !== undefined) {
        if (/^\d+$/.test(estimate)) metrics.responseEstimate = Number(estimate);
        else if (/^>\d+$/.test(estimate)) metrics.completionsPlusModel = Number(estimate.slice(1));
        else if (/^\\leq \d+$/.test(estimate)) metrics.responseUpperLimit = Number(estimate.split(' ')[1]);
        else throw new Error('Unexpected RealHall compute estimate for ' + model);
      } else if (model !== 'Max pseudo-entropy') throw new Error('Missing RealHall estimate for ' + model);
      rows.push({ model, score, ...(estimate ? { metrics } : {}) });
    }
    return checked(rows, 6);
  },
};
export default board;
