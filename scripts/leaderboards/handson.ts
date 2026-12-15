// HandsOn: official unified leaderboard JSON at llltttwww.github.io/HandsOn-website/assets/leaderboard.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://llltttwww.github.io/HandsOn-website/leaderboard.html';
const FEED = 'https://llltttwww.github.io/HandsOn-website/assets/leaderboard.json';

interface HandsOnModel {
  model: string;
  core_trials?: number | null;
  transfer_trials?: number | null;
  core_successes?: number | null;
  transfer_successes?: number | null;
  core_percent?: number | null;
  transfer_percent?: number | null;
  overall_percent?: number | null;
  track?: string;
  evaluation?: string;
  organization?: string;
  ranked?: boolean;
  listed_at?: string | null;
  ci95_percent?: [number, number] | null;
  links?: { report?: string; code?: string };
}

const board: Leaderboard = {
  benchmark: 'handson',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the HandsOn authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  verified: 'evaluated by the HandsOn team',
  parts: {
    core_50: { name: 'Core-50', group: 'Suite' },
    transfer_16: { name: 'Transfer-16', group: 'Suite' },
  },
  stats: {
    coreTrials: { name: 'Core-50 trials', unit: 'count' },
    coreSuccesses: { name: 'Core-50 successes', unit: 'count' },
    transferTrials: { name: 'Transfer-16 trials', unit: 'count' },
    transferSuccesses: { name: 'Transfer-16 successes', unit: 'count' },
  },
  async fetch() {
    const data = await fetchJson<{ models?: HandsOnModel[] }>(FEED);
    const list = data.models ?? [];
    if (!list.length) throw new Error('HandsOn: empty models list');

    const rows: LeaderboardRow[] = [];
    for (const m of list) {
      if (!m.ranked || typeof m.overall_percent !== 'number') continue;
      let rawModel = m.model.trim();
      let setting: string | undefined;
      const moveMatch = rawModel.match(/^(.+?)\s*\((move_eef)\)$/i);
      if (moveMatch) {
        rawModel = moveMatch[1].trim();
        setting = m.track === 'zero_shot' ? 'Zero-shot (move_eef)' : 'move_eef';
      } else if (m.track === 'multi_task') {
        setting = 'Multi-task';
      } else if (m.track === 'zero_shot') {
        setting = 'Zero-shot';
      }
      const metrics: Record<string, number> = {};
      if (typeof m.core_percent === 'number') metrics.core_50 = round(m.core_percent);
      if (typeof m.transfer_percent === 'number') metrics.transfer_16 = round(m.transfer_percent);
      // The headline weights tasks. The two suites can have different trial counts per task.
      for (const suite of ['core', 'transfer'] as const) {
        const trials = m[suite === 'core' ? 'core_trials' : 'transfer_trials'];
        const successes = m[suite === 'core' ? 'core_successes' : 'transfer_successes'];
        if (trials == null && successes == null) continue;
        if (typeof trials !== 'number' || !Number.isSafeInteger(trials) || trials < 1)
          throw new Error('HandsOn: invalid ' + suite + ' trials');
        metrics[suite + 'Trials'] = trials;
        if (successes == null) continue;
        if (!Number.isSafeInteger(successes) || successes < 0 || successes > trials)
          throw new Error('HandsOn: invalid ' + suite + ' successes');
        metrics[suite + 'Successes'] = successes;
      }
      const ci = m.ci95_percent;
      const date = m.listed_at && /^\d{4}-\d{2}-\d{2}$/.test(m.listed_at) ? m.listed_at : undefined;
      const link = m.links?.report || m.links?.code;
      rows.push({
        model: guardSnapshot(rawModel),
        ...(setting ? { setting } : {}),
        ...(date ? { date } : {}),
        ...(m.organization ? { submitter: m.organization } : {}),
        ...(link ? { link } : {}),
        verified: m.evaluation === 'handson_team',
        ...(Array.isArray(ci) && typeof ci[0] === 'number' && typeof ci[1] === 'number' ? { low: ci[0], high: ci[1] } : {}),
        score: round(m.overall_percent),
        metrics,
      });
    }
    if (!rows.length) throw new Error('HandsOn: no valid rows');
    return rows;
  },
};

export default board;
