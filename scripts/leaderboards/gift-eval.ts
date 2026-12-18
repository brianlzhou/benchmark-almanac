// GIFT-Eval compares forecasting methods. Its overall table groups entries by test leakage and sorts each group by mean MASE rank, lower first.
// The live Space configuration contains the overall table and four breakdowns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { requireBoard, unique, value } from '../lib/boards/published-rankings.ts';
import { fetchJson } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const FEED = "https://salesforce-gift-eval.hf.space/config";

type Table = { headers: string[]; data: (string | number | null)[][] };

const details = ['T', 'model', 'Precision', 'Type', 'Hub License', 'Hub ❤️', '#Params (B)', 'Organization', 'Test Leak.', 'Replication Code'];
const breakdown = (...names: string[]) => names.flatMap(name => ['CRPS', 'MASE', 'Rank'].map(metric => name + ' (' + metric + ')'));
const columns = [
  ['MASE', 'MASE_Rank', 'CRPS', 'CRPS_Rank'],
  breakdown('Econ/Fin', 'Energy', 'Healthcare', 'Nature', 'Sales', 'Transport', 'Web/CloudOps'),
  breakdown('Daily', 'Hourly', 'Minutely', 'Monthly', 'Quarterly', 'Secondly', 'Weekly', 'Yearly'),
  breakdown('long', 'medium', 'short'),
  breakdown('multivariate', 'univariate'),
];

const board: Leaderboard = {
  benchmark: "gift-eval",
  url: "https://huggingface.co/spaces/Salesforce/GIFT-Eval",
  feed: FEED,
  headline: 'Mean MASE rank over dataset, horizon and frequency combinations. The publisher rounds ranks of 100 or more to two significant digits.',
  terms: "The Space lists apache-2.0 for its repository. https://huggingface.co/spaces/Salesforce/GIFT-Eval/blob/main/README.md",
  stats: {
    MASE: { name: 'Mean absolute scaled error', unit: 'score', better: 'lower' },
    CRPS: { name: 'Continuous ranked probability score', unit: 'score', better: 'lower' },
    CRPS_Rank: { name: 'Mean CRPS rank across datasets', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const config = await fetchJson<{components: {type: string; props: {value: Table}}[]}>(FEED);
    const grids = config.components.filter(c => c.type === 'leaderboard').map(c => c.props.value);
    requireBoard(grids.length === columns.length, 'GIFT-Eval tables');
    const rows = new Map<string, LeaderboardRow>();
    const parts: NonNullable<Leaderboard['parts']> = {};
    for (const [i, grid] of grids.entries()) {
      const group = ['Overall', 'Domain', 'Frequency', 'Term Length', 'Variate Type'][i];
      const expected = [...details, ...columns[i]];
      requireBoard(JSON.stringify(grid.headers) === JSON.stringify(expected), 'GIFT-Eval ' + group + ' columns');
      const seen = new Set<string>();
      for (const cells of grid.data) {
        requireBoard(Array.isArray(cells) && cells.length === expected.length, 'GIFT-Eval row width');
        const raw = cells[1];
        requireBoard(typeof raw === 'string' && !seen.has(raw), 'GIFT-Eval missing or duplicate model');
        seen.add(raw);
        requireBoard(cells[8] === 'Yes' || cells[8] === 'No', 'GIFT-Eval test leakage');
        const setting = 'Test Leak.: ' + cells[8];
        if (!i) {
          const model = text(raw).replace(/\s*\(\s*code\s*\)\s*$/i, '').trim();
          const link = raw.match(/href="(https?:\/\/[^"]+)"/)?.[1];
          const score = cells[11];
          requireBoard(typeof score === 'number', 'GIFT-Eval MASE rank');
          rows.set(raw, {
            model, score: value(score, 1, Infinity), setting, link,
            submitter: cells[7] && cells[7] !== '?' ? String(cells[7]) : undefined,
            license: cells[4] !== '?' ? String(cells[4]) : undefined,
            params: Number(cells[6]) || undefined, metrics: {},
          });
        }
        // The breakdowns are in a different order from the ranking.
        const row = rows.get(raw);
        requireBoard(row && row.setting === setting, 'GIFT-Eval unmatched model or setting');
        for (let j = details.length; j < expected.length; j++) {
          const key = expected[j];
          if (key === 'MASE_Rank') continue;
          row.metrics![key] = value(cells[j], /Rank\)?$/.test(key) ? 1 : 0, Infinity);
          if (i) parts[key] = { name: key, group, better: 'lower' };
        }
      }
      requireBoard(seen.size === rows.size, 'GIFT-Eval incomplete ' + group);
    }
    const result = unique([...rows.values()], 203);
    this.parts = parts;
    return result;
  },
};
export default board;
