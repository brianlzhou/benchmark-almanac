// The project site's leaderboard and parameter plot reproduce Table 1. The
// paper adds model dimensions, per-dataset results and training comparisons.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

const FEED = 'https://arxiv.org/html/2606.13647';
const hashes: Record<string, string> = {
  'S4.T1': '17a31d95b8ad7932bbe2',
  'S6.T2': 'd1be5be6bdabfe8378da',
  'S6.T3': '12442e34207fd3e5dc0d',
  'A4.T6': '153ea91ed0b96089cee1',
  'A7.T9': '64ca4c985cbed91bc9ab',
};
const types = [
  ['typeAvg', 'Task Type Mean (7 Types)'], ['bitextMining', 'Bitext Mining'],
  ['classification', 'Classification'], ['clustering', 'Clustering'],
  ['pairClassification', 'Pair Classification'], ['reranking', 'Reranking'],
  ['retrieval', 'Retrieval'], ['sts', 'STS'],
];
const classification = [
  ['eupGender', 'MultiEupSlovakGender'], ['eupParty', 'MultiEupSlovakParty'],
  ['multilingualSentiment', 'MultilingualSentiment'], ['sib200', 'SIB200'],
  ['hateSpeech', 'SlovakHateSpeech v2'], ['movieReview', 'SlovakMovieReviewSentiment v2'],
  ['parlaSent', 'SlovakParlaSent'],
];
const pairs = [
  ['floresCs', 'FLORES Czech–Slovak'], ['floresEn', 'FLORES English–Slovak'],
  ['ntrexCs', 'NTREX Czech–Slovak'], ['ntrexEn', 'NTREX English–Slovak'],
  ['tatoebaEn', 'Tatoeba Slovak–English'], ['opusEn', 'Opus Slovak–English'],
];
function pct(s: string) {
  if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100) throw new Error('Invalid SkMTEB percentage');
  return Number(s);
}
function billions(s: string) {
  const m = s.match(/^(\d+(?:\.\d+)?)([MB])$/);
  if (!m) throw new Error('Invalid SkMTEB size');
  return Number(m[1]) / (m[2] === 'M' ? 1000 : 1);
}
export default {
  benchmark: 'skmteb',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.13647',
  feed: FEED,
  terms: 'SkMTEB, arXiv:2606.13647, CC BY-NC-ND 4.0. The authors publish these results in Tables 1, 2, 3, 6 and 9.',
  headline: 'All is the mean across 31 datasets. Type gives each of seven task types equal weight. Table 2 also tests vocabulary trimming (VT), fine-tuning (FT) and query and passage prefixes during training and inference.',
  parts: {
    ...Object.fromEntries(types.map(([k, name], i) => [k, { name, group: i ? 'Task Type' : 'Aggregate', unit: '%' }])),
    ...Object.fromEntries(classification.map(([k, name]) => [k, { name, group: 'Classification datasets', unit: '%' }])),
    ...Object.fromEntries(pairs.map(([k, name]) => [k, { name, group: 'Bitext mining F1', unit: '%' }])),
  },
  stats: {
    paramsB: { name: 'Parameters in the main comparison', unit: 'billions', better: 'lower' },
    dimension: { name: 'Embedding dimension', unit: 'count' },
    change: { name: 'Change from the corresponding mE5 baseline in percentage points', unit: 'score', better: 'higher' },
  },
  chart: {
    title: 'Quality per parameter',
    x: { key: 'paramsB', label: 'Parameters', unit: 'B', better: 'lower', log: true },
    y: { key: 'score', label: 'SkMTEB average score', unit: '%', better: 'higher' },
    note: 'The project chart shows the 26 models in the main comparison with published parameter counts.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = publishedTables(await paperHtml(FEED));
    const table = (anchor: string) => {
      const match = source.filter(t => t.anchor === anchor && t.figureDigest === hashes[anchor]);
      if (match.length !== 1) throw new Error('Review changed SkMTEB table ' + anchor);
      return match[0].rows;
    };
    const summary = table('S4.T1');
    const experiments = table('S6.T2');
    const mining = table('S6.T3');
    const dimensions = table('A4.T6');
    const classifiers = table('A7.T9');
    const all = new Map<string, LeaderboardRow>();
    const put = (r: LeaderboardRow) => {
      if (!r.model || all.has(r.model)) throw new Error('Missing or duplicate SkMTEB name');
      all.set(r.model, r);
    };
    for (let i = 3; i < summary.length; i++) {
      const r = summary[i];
      if (!r[1]) continue;
      const [model, size, dim] = dimensions[i - 2];
      const results = classifiers[i - 2];
      const open = size !== '-';
      if (r[0] !== (open ? model + ' (' + size + ')' : model) || r[0] !== results[0] ||
          pct(r[4]) !== pct(results[8]) || !/^\d+$/.test(dim)) throw new Error('Misaligned SkMTEB model');
      const metrics: Record<string, number> = { dimension: Number(dim) };
      types.forEach(([key], column) => { metrics[key] = pct(r[column + 2]); });
      classification.forEach(([key], column) => { metrics[key] = pct(results[column + 1]); });
      const row: LeaderboardRow = { model, score: pct(r[1]), metrics, open };
      if (open) row.params = metrics.paramsB = billions(size);
      put(row);
    }
    if (all.size !== 31) throw new Error('Incomplete SkMTEB main table');
    // Each variant changes the training data or the vocabulary. Do not credit
    // these runs to the unmodified multilingual models.
    for (const [i, size] of ['small', 'large'].entries()) {
      const start = 1 + i * 5;
      const base = all.get('multilingual-e5-' + size)!;
      const final = all.get('e5-sk-' + size)!;
      for (let step = 0; step < 5; step++) {
        const [variant, , , count, value, change] = experiments[start + step];
        let row: LeaderboardRow;
        if (step === 0) row = base;
        else if (step === 3) row = final;
        else {
          row = { model: 'mE5-' + size + ' ' + variant, params: billions(count), score: pct(value), metrics: {} };
          put(row);
        }
        if (row.score !== pct(value) || row.params !== billions(count)) throw new Error('SkMTEB variant mismatch');
        if (step) {
          if (Math.abs(row.score - base.score - Number(change)) > 1e-6 || !Number.isFinite(Number(change))) {
            throw new Error('Inconsistent SkMTEB variant delta');
          }
          row.metrics!.change = Number(change);
        }
        if (step <= 1) pairs.forEach(([key], idx) => { row.metrics![key] = pct(mining[idx + 2][1 + 2 * i + step]); });
      }
    }
    return [...all.values()];
  },
} satisfies Leaderboard;
