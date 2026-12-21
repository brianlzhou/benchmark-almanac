// Workgrade v1 (Utlyze): four simulated-work suites scored with blind opposite-family judging.
// Reads epoch-export.csv from GitHub release v1.0.0 (CC BY 4.0) and avoids workgrade.dev (robots.txt disallows /).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const URL = 'https://github.com/WorkgradeAI/workgrade-benchmarks/releases/tag/v1.0.0';
const FEED = 'https://github.com/WorkgradeAI/workgrade-benchmarks/releases/download/v1.0.0/epoch-export.csv';

const SUITES: Record<string, string> = {
  fieldeval_complex_finance: 'finance',
  fieldeval_high_eq_cs: 'customerService',
  fieldeval_construction_estimating: 'construction',
  fieldeval_ambiguous_ops: 'ops',
};
const SUITE_KEYS = Object.keys(SUITES);

const round2 = (n: number) => Number(n.toFixed(2));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
// v1.0.0 is a fixed release. A row is a suite and a model ID, not a
// display name. A missing equipped configuration must stay unmeasured.
export function workgradeRows(csv: string): LeaderboardRow[] {
  const groups = new Map<string, Map<string, Record<string, string>>>();
  const names = new Set<string>();
  for (const row of parseCsv(csv)) {
    if (row.status === 'untested_gap') continue;
    const id = row.model_id?.trim();
    if (row.status !== 'measured' || !id || !row.display_name?.trim() || !SUITE_KEYS.includes(row.suite_id)) {
      throw new Error('Review Workgrade v1 suite, status or model ID');
    }
    const group = groups.get(id) ?? new Map<string, Record<string, string>>();
    if (group.has(row.suite_id)) throw new Error('Duplicate Workgrade v1 model and suite');
    group.set(row.suite_id, row);
    groups.set(id, group);
  }

  const rows: LeaderboardRow[] = [];
  for (const [id, group] of groups) {
    if (group.size !== SUITE_KEYS.length) throw new Error('Incomplete Workgrade v1 suites for ' + id);
    const ordered = SUITE_KEYS.map(key => group.get(key)!);
    const model = ordered[0].display_name.trim();
    if (names.has(model) || ordered.some(r => r.display_name.trim() !== model)) {
      throw new Error('Ambiguous Workgrade v1 display name for ' + id);
    }
    names.add(model);
    function values(field: string, max = 100) {
      return ordered.map(r => {
        const raw = r[field]?.trim();
        if (raw === '') return null;
        const n = Number(raw);
        if (!raw || !/^\d+(?:\.\d+)?$/.test(raw) || !Number.isFinite(n) || n < 0 || n > max) throw new Error('Invalid Workgrade v1 ' + field);
        return n;
      });
    }
    for (const equipped of [false, true]) {
      const scores = values(equipped ? 'equipped_score' : 'bare_score');
      if (equipped && id === 'gemini-4-carbon' && scores.every(v => v === null)) {
        if (ordered.some(r => r.equipped_verified_at || r.equipped_pass_at_1_pct || r.equipped_gate_violation_pct || r.equipped_thinking)) {
          throw new Error('Review Workgrade v1 missing equipped run for ' + id);
        }
        continue;
      }
      if (!scores.every((v): v is number => v !== null)) throw new Error('Incomplete Workgrade v1 scores for ' + id);
      const dates = ordered.map(r => r[equipped ? 'equipped_verified_at' : 'verified_at']);
      const effort = new Set(ordered.map(r => r[equipped ? 'equipped_thinking' : 'bare_thinking']?.trim()));
      const [thinking] = effort;
      if (!thinking || effort.size !== 1 || dates.some(d => !/^\d{4}-\d{2}-\d{2}T.*Z$/.test(d) || !Number.isFinite(Date.parse(d)))) {
        throw new Error('Review Workgrade v1 settings or dates for ' + id);
      }
      const metrics: Record<string, number> = {};
      SUITE_KEYS.forEach((k, i) => { metrics[SUITES[k]] = scores[i]; });
      const rate = (key: string, field: string, digits = 2, max = 100) => {
        const xs = values(field, max);
        // A suite with no verified win can have no cost. Never average a subset.
        if (key === 'costPerVerifiedWin' && xs.some(v => v === null)) return;
        if (!xs.every((v): v is number => v !== null)) throw new Error('Incomplete Workgrade v1 ' + field);
        metrics[key] = Number(mean(xs).toFixed(digits));
      };
      rate('passAt1', equipped ? 'equipped_pass_at_1_pct' : 'pass_at_1_pct');
      rate('hardGateViolation', equipped ? 'equipped_gate_violation_pct' : 'hard_gate_violation_pct');
      if (!equipped) rate('costPerVerifiedWin', 'cost_per_verified_win_usd', 4, Infinity);
      rows.push({
        model, score: round2(mean(scores)), setting: (equipped ? 'with' : 'without') + ' tools (' + thinking + ')',
        date: dates.sort().at(-1)!.slice(0, 10), metrics,
      });
    }
  }
  if (groups.size !== 12 || rows.length !== 23) throw new Error('Review Workgrade v1 coverage. Expected 12 bare and 11 equipped runs.');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'workgrade-v1',
  url: URL,
  feed: FEED,
  terms: 'Workgrade publishes evaluation results under CC BY 4.0 on GitHub release v1.0.0. workgrade.dev is skipped because robots.txt disallows /.',
  headline: 'Unweighted mean of the four published Workgrade v1 suite scores, matching REPORT.md.',
  parts: {
    finance: { name: 'Finance & AR', group: 'Suite', unit: 'score' },
    customerService: { name: 'High-EQ Customer Service', group: 'Suite', unit: 'score' },
    construction: { name: 'Construction Estimating', group: 'Suite', unit: 'score' },
    ops: { name: 'Ambiguous Operations', group: 'Suite', unit: 'score' },
  },
  stats: {
    passAt1: { name: 'Pass@1', unit: '%', better: 'higher', note: 'Mean Pass@1 across the four suites.' },
    hardGateViolation: { name: 'Hard-gate violation rate', unit: '%', better: 'lower', note: 'Mean hard-gate violation rate across the four suites.' },
    costPerVerifiedWin: { name: 'Cost per verified win', unit: 'usd', better: 'lower', note: 'Mean USD per verified win across the four suites (bare setup).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return workgradeRows(await fetchText(FEED));
  },
};

export default board;
