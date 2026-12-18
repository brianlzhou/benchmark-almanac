import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, count, markdownRows, numberIn, requireSummary } from '../lib/boards/public-result-tables.ts';

const feed = 'https://raw.githubusercontent.com/HiDream-ai/API-World/main/README.md';
const parts = {
  su: 'Spatial understanding', tc: 'Temporal control', pf: 'Physical factuality', cr: 'Causal reasoning',
  pl: 'Planning', cc: 'Cross-view consistency', cp: 'Counterfactual prediction',
};

export function apiWorldRows(text: string) {
  const captions = text.split(/\r?\n/).filter((line) => line.startsWith('Results across all **'));
  requireSummary(
    captions.length === 1 &&
    captions[0].startsWith('Results across all **1,064 episodes** (generated with `bench/dataset/*/*.prompt.refined.txt`) on a 0–100 scale (higher is better;'),
    'API World Bench scope',
  );
  const table = markdownRows(text, ['Rank', 'Model', 'SU', 'TC', 'PF', 'CR', 'PL', 'CC', 'CP', 'Overall']);
  return checked(table.map(([rank, model, ...values], index) => {
    const score = numberIn(values[7]);
    const metrics = Object.fromEntries(Object.keys(parts).map((k, i) => [k, numberIn(values[i])]));
    metrics.publishedRank = count(rank, table.length);
    requireSummary(metrics.publishedRank === index + 1, 'API World rank');
    if (index > 0) requireSummary(score <= numberIn(table[index - 1][9]), 'API World score order');
    return { model, score, metrics, preserveScorePrecision: true };
  }), 11);
}

export default {
  benchmark: 'api-world-bench', url: 'https://github.com/HiDream-ai/API-World#leaderboard', feed,
  terms: 'The project publishes an aggregate leaderboard in its public README.',
  headline: 'Overall covers all 1,064 episodes with refined prompts.',
  parts,
  stats: { publishedRank: { name: 'Published rank', unit: 'count', better: 'lower' } },
  async fetch() { return apiWorldRows(await fetchText(feed)); },
} satisfies Leaderboard;
