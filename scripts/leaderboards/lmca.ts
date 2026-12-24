// LMCA conceptual argumentation score on the published 0–100 scale. Includes effort, cost per response, uncertainty and the reported mean and variance.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { criSubject } from '../lib/boards/conceptual-reasoning.ts';
import { num } from '../lib/html.ts';
import { CRI_ALIASES } from './dtbench.ts';
const FEED = "https://conceptualreasoning.ai/data/cri-scores.csv";
const board: Leaderboard = {
  benchmark: "lmca",
  url: "https://conceptualreasoning.ai/lmca",
  feed: FEED,
  terms: "Public results published by the benchmark authors at conceptualreasoning.ai; retain source attribution and follow the upstream terms.",
  aliases: { ...CRI_ALIASES },
  stats: {
    mean: { name: 'Raw mean score', unit: 'score', better: 'higher' },
  },
  chart: { title: 'LMCA score versus cost', x: {key: 'cost', label: 'Cost per response', unit: '$', better: 'lower', log: true}, y: {key: 'score', label: 'LMCA', unit: '%', better: 'higher'} },
  async fetch() {
    const out: LeaderboardRow[] = [];
    for (const r of parseCsv(await fetchText(FEED))) {
      const score = num(r.lmca); if (!r.model || score === undefined) continue;
      const cost = num(r.lmca_cost), ci = num(r.lmca_ci);
      const metrics: Record<string, number> = {};
      if (ci !== undefined) { metrics.ciLow = score - ci; metrics.ciHigh = score + ci; }
      if (cost !== undefined) metrics.cost = cost;
      const mean = num(r.lmca_mean), variance = num(r.lmca_variance);
      if (mean !== undefined) metrics.mean = mean;
      if (variance !== undefined) metrics.variance = variance;
      out.push({...criSubject(r), score, setting: r.effort || undefined, cost, metrics, low: metrics.ciLow, high: metrics.ciHigh});
    }
    if (!out.length) throw new Error('LMCA score column missing');
    return out;
  },
};
export default board;
