import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.12927';
const N_X86_TO_ARM = 163;
const N_ARM_TO_X86 = 105;
const N_TOTAL = N_X86_TO_ARM + N_ARM_TO_X86;

export default {
  benchmark: 'real-world-system-building-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from the Real-World System Building Benchmark (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'Overall repair success rate (%) across all 268 cross-ISA build-failure packages, computed from Table 1 successful package counts across x86_64 to aarch64 (163 packages) and aarch64 to x86_64 (105 packages).',
  parts: {
    x86ToArm: 'x86_64 to aarch64 (163 packages)',
    armToX86: 'aarch64 to x86_64 (105 packages)',
  },
  stats: {
    repairTime: { name: 'Average Repair Time', unit: 'minutes', better: 'lower' },
    avgTokens: { name: 'Average Token Usage', unit: 'thousands', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /cross-ISA migration failures/i.test(x.caption));
    if (!t) throw new Error('real-world-system-building-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const n1 = firstNum(r[1]), p1 = firstNum(r[2]), t1 = firstNum(r[3]), tok1 = firstNum(r[4]);
      const n2 = firstNum(r[6]), p2 = firstNum(r[7]), t2 = firstNum(r[8]), tok2 = firstNum(r[9]);
      if (n1 === undefined || p1 === undefined || n2 === undefined || p2 === undefined) continue;
      const metrics: Record<string, number> = {
        x86ToArm: round(p1, 2),
        armToX86: round(p2, 2),
      };
      if (t1 !== undefined && t2 !== undefined) {
        metrics.repairTime = round((t1 * N_X86_TO_ARM + t2 * N_ARM_TO_X86) / N_TOTAL, 2);
      }
      if (tok1 !== undefined && tok2 !== undefined) {
        metrics.avgTokens = round((tok1 * N_X86_TO_ARM + tok2 * N_ARM_TO_X86) / N_TOTAL, 2);
      }
      rows.push({
        model: guardSnapshot(raw),
        score: round(((n1 + n2) / N_TOTAL) * 100, 2),
        metrics,
      });
    }
    if (rows.length < 6) throw new Error(`real-world-system-building-bench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
