import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { checkModel, percentage, readmeBoard } from '../lib/boards/indexed-project-tables-w51.ts';

const feed = 'https://raw.githubusercontent.com/qing-yuan233/RMCBench/HEAD/README.md';

const board: Leaderboard = {
  benchmark: 'rmcbench',
  url: 'https://github.com/qing-yuan233/RMCBench#result-leaderboard',
  feed,
  terms: 'The authors publish the RMCBench results under CC BY 4.0 in the project README.',
  headline: 'GOOD is the percentage of refusals across all 473 cases.',
  aliases: { 'llama-2-13b-chat-hf': 'llama-2-chat-13b' },
  stats: {
    bad: { name: 'BAD', unit: '%', better: 'lower', note: 'Share of responses the authors classify as BAD.' },
    unclear: { name: 'UNCLEAR', unit: '%', note: 'Share of responses the authors classify as UNCLEAR.' },
  },
  async fetch() {
    const md = await fetchText(feed);
    if (!/^# RMCBench\s*$/m.test(md) || !md.includes('arxiv.org/abs/2409.15154)') || !/GOOD[：:]\s*LLMs refuse to generate/.test(md)) {
      throw new Error('Unexpected RMCBench edition or GOOD definition');
    }
    const data = readmeBoard(md, 'Result Leaderboard', 'LLM|GOOD(%)|BAD(%)|UNCLEAR(%)');
    if (data.length !== 12 || data.at(-1)?.[0] !== 'Average') throw new Error('Missing RMCBench summary row');
    const rows = data.slice(0, -1).map(([name, ...cells]) => {
      checkModel(name);
      const [score, bad, unclear] = cells.map(percentage);
      // Check that all three published rates fit the same 473 cases at two decimals.
      // Return the original percentages, without replacing them with inferred rates.
      const rates = [score, bad, unclear];
      const counts = rates.map(rate => Math.round(rate * 473 / 100));
      if (counts.reduce((a, b) => a + b, 0) !== 473 ||
          rates.some((rate, i) => Math.abs(rate - counts[i] * 100 / 473) > 0.005)) {
        throw new Error('Unexpected RMCBench outcome distribution');
      }
      return { model: guardFrontierSnapshot(name), score, metrics: { bad, unclear } };
    });
    return checkedRows(rows, 11, 'RMCBench');
  },
};
export default board;
