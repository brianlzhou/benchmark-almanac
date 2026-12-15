// The public unified and cross-framework tables refer to the same original 337 rounds.
// The separate Teams comparison uses a different task set and score. Keep it out.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r1-tables.ts';

const ORIGIN = 'https://www.clawarena.cc';
const FEED = ORIGIN + '/data/leaderboard_unified.json';
const CROSS = ORIGIN + '/data/leaderboard_cross_framework.json';
const names: Record<string, string> = { gpt55: 'GPT-5.5', gpt51: 'GPT-5.1', kimi_k25: 'Kimi-K2.5' };
type RecordRow = Record<string, unknown>;
function value(x: unknown) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 100) throw new Error('Invalid ClawArena score');
  return x;
}
function label(x: unknown) {
  if (typeof x !== 'string' || !x.trim() || /[<>]/.test(x)) throw new Error('Invalid ClawArena label');
  return x.trim();
}
const board: Leaderboard = {
  benchmark: 'clawarena',
  harnesses: 'system',
  url: ORIGIN + '/leaderboard',
  feed: FEED,
  terms: 'The ClawArena authors publish both public rankings. Credit the original competition and each model and framework pairing.',
  headline: 'ClawArena reports the Composite Reliability Score for each model and framework across 337 rounds. The cross-framework table also reports robustness.',
  parts: {
    mc: { name: 'Multiple-choice exact match', group: 'Task type', unit: '%' },
    ec: { name: 'Executable check pass rate', group: 'Task type', unit: '%' },
  },
  stats: {
    tcr: { name: 'Task completion rate', unit: '%', better: 'higher', note: 'The average gives each scenario equal weight.' },
    sc: { name: 'Success cohesion', unit: '%', better: 'higher', note: 'How often correct responses form long runs.' },
    fd: { name: 'Failure dispersion', unit: '%', better: 'higher', note: 'How evenly failures spread across rounds.' },
    robustness: { name: 'Robustness', unit: '%', better: 'higher' },
  },
  async fetch() {
    const all = await fetchJson<RecordRow[]>(FEED);
    const cross = await fetchJson<Record<string, RecordRow[]>>(CROSS);
    if (!Array.isArray(all) || all.length < 20 || Object.keys(names).some(k => !Array.isArray(cross[k]))) {
      throw new Error('ClawArena rankings missing');
    }
    const rows = new Map<string, LeaderboardRow>();
    const combined = new Set<string>();
    const shared = new Set<string>();
    function add(r: RecordRow, key?: string) {
      const model = guardSnapshot(label(key ? names[key] : r.model));
      const harness = label(r.framework);
      const pair = JSON.stringify([model, harness]);
      const score = value(r.crs);
      const metrics: Record<string, number> = {
        tcr: value(key ? r.tcr_avg : r.tcr),
        mc: value(key ? r.tcr_mc : r.mc),
        ec: value(key ? r.tcr_ec : r.ec),
        sc: value(r.sc), fd: value(r.fd),
      };
      if (key) {
        if (combined.has(pair)) throw new Error('Duplicate cross-framework result');
        combined.add(pair);
        const previous = rows.get(pair);
        if (previous) {
          if (previous.score !== score || Object.entries(metrics).some(([k, v]) => previous.metrics?.[k] !== v)) {
            throw new Error('ClawArena rankings disagree for ' + model + ' with ' + harness);
          }
          shared.add(model);
        }
        // Use the published number. Rounded robustness and TCR need not reproduce the published CRS.
        metrics.robustness = value(r.rob);
      } else if (rows.has(pair)) throw new Error('Duplicate ClawArena model and framework');
      rows.set(pair, { model, harness, score, metrics });
    }
    for (const r of all) add(r);
    for (const [key, group] of Object.entries(cross)) {
      if (!Object.hasOwn(names, key) || !Array.isArray(group) || group.length < 4) throw new Error('Unknown or incomplete cross-framework comparison');
      for (const r of group) add(r, key);
    }
    for (const model of Object.values(names)) if (!shared.has(model)) throw new Error('Missing shared ClawArena entry for ' + model);
    return [...rows.values()];
  },
};
export default board;
