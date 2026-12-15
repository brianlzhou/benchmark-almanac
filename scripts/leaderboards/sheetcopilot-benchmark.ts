// The README has two different populations. Only dataset.xlsx has all 221 tasks.
// The October 2023 README revisions supersede the project figure's VBA Pass@1.
// Both sources agree on the full SheetCopilot row. Only the figure has A50/A90.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { resultTable, percent, guardRepoSnapshot } from '../lib/boards/repo-results.ts';
import { checkChart } from '../lib/boards/transcribed-github-chart.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://raw.githubusercontent.com/BraveGroup/SheetCopilot/HEAD/README.md';
const figure = 'https://sheetcopilot.github.io/img/exp_img/LLM_comparison.png';
const board: Leaderboard = {
  benchmark: 'sheetcopilot-benchmark',
  url: 'https://github.com/BraveGroup/SheetCopilot#evaluation-results',
  feed,
  terms: 'The authors publish the evaluation in the public SheetCopilot README and the action ratios on their project site.',
  headline: 'Pass@1 measures functional correctness on all 221 tasks using the README reference workbooks. The authors revised the VBA result after publishing their project figure.',
  harnesses: 'system',
  stats: {
    exec: { name: 'Exec@1', unit: '%', better: 'higher' },
    a50: { name: 'Action ratio, 50th percentile', unit: 'score', better: 'lower' },
    a90: { name: 'Action ratio, 90th percentile', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const full = md.split('## Evaluation results')[1]?.split('## The aspects')[0]?.split('The performances of SheetCopilot and a VBA-based method')[1];
    if (!md.includes('221 tasks') || !full?.includes('dataset/dataset.xlsx') || !full.includes('dataset/task_sheet_answers')) {
      throw new Error('SheetCopilot coverage changed');
    }
    await checkChart(figure, '70631da065f49d7826087feb91cf2bcc6af628f4d2737708323605804ae728dd');
    const rows: LeaderboardRow[] = [];
    for (const [method, run, pass] of resultTable(full, ['Methods', 'Exec@1', 'Pass@1'])) {
      const exec = percent(run), score = percent(pass);
      if (method === 'GPT-3.5-Turbo') {
        if (exec !== 87.3 || score !== 44.3) throw new Error('SheetCopilot action ratios need review');
        rows.push({ model: guardRepoSnapshot(method), harness: 'SheetCopilot', score, metrics: { exec, a50: 1.50, a90: 3.00 } });
      } else if (method === 'VBA-based') {
        // The authors do not identify a backend for this system in the table.
        rows.push({ model: method, score, metrics: { exec } });
      } else throw new Error('Unknown SheetCopilot method');
    }
    return checkedRows(rows, 2, 'SheetCopilot');
  },
};
export default board;
