import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, count, numberIn, plainCsv, requireSummary } from '../lib/boards/public-result-tables.ts';

const feed = 'https://raw.githubusercontent.com/fa1zn/ColumbusBench/main/data/scores.csv';

export function columbusRows(csv: string) {
  const raw = plainCsv(csv, 'Name,Balanced_pct,Columbus_pct,Pass_rate,Passed,Failed,Output_limit');
  return checked(raw.map(([model, balanced, score, pass, passed, failed, limit]) => {
    const n = count(passed, 42), f = count(failed, 42), l = count(limit, 42);
    requireSummary(n + f + l === 42 && Math.abs(numberIn(pass) - 100 * n / 42) <= 0.00051, '42 attempts');
    return {
      model, score: numberIn(score), preserveScorePrecision: true,
      metrics: { balanced: numberIn(balanced), pass: numberIn(pass), passed: n, failed: f, outputLimit: l },
    };
  }), 18);
}

export default {
  benchmark: 'columbusbench',
  url: 'https://www.generalarithmetic.com/research/columbusbench/',
  feed,
  terms: 'The authors publish these aggregate scores in a public repository.',
  headline: 'The Columbus score uses the authors’ local occupation weights. The balanced score uses a separate weighting.',
  stats: {
    balanced: { name: 'Balanced score', unit: 'index', better: 'higher' },
    pass: { name: 'Pass rate', unit: '%', better: 'higher' },
    passed: { name: 'Passed', unit: 'count', better: 'higher' },
    failed: { name: 'Failed', unit: 'count', better: 'lower' },
    outputLimit: { name: 'Output limit', unit: 'count', better: 'lower' },
  },
  exactMetrics: ['balanced', 'pass'],
  async fetch() { return columbusRows(await fetchText(feed)); },
} satisfies Leaderboard;
