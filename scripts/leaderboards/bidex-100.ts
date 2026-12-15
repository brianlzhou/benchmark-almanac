// BiDex-100: official leaderboard data from robbyant-research.github.io/BiDex-100/static/js/data.js.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://robbyant-research.github.io/BiDex-100/leaderboard.html';
const FEED = 'https://robbyant-research.github.io/BiDex-100/static/js/data.js';

interface BidexModel {
  id: string;
  name: string;
  all_succ: number;
  all_score?: number;
  id_succ?: number;
  ood_succ?: number;
}
type AxisAgg = Record<string, Record<string, { id_succ?: number; ood_succ?: number }>>;

const board: Leaderboard = {
  benchmark: 'bidex-100',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard data published by the BiDex-100 authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    id_succ: { name: 'In-distribution', group: 'Split' },
    ood_succ: { name: 'Out-of-distribution', group: 'Split' },
    generalization: { name: 'Generalization', group: 'Capability' },
    instruction_following: { name: 'Instruction following', group: 'Capability' },
    limited_demonstrations: { name: 'Limited demonstrations', group: 'Capability' },
    long_horizon: { name: 'Long horizon', group: 'Capability' },
    memory: { name: 'Memory', group: 'Capability' },
  },
  stats: {
    progress_score: { name: 'Overall progress score', unit: '%', better: 'higher' },
  },
  async fetch() {
    const js = await fetchText(FEED);
    const models = jsonAfter<BidexModel[]>(js, 'const MODELS=');
    const axisAgg = jsonAfter<AxisAgg>(js, 'const AXIS_AGG=');
    if (!models?.length) throw new Error('BiDex-100: MODELS missing');

    const axisMap: [string, string][] = [
      ['Generalization', 'generalization'],
      ['Instruction_Following', 'instruction_following'],
      ['Limited_Demonstrations', 'limited_demonstrations'],
      ['Long_Horizon', 'long_horizon'],
      ['Memory', 'memory'],
    ];

    const rows: LeaderboardRow[] = [];
    for (const m of models) {
      if (typeof m.all_succ !== 'number') continue;
      const metrics: Record<string, number> = {};
      if (typeof m.id_succ === 'number') metrics.id_succ = round(m.id_succ);
      if (typeof m.ood_succ === 'number') metrics.ood_succ = round(m.ood_succ);
      if (typeof m.all_score === 'number') metrics.progress_score = round(m.all_score);
      for (const [src, dst] of axisMap) {
        const ax = axisAgg?.[src]?.[m.id];
        if (ax && typeof ax.id_succ === 'number' && typeof ax.ood_succ === 'number') {
          metrics[dst] = round((ax.id_succ + ax.ood_succ) / 2);
        }
      }
      rows.push({
        model: m.name,
        score: round(m.all_succ),
        trials: 50,
        metrics,
      });
    }
    if (!rows.length) throw new Error('BiDex-100: no valid rows');
    return rows;
  },
};

export default board;
