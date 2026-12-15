// VL-RouterBench (Shanghai Jiao Tong University and HKUST-GZ, CVPR 2026 Highlight, arXiv:2512.23562):
// vision-language model routing benchmark covering 14 datasets (30,540 samples) over a 17-VLM pool.
// Parses Table 2 (Router Methods: Avg. Acc., Avg. Cost, Rank Score, and Throughput) from arXiv HTML.
// Excludes training-free upper/lower-bound baselines (Oracle, Strongest, Cheapest).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2512.23562';

function meanCell(raw: string): number {
  const cleaned = raw.replace(/\{?\s*\\pm[\s\S]*$/i, '').replace(/±[\s\S]*$/, '').trim();
  return numberCell(cleaned);
}

const datasets = ['HallusionBench', 'InfoVQA', 'MMBench', 'MMMU', 'MMStar', 'RealWorldQA', 'AI2D',
  'MathVerse', 'MathVision', 'MathVista', 'ChartQA', 'DocVQA', 'OCRBench', 'TextVQA', 'All Datasets'];
const lambdas = ['0.0', '10.0', '100.0', '1000.0', '10000.0', '\\infty'];
const lambdaKey = (value: string) => value === '\\infty' ? 'Infinity' : value.replace(/\.0$/, '');
const datasetKey = (name: string) => name.replace(' ', '');
const contexts = [['hard', 'Hard label'], ...lambdas.map(v => ['lambda' + lambdaKey(v), 'λ=' + (v === '\\infty' ? '∞' : v)])];
const evaluations = [
  ['multiCost', 'Multi-cost objective (Table A1)'],
  ['seen', '11 seen datasets (Table A2)'],
  ['heldOut', '3 held-out datasets (Table A2)'],
];
const learned = new Set(['Linear', 'MLP', 'CosineCls', 'RouterDC', 'ZOOTER', 'VLC']);

function appendix(tables: string[][][], model: string): Record<string, number> {
  const result: Record<string, number> = {};
  // Table 2 selects each method's best rank score. Never infer its lambda from the appendix.
  // A3–A8 repeat the same four hard-label results. Verify agreement before storing each once.
  for (const value of lambdas) {
    const grid = tables.find(t => t[0]?.[0] === 'Group' && t[0]?.[10] === 'Soft Label (\\lambda=' + value + ')');
    const col = grid?.[1]?.indexOf(model) ?? -1;
    if (!grid || col < 6 || (col >= 10) !== learned.has(model)) throw new Error('Unexpected VL-RouterBench appendix columns');
    const prefix = col < 10 ? 'hard' : 'lambda' + lambdaKey(value);
    for (const name of datasets) {
      const entries = grid.slice(2).filter(r => r[1] === name);
      if (entries.length !== (name === 'All Datasets' ? 3 : 2)) throw new Error('Missing dataset ' + name);
      for (const row of entries) {
        const suffix = row[2].startsWith('Avg. Acc.') ? 'Accuracy' : row[2].startsWith('Avg. Cost') ? 'Cost10k'
          : name === 'All Datasets' && row[2].startsWith('Rank Score') ? 'RankScore' : undefined;
        if (!suffix) throw new Error('Unexpected appendix metric ' + row[2]);
        const key = prefix + datasetKey(name) + suffix;
        const cell = numberCell(row[col]);
        if (key in result && result[key] !== cell) throw new Error('Conflicting hard-label values for ' + model);
        result[key] = cell;
      }
    }
  }
  if (Object.keys(result).length !== 31 * (learned.has(model) ? lambdas.length : 1)) throw new Error('Incomplete appendix');
  const multi = tables.find(t => t[0]?.[0] === 'Router' && t[0]?.[3]?.startsWith('Avg. Mem.'))?.find(r => r[0] === model);
  const held = tables.find(t => t[0]?.[0] === 'Router' && t[0]?.[1] === 'ID' && t[0]?.[4] === 'OOD')?.find(r => r[0] === model);
  if (multi && held) {
    const [a, c, m, s, rank] = multi.slice(1).map(numberCell);
    Object.assign(result, { multiCostAccuracy: a, multiCostCost10k: c, multiCostMemory: m, multiCostRankScore: s, multiCostRank: rank });
    ['seenAccuracy', 'seenCost10k', 'seenRankScore', 'heldOutAccuracy', 'heldOutCost10k', 'heldOutRankScore']
      .forEach((key, i) => { result[key] = numberCell(held[i + 1]); });
  } else if (['RouterDC', 'VLC', 'MLP'].includes(model)) throw new Error('Missing Table A1 or A2');
  return result;
}

function dispersion(row: string[]): Record<string, number> {
  const result: Record<string, number> = {};
  ['avgAccuracySd', 'avgCost10kSd', 'rankScoreSd'].forEach((key, i) => {
    const match = /\{\\pm\s+(\d+(?:\.\d+)?)\}$/.exec(row[i + 1]);
    if (!match) throw new Error('Missing Table 2 standard deviation');
    result[key] = numberCell(match[1]);
  });
  return result;
}

const board: Leaderboard = {
  benchmark: 'vl-routerbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.23562',
  feed: `${FEED} (Table 2)`,
  terms: PAPER_TERMS,
  notModels: /^(?:Oracle|Strongest|Cheapest)$/i,
  stats: {
    rank: { name: 'Table 2 rank', better: 'lower' },
    avgAccuracySd: { name: 'Average accuracy standard deviation (percentage points)' },
    avgCost10kSd: { name: 'Standard deviation of cost per 10K samples', unit: 'usd' },
    rankScoreSd: { name: 'Rank score standard deviation', unit: 'score' },
    multiCostMemory: { name: 'Multi-cost average KV-cache memory (MiB)' },
    multiCostRank: { name: 'Multi-cost rank', better: 'lower' },
    ...Object.fromEntries(evaluations.flatMap(([key, label]) => [
      [key + 'Accuracy', { name: label + ' accuracy', unit: '%', better: 'higher' }],
      [key + 'Cost10k', { name: label + ' cost per 10K samples', unit: 'usd', better: 'lower' }],
      [key + 'RankScore', { name: label + (key === 'multiCost' ? ' RS*' : ' rank score'), unit: 'score', better: 'higher' }],
    ])),
    ...Object.fromEntries(contexts.flatMap(([prefix, label]) => [
      [prefix + 'AllDatasetsRankScore', { name: label + ' rank score', unit: 'score', better: 'higher' }],
      ...datasets.flatMap(name => [
        [prefix + datasetKey(name) + 'Accuracy', { name: label + ' ' + name + ' accuracy', unit: '%', better: 'higher' }],
        [prefix + datasetKey(name) + 'Cost10k', { name: label + ' ' + name + ' cost per 10K samples', unit: 'usd', better: 'lower' }],
      ]),
    ])),
    avgAccuracy: { name: 'Average accuracy', unit: '%', better: 'higher' },
    avgCost10k: { name: 'Average cost per 10K samples', unit: 'usd', better: 'lower' },
    throughput: { name: 'Throughput', unit: 'tokens/s', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const tbl = ts.find(
      (t) =>
        t.length >= 14 &&
        t[0]?.[0] === 'Router' &&
        t[0]?.some((c) => /Rank Score/i.test(c)) &&
        t[0]?.some((c) => /Throughput/i.test(c)),
    );
    if (!tbl) throw new Error('VL-RouterBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = r[0]?.trim();
      if (!name || r.length < 6) continue;
      // Skip section header rows (duplicated across all columns) and training-free baselines
      if (r[0] === r[1] || /^(?:Oracle|Strongest|Cheapest)$/i.test(name)) continue;

      const avgAccuracy = meanCell(r[1]);
      const avgCost10k = meanCell(r[2]);
      const score = meanCell(r[3]);
      const throughputK = meanCell(r[5]);
      const method = name.replace(/\s*\[\s*\d+\s*\]$/, '');
      const reportsSd = learned.has(method);

      rows.push({
        model: name,
        score,
        ...(reportsSd ? { trials: 5 } : {}), // Appendix I specifies five independent trials for these six methods.
        metrics: {
          rank: numberCell(r[4]),
          ...(reportsSd ? dispersion(r) : {}),
          ...appendix(ts, method),
          avgAccuracy,
          avgCost10k,
          throughput: Math.round(throughputK * 1000),
        },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
