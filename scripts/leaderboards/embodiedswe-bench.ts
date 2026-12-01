// EmbodiedSWE-Bench: frontier coding agents solve robotics and embodied engineering tasks within a 4-hour budget.
// Reads the static HTML results table on the official project site (mean score 0 to 1 with ± uncertainty, success rate, hack rate, and wall-clock time).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const PAGE = 'https://embodiedswe.github.io/';

const board: Leaderboard = {
  benchmark: 'embodiedswe-bench',
  url: PAGE,
  feed: PAGE,
  terms: 'Public GitHub Pages project site; robots.txt allows all paths and the EmbodiedSWE repository is Apache-2.0.',
  harnesses: 'system',
  aliases: {
    'Fable 5.1': 'claude-fable-5-1',
    'Opus 5': 'claude-opus-5',
    'Opus 4.8': 'claude-opus-4-8',
  },
  stats: {
    successRate: { name: 'Success rate', unit: '%', better: 'higher' },
    hackRate: { name: 'Hack rate', unit: '%', better: 'lower' },
    wallClockMin: { name: 'Wall-clock time', unit: 'minutes', better: 'lower' },
    medianSolveMin: { name: 'Median time to solve', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tbl = tables(html).find((t) => t[0]?.some((c) => c.text === 'Mean score') && t[0]?.some((c) => c.text === 'Harness'));
    if (!tbl || tbl.length < 4) throw new Error('EmbodiedSWE-Bench results table missing');
    const head = tbl[0].map((c) => c.text);
    const idx = (name: string) => head.indexOf(name);
    const iModel = idx('Model');
    const iHarness = idx('Harness');
    const iScore = idx('Mean score');
    const iSuccess = idx('Success rate');
    const iHack = idx('Hack rate');
    const iWall = idx('Wall-clock (min)');
    const iMed = idx('Median min. to solve');
    if (iModel < 0 || iScore < 0) throw new Error(`EmbodiedSWE-Bench unexpected columns: ${head.join(' | ')}`);
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[iModel]?.text.trim();
      const scoreCell = r[iScore]?.text ?? '';
      const pm = scoreCell.match(/([\d.]+)\s*±\s*([\d.]+)/);
      const score = pm ? Number(pm[1]) : num(scoreCell);
      if (!model || score === undefined || !Number.isFinite(score)) continue;
      const half = pm ? Number(pm[2]) : undefined;
      const metrics: Record<string, number> = {};
      if (half !== undefined && Number.isFinite(half) && half > 0) {
        metrics.stderr = half;
      }
      const add = (k: string, i: number) => {
        if (i < 0) return;
        const v = num(r[i]?.text);
        if (v !== undefined) metrics[k] = v;
      };
      add('successRate', iSuccess);
      add('hackRate', iHack);
      add('wallClockMin', iWall);
      add('medianSolveMin', iMed);
      rows.push({
        model,
        score,
        harness: iHarness >= 0 ? r[iHarness]?.text.trim() || undefined : undefined,
        ...(half !== undefined && half > 0 ? { low: Math.max(0, Number((score - half).toFixed(4))), high: Math.min(1, Number((score + half).toFixed(4))) } : {}),
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`EmbodiedSWE-Bench: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
