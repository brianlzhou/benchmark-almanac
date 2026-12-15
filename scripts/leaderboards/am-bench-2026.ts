// AM-Bench (2026): official leaderboard JSON at s4-lab-cuhksz.github.io/AMBenchLeaderBoard.github.io/data.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://s4-lab-cuhksz.github.io/AMBenchLeaderBoard.github.io/';
const FEED = 'https://s4-lab-cuhksz.github.io/AMBenchLeaderBoard.github.io/data.json';

interface AmCondition {
  completion?: number;
  compliance?: number;
  success?: number;
}
interface AmRow {
  model: string;
  harness?: string;
  completion?: number;
  compliance?: number;
  success?: number;
  conditions?: Record<string, AmCondition>;
}
interface AmFeed {
  scope?: { repetitions?: number };
  results?: AmRow[];
}

const board: Leaderboard = {
  benchmark: 'am-bench-2026',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  terms: 'Public leaderboard JSON published by the AM-Bench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    full: { name: 'Fully specified', group: 'Condition' },
    goal_ambiguous: { name: 'Goal ambiguous', group: 'Condition' },
    goal_missing: { name: 'Goal missing', group: 'Condition' },
    context_ambiguous: { name: 'Context ambiguous', group: 'Condition' },
    context_missing: { name: 'Context missing', group: 'Condition' },
    constraint_ambiguous: { name: 'Constraint ambiguous', group: 'Condition' },
    constraint_missing: { name: 'Constraint missing', group: 'Condition' },
  },
  stats: {
    completion: { name: 'Completion rate', unit: '%', better: 'higher' },
    compliance: { name: 'Constraint compliance', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<AmFeed>(FEED);
    const list = data.results ?? [];
    if (!list.length) throw new Error('AM-Bench: empty results list');
    const trials = data.scope?.repetitions;
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      if (typeof r.success !== 'number') continue;
      const metrics: Record<string, number> = {};
      if (typeof r.completion === 'number') metrics.completion = r.completion;
      if (typeof r.compliance === 'number') metrics.compliance = r.compliance;
      for (const [k, v] of Object.entries(r.conditions ?? {})) {
        if (typeof v?.success === 'number') metrics[k] = v.success;
      }
      rows.push({
        model: guardSnapshot(r.model),
        ...(r.harness ? { harness: r.harness } : {}),
        ...(trials ? { trials } : {}),
        score: r.success,
        metrics,
      });
    }
    if (!rows.length) throw new Error('AM-Bench: no valid rows');
    return rows;
  },
};

export default board;
