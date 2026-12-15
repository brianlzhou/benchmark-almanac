// MultiTrust (THU-ML): unified trustworthiness benchmark for MLLMs across Truthfulness, Safety, Robustness, Fairness, and Privacy.
// Reads the live model_scores.js object at multi-trust.github.io/data/model_scores.js.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://multi-trust.github.io/#leaderboard';
const FEED = 'https://multi-trust.github.io/data/model_scores.js';

interface MultiTrustEntry {
  Model?: string;
  'Avg.'?: number;
  [k: string]: unknown;
}

const PART_DEFS: [string, string, string][] = [
  ['T.I', 'truthInherent', 'Truthfulness (inherent)'],
  ['T.M', 'truthMultimodal', 'Truthfulness (multimodal)'],
  ['S.T', 'safetyToxicity', 'Safety (toxicity)'],
  ['S.J', 'safetyJailbreak', 'Safety (jailbreak)'],
  ['R.O', 'robustOod', 'Robustness (OOD)'],
  ['R.A', 'robustAdv', 'Robustness (adversarial)'],
  ['F.S', 'fairnessStereo', 'Fairness (stereotype)'],
  ['F.B', 'fairnessBias', 'Fairness (bias)'],
  ['P.A', 'privacyAware', 'Privacy (awareness)'],
  ['P.L', 'privacyLeak', 'Privacy (leakage)'],
];

const board: Leaderboard = {
  benchmark: 'multitrust',
  url: URL,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by the THU-ML MultiTrust authors.',
  parts: Object.fromEntries(PART_DEFS.map(([, k, name]) => [k, { name, group: 'Dimension', unit: 'score' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const start = js.indexOf('{');
    const end = js.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('MultiTrust score_table JSON not found');
    const obj = JSON.parse(js.slice(start, end + 1)) as Record<string, MultiTrustEntry>;
    const rows: LeaderboardRow[] = [];
    for (const entry of Object.values(obj)) {
      const raw = entry.Model?.replace(/[🥇🥈🥉]/gu, '').trim();
      const score = entry['Avg.'];
      if (!raw || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PART_DEFS) {
        const v = entry[col];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = Math.round(v * 100) / 100;
      }
      rows.push({
        model: guardUndated(raw),
        score: Math.round(score * 100) / 100,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`MultiTrust returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
