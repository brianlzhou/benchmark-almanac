// Transluce's released means for Figures 5 and 15. Each point covers 21 tasks, three replicates per task.
// docs/protocol.md describes both KL estimates. The mean KL may be slightly negative near zero.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseCsvGrid } from '../lib/boards/lb-w3-hf-util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';
import { cardNumber } from '../lib/boards/hf-card-tables.ts';

const dir = 'methods/figures/data/';
const raw = 'https://raw.githubusercontent.com/TransluceAI/PosteriorBench/HEAD/' + dir;
const file = 'main_comparison_points.csv';
const columns = [
  'method', 'setting', 'construction_inferences', 'capped_forward_kl',
  'capped_forward_kl_se', 'reverse_kl', 'reverse_kl_se',
];
const estimateColumns = [
  'method', 'setting', 'runs', 'own_estimate', 'fallback_estimate', 'construction_inferences',
  'abs_log_error', 'abs_log_error_se',
];

function kl(cell: string, cap = Infinity): number {
  return cell.startsWith('-') ? -cardNumber(cell.slice(1)) : cardNumber(cell, cap);
}

const board: Leaderboard = {
  benchmark: 'posteriorbench',
  url: 'https://github.com/TransluceAI/PosteriorBench/blob/HEAD/' + dir + file,
  feed: raw + file,
  terms: 'Transluce publishes the main comparison and probability estimation data as public CSVs in the PosteriorBench repository.',
  headline: 'Capped forward KL divergence in nats, averaged across 21 tasks after three replicates per task. Lower is better.',
  harnesses: 'system',
  stats: {
    stderr: { name: 'Capped forward KL standard error (nats)', unit: 'score' },
    reverseKl: { name: 'Reverse KL (nats)', unit: 'score', better: 'lower' },
    reverseKlSe: { name: 'Reverse KL standard error (nats)', unit: 'score' },
    inferences: { name: 'Mean construction inferences', unit: 'count', better: 'lower' },
    absLogError: { name: 'Absolute log error of p(S) estimate (nats)', unit: 'score', better: 'lower' },
    absLogErrorSe: { name: 'Absolute log error standard error (nats)', unit: 'score' },
    estimateRuns: { name: 'Runs for p(S) estimation', unit: 'count' },
    ownEstimate: { name: 'Runs using the sampler’s p(S) estimate', unit: 'count' },
    fallbackEstimate: { name: 'Runs using the fallback p(S) estimate', unit: 'count' },
  },
  async fetch() {
    const [head, ...points] = parseCsvGrid(await fetchText(board.feed));
    if (head?.join('|') !== columns.join('|') || points.length !== 214) {
      throw new Error('PosteriorBench: check Figure 5 scope and columns');
    }
    const [header, ...estimates] = parseCsvGrid(await fetchText(raw + 'estimating_ps_points.csv'));
    if (header?.join('|') !== estimateColumns.join('|') || estimates.length !== 203) {
      throw new Error('PosteriorBench: check Figure 15 scope and columns');
    }
    const byPoint = new Map(estimates.map(r => [JSON.stringify(r.slice(0, 2)), r]));
    if (byPoint.size !== estimates.length) throw new Error('PosteriorBench: duplicate estimate');
    const rows = points.map(cells => {
      const [method, setting, inferences, forward, stderr, reverse, reverseSe] = cells;
      if (cells.length !== columns.length || !/^[a-z][a-z0-9-]*(?:\+composition)?$/.test(method) ||
          !/^(?:none|[BKu]=[1-9]\d*)$/.test(setting)) throw new Error('PosteriorBench: invalid sampler or setting');
      const metrics: Record<string, number> = {
        stderr: cardNumber(stderr), reverseKl: kl(reverse),
        reverseKlSe: cardNumber(reverseSe), inferences: cardNumber(inferences),
      };
      // Figure 15 excludes Replay. Match by exact method and setting, never by row order or cost.
      if (method !== 'replay') {
        const key = JSON.stringify([method, setting]);
        const entry = byPoint.get(key);
        if (entry?.length !== estimateColumns.length) throw new Error('PosteriorBench: missing estimate for ' + key);
        const [, , runs, own, fallback, cost, error, errorSe] = entry;
        // The two CSV exports differ in the last floating-point digits of some repeated costs.
        if (runs !== '63' || !/^\d+$/.test(own) || !/^\d+$/.test(fallback) || Number(own) + Number(fallback) !== 63 ||
            Math.abs(cardNumber(cost) - metrics.inferences) > 2 * Number.EPSILON * metrics.inferences) {
          throw new Error('PosteriorBench: inconsistent run count or construction cost for ' + key);
        }
        metrics.estimateRuns = Number(runs);
        metrics.ownEstimate = Number(own);
        metrics.fallbackEstimate = Number(fallback);
        metrics.absLogError = cardNumber(error);
        metrics.absLogErrorSe = cardNumber(errorSe);
        byPoint.delete(key);
      }
      // Qwen supplies the target distribution. The scored system is the sampler.
      return { model: 'Qwen3.5-0.8B', harness: method, setting, trials: 3, score: kl(forward, 50), metrics };
    });
    if (byPoint.size || new Set(rows.map(r => r.harness)).size !== 24) {
      throw new Error('PosteriorBench: check sampler families and unmatched estimates');
    }
    return verifyRows(rows, 214, board.benchmark);
  },
};
export default board;
