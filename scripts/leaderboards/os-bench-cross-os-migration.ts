import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.19368';

export default {
  benchmark: 'os-bench-cross-os-migration',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OS-Bench (arXiv:${ARXIV}) HTML Tables 2 and 4.`,
  headline: 'OS-Bench Windows-to-Linux migration overall success rate (%) across 91 tasks in C/C++, C#, Go, and Rust from Table 2, with Linux-to-Windows Win-agent rate in stats.',
  stats: {
    stageIFailuresAudited: { name: 'Linux Stage I failures audited', unit: 'count', note: 'The three overlapping failure patterns in Table 4 use this denominator.' },
    unrestoredRuns: { name: 'Stage I failures with unrestored implementation', unit: 'count' },
    unrestoredShare: { name: 'Share of Stage I failures with unrestored implementation', unit: '%' },
    reducedVerificationRuns: { name: 'Stage I failures with reduced verification scope', unit: 'count' },
    reducedVerificationShare: { name: 'Share of Stage I failures with reduced verification scope', unit: '%' },
    exhaustedBudgetRuns: { name: 'Stage I failures that exhausted the turn budget', unit: 'count' },
    exhaustedBudgetShare: { name: 'Share of Stage I failures that exhausted the turn budget', unit: '%' },
    windowsWinAgent: { name: 'Windows migration (Win-agent)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /Platform/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('os-bench-cross-os-migration: Table 2 not found');

    const winRate = new Map<string, number>();
    for (const r of t.rows.slice(1)) {
      const model = (r[0] ?? '').trim();
      const platform = (r[1] ?? '').trim();
      if (!model || isRefRow(model) || !/^Windows$/i.test(platform)) continue;
      const overall = firstNum(r[7]);
      if (overall !== undefined) winRate.set(model, round(overall, 1));
    }

    const audit = tables.find((x) => /^Table 4\b.*recorded Stage I failures for GPT-5\.6-Sol with Claude Code on Linux/.test(x.caption)
      && x.rows[0]?.join('|') === 'Failure pattern|Runs|Share');
    const failures: Record<string, number> = {};
    const recorded = audit?.caption.match(/the (\d+) recorded Stage I failures/);
    if (audit && recorded) {
      failures.stageIFailuresAudited = Number(recorded[1]);
      for (const [label, key] of [
        ['Unrestored implementation', 'unrestored'],
        ['Reduced verification scope', 'reducedVerification'],
        ['Turn budget exhausted', 'exhaustedBudget'],
      ]) {
        const r = audit.rows.find((row) => row[0] === label);
        if (!r) continue;
        if (/^\d+$/.test(r[1])) failures[key + 'Runs'] = Number(r[1]);
        if (/^\d+(?:\.\d+)?%$/.test(r[2])) failures[key + 'Share'] = Number(r[2].slice(0, -1));
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const model = (r[0] ?? '').trim();
      const platform = (r[1] ?? '').trim();
      const harness = (r[2] ?? '').trim();
      if (!model || isRefRow(model) || !/^Linux$/i.test(platform)) continue;
      const overall = firstNum(r[7]);
      if (overall === undefined) continue;
      const win = winRate.get(model);
      const metrics: Record<string, number> = {};
      if (win !== undefined) metrics.windowsWinAgent = win;
      if (model === 'GPT-5.6-Sol' && harness === 'Claude Code') Object.assign(metrics, failures);
      rows.push({
        model: guardSnapshot(model),
        score: round(overall, 1),
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`os-bench-cross-os-migration: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
