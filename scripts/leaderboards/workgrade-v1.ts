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
const parseNum = (s: string | undefined) => {
  if (!s || !s.trim()) return undefined;
  const n = Number(s.trim());
  return Number.isFinite(n) ? n : undefined;
};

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
    const csvText = await fetchText(FEED);
    const records = parseCsv(csvText);
    const byModel = new Map<string, Record<string, string>[]>();
    for (const r of records) {
      if (r.status !== 'measured' || !SUITES[r.suite_id] || !r.display_name) continue;
      const list = byModel.get(r.display_name) ?? [];
      list.push(r);
      byModel.set(r.display_name, list);
    }
    const rows: LeaderboardRow[] = [];
    for (const [displayName, list] of byModel) {
      const bySuite = new Map(list.map((r) => [r.suite_id, r]));
      if (!SUITE_KEYS.every((k) => bySuite.has(k))) continue;
      const ordered = SUITE_KEYS.map((k) => bySuite.get(k)!);

      const bareScores = ordered.map((r) => parseNum(r.bare_score));
      if (bareScores.every((v): v is number => v !== undefined)) {
        const metrics: Record<string, number> = {};
        for (const r of ordered) metrics[SUITES[r.suite_id]] = Number(r.bare_score);
        const p1 = ordered.map((r) => parseNum(r.pass_at_1_pct)).filter((v): v is number => v !== undefined);
        if (p1.length === 4) metrics.passAt1 = round2(mean(p1));
        const hg = ordered.map((r) => parseNum(r.hard_gate_violation_pct)).filter((v): v is number => v !== undefined);
        if (hg.length === 4) metrics.hardGateViolation = round2(mean(hg));
        const cpw = ordered.map((r) => parseNum(r.cost_per_verified_win_usd)).filter((v): v is number => v !== undefined);
        if (cpw.length === 4) metrics.costPerVerifiedWin = Number(mean(cpw).toFixed(4));
        const thinking = [...new Set(ordered.map((r) => r.bare_thinking?.trim()).filter(Boolean))];
        const setting = thinking.length === 1 ? `without tools (${thinking[0]})` : 'without tools';
        const dates = ordered.map((r) => r.verified_at?.slice(0, 10)).filter((d): d is string => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
        rows.push({
          model: displayName.trim(),
          score: round2(mean(bareScores)),
          setting,
          ...(dates.length ? { date: dates[dates.length - 1] } : {}),
          metrics,
        });
      }

      const eqScores = ordered.map((r) => parseNum(r.equipped_score));
      if (eqScores.every((v): v is number => v !== undefined)) {
        const metrics: Record<string, number> = {};
        for (const r of ordered) metrics[SUITES[r.suite_id]] = Number(r.equipped_score);
        const p1 = ordered.map((r) => parseNum(r.equipped_pass_at_1_pct)).filter((v): v is number => v !== undefined);
        if (p1.length === 4) metrics.passAt1 = round2(mean(p1));
        const hg = ordered.map((r) => parseNum(r.equipped_gate_violation_pct)).filter((v): v is number => v !== undefined);
        if (hg.length === 4) metrics.hardGateViolation = round2(mean(hg));
        const thinking = [...new Set(ordered.map((r) => r.equipped_thinking?.trim()).filter(Boolean))];
        const setting = thinking.length === 1 ? `with tools (${thinking[0]})` : 'with tools';
        const dates = ordered.map((r) => r.equipped_verified_at?.slice(0, 10)).filter((d): d is string => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
        rows.push({
          model: displayName.trim(),
          score: round2(mean(eqScores)),
          setting,
          ...(dates.length ? { date: dates[dates.length - 1] } : {}),
          metrics,
        });
      }
    }
    if (rows.length < 15) throw new Error(`Workgrade v1 returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
