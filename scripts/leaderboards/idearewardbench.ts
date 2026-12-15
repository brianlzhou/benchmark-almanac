// The source reports no overall score. The headline is the plain mean of the 8 parts, computed by this importer.
// IdeaRewardBench evaluates reward models, LLM judges and research evaluators on 3,056 research idea preferences across review, impact and annotation tracks.
// Table 1 reports all eight percentage accuracy metrics across 25 evaluated systems.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.36487';
const r2 = (v: number) => Math.round(v * 100) / 100;
const tracks = ['Review', 'Impact', 'Annotation', 'All tracks'];
const trackKeys = ['review', 'impact', 'annotation', 'allTracks'];

function usageByEvaluator(tables: string[][][]): Map<string, Record<string, number>> {
  const accounting = tables.find(g => g[0]?.join('|') === ['Evaluator', ...tracks, 'Est. cost (CNY)'].join('|'));
  if (!accounting) throw new Error('IdeaRewardBench Table 12 missing');
  const usage = new Map<string, Record<string, number>>();
  for (const row of accounting.slice(1)) {
    const evaluator = row[0];
    if (evaluator === 'InnoEval') continue; // Table 9 evaluates a separate subset.
    if (usage.has(evaluator) || row.length !== 6) throw new Error('Unexpected Table 12 evaluator');
    const values: Record<string, number> = {};
    for (const [i, track] of trackKeys.entries()) {
      const pair = /^(\d{1,3}(?:,\d{3})*)\s*\/\s*(\d{1,3}(?:,\d{3})*)$/.exec(row[i + 1]);
      if (!pair) throw new Error('Invalid Table 12 token pair for ' + evaluator);
      values[track + 'TokensPerIdea'] = Number(pair[1].replace(/,/g, ''));
      values[track + 'TotalTokens'] = Number(pair[2].replace(/,/g, ''));
    }
    if (row[5] !== 'local inference') {
      if (!/^\d{1,3}(?:,\d{3})*\.\d{2}$/.test(row[5])) throw new Error('Invalid Table 12 estimate');
      values.estimatedCostCny = Number(row[5].replace(/,/g, ''));
    }
    usage.set(evaluator, values);
  }
  return usage;
}

const board: Leaderboard = {
  benchmark: 'idearewardbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.36487',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.36487 with robots.txt allowing HTML access.',
  aliases: {
    'Llama3.1-8B-Instruct': 'llama-3-1-8b',
  },
  headline: 'The paper reports review-grounded, impact-grounded and annotation-grounded tracks without a combined average, so this is the plain mean of all eight percentage accuracy columns from Table 1.',
  stats: {
    estimatedCostCny: { name: 'Estimated API cost', unit: 'cny', note: 'Total across all tracks at the list prices used in Table 12.' },
    ...Object.fromEntries(trackKeys.flatMap((key, i) => [
      [key + 'TokensPerIdea', { name: tracks[i] + ' average tokens per idea', unit: 'tokens', note: 'Published average from Table 12.' }],
      [key + 'TotalTokens', { name: tracks[i] + ' total tokens', unit: 'tokens', note: 'Provider-reported usage from Table 12.' }],
    ])),
  },
  parts: {
    reviewPair: { name: 'Pair accuracy', group: 'Review-grounded', unit: '%', better: 'higher' },
    reviewTop1: { name: 'Top-1 accuracy', group: 'Review-grounded', unit: '%', better: 'higher' },
    reviewPra: { name: 'Pairwise ranking accuracy', group: 'Review-grounded', unit: '%', better: 'higher' },
    impactPair: { name: 'Pair accuracy', group: 'Impact-grounded', unit: '%', better: 'higher' },
    impactTop1: { name: 'Top-1 accuracy', group: 'Impact-grounded', unit: '%', better: 'higher' },
    impactPra: { name: 'Pairwise ranking accuracy', group: 'Impact-grounded', unit: '%', better: 'higher' },
    annotHumanVsLlm: { name: 'Human vs LLM', group: 'Annotation-grounded', unit: '%', better: 'higher' },
    annotLlmVsLlm: { name: 'LLM vs LLM', group: 'Annotation-grounded', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.some((c) => c === 'Review-grounded') && g[1]?.[0] === 'Models' && g[1]?.[7] === 'Human-vs-LLM');
    if (!t) throw new Error('IdeaRewardBench Table 1 not found');
    const usage = usageByEvaluator(ts);

    const keys = [
      'reviewPair', 'reviewTop1', 'reviewPra',
      'impactPair', 'impactTop1', 'impactPra',
      'annotHumanVsLlm', 'annotLlmVsLlm',
    ];
    const rows: LeaderboardRow[] = [];
    let group = '';
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const firstVal = num(r[1]);
      if (!raw) continue;
      if (firstVal === undefined) { group = raw.replace(/\s*\(ours\)/i, '').trim(); continue; }
      const vals = keys.map((_, i) => num(r[i + 1]));
      if (vals.some((v) => v === undefined)) continue;
      const model = raw.replace(/\s*\[[A-Z]\]/g, '').replace(/\s+-\s*/g, '-').trim();
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = vals[i]!; });
      if (group === 'Naive LLM Judge' || group === 'Specialized Idea Evaluators') {
        // The paper's LLM judge list names Llama3.1-8B-Instruct. The evaluator appendix specifies AI Scientist-v1.
        const name = model === 'Llama3.1-8B-Instruct' ? 'Llama3.1-8B' : model === 'AI Scientist' ? 'AI-Scientist-v1' : model;
        const amounts = usage.get(name);
        if (amounts) {
          Object.assign(metrics, amounts);
          usage.delete(name);
        }
      }
      rows.push({
        model,
        ...(group ? { setting: group } : {}),
        score: r2(vals.reduce((a, b) => a! + b!, 0)! / vals.length),
        metrics,
      });
    }
    if (usage.size) throw new Error('Unmatched Table 12 evaluator');
    return checked(rows, 25);
  },
};

export default board;
