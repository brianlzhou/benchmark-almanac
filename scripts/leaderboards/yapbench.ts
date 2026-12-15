// The Space reads yapscores_by_group.csv. Its older yapbench_results.csv has
// fewer models and different fields. YapTax prices excess tokens only, not the run.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/tabularisai/YapBench';
const feed = url + '/raw/main/eval-results/yapscores_by_group.csv';
const board: Leaderboard = {
  benchmark: 'yapbench', url, feed,
  terms: 'The authors publish YapIndex scores in a public Apache-2.0 Hugging Face Space.',
  headline: 'YapIndex averages the median number of excess characters in each of three prompt categories. Lower scores mean shorter replies.',
  parts: {
    a: { name: 'Minimal or ambiguous inputs', group: 'Prompt category' },
    b: { name: 'Short factual questions', group: 'Prompt category' },
    c: { name: 'One-line code or commands', group: 'Prompt category' },
  },
  stats: {
    excessDollars: { name: 'YapTax per 1,000 prompts', unit: 'usd', better: 'lower', note: 'Extra cost from over-generation, excluding the cost of a minimal answer.' },
    priceOut: { name: 'Output price per million tokens', unit: 'usd-per-mtok', better: 'lower' },
    responses: { name: 'Responses', unit: 'count' },
    countA: { name: 'Minimal or ambiguous inputs', unit: 'count' },
    countB: { name: 'Factual questions', unit: 'count' },
    countC: { name: 'Code or commands', unit: 'count' },
    aCi: { name: 'Minimal input 95% interval half-width', unit: 'index' },
    bCi: { name: 'Factual answer 95% interval half-width', unit: 'index' },
    cCi: { name: 'Code answer 95% interval half-width', unit: 'index' },
  },
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map((r) => {
      const read = (key: string) => {
        const value = r[key]?.trim();
        if (!value || !Number.isFinite(+value) || +value < 0) throw new Error('YapBench: invalid ' + key);
        return Number(value);
      };
      const score = read('yapindex');
      const ci = read('yapindex_ci');
      const metrics: Record<string, number> = { responses: read('num_responses') };
      for (const key of ['A','B','C']) {
        metrics[key.toLowerCase()] = read('yapscore_' + key);
        metrics[key.toLowerCase() + 'Ci'] = read('yapscore_' + key + '_ci');
        metrics['count' + key] = read('count_' + key);
      }
      if (Math.abs(score - (metrics.a + metrics.b + metrics.c) / 3) > 0.11 ||
          metrics.countA + metrics.countB + metrics.countC !== metrics.responses) throw new Error('YapBench: category mismatch');
      if (r.yaptax_1k) metrics.excessDollars = read('yaptax_1k');
      if (r.price_1m) metrics.priceOut = read('price_1m');
      const name = r.model.trim().replace(/ \(reasoning\)$/, '');
      const setting = name !== r.model.trim() ? 'Reasoning' : undefined;
      // The July slug is a local alias for Instruct. The reasoning row does
      // not specify which of the two July checkpoints actually ran.
      const model = name === 'qwen/qwen3-235b-a22b-2507' && setting
        ? name + ' (checkpoint unspecified)' : guardW4Snapshot(name);
      return {
        model, setting,
        score, low: score - ci, high: score + ci, metrics,
      };
    });
    return verifyRows(rows, 100, 'YapBench');
  },
};
export default board;
