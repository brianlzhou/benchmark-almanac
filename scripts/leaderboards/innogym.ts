import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.01822';

function parseValAndCi(cell: string): { val: number; low?: number; high?: number } | undefined {
  const norm = cell.replace(/-\s+(\d)/g, '-$1');
  const m = norm.match(/(-?\d+(?:\.\d+)?)\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  if (m) return { val: Number(m[1]), low: Number(m[2]), high: Number(m[3]) };
  const v = firstNum(norm);
  return v !== undefined ? { val: v } : undefined;
}

export default {
  benchmark: 'innogym',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from InnoGym (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 4 and 6.`,
  headline: 'Task-level macro-average normalized performance ratio R (higher is better, under pessimistic imputation R = -1 for failed submissions) across the 10 main iBench tasks from Table 4 using DeepSeek-V3.1 across agent frameworks, with macro-average novelty and submission success rate in stats.',
  stats: {
    novelty: { name: 'Macro-Average Novelty', unit: 'score', better: 'higher' },
    submissionSuccessRate: { name: 'Mean Submission Success Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /macro-averages/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /Submission success rates/i.test(x.caption));
    if (!t4) throw new Error('innogym: Table 4 not found');

    const hdr = t4.rows[0] ?? [];
    const rRow = t4.rows.find((r) => /^R\s*\(/i.test((r[0] ?? '').trim()));
    const nRow = t4.rows.find((r) => /^N\s*\(/i.test((r[0] ?? '').trim()));
    if (!rRow || !nRow) throw new Error('innogym: R or N row missing in Table 4');

    const ssrByAgent = new Map<string, number>();
    if (t6) {
      const h6 = t6.rows[0] ?? [];
      for (let c = 1; c < h6.length; c++) {
        const agent = (h6[c] ?? '').trim();
        const vals = t6.rows.slice(1).map((r) => firstNum(r[c])).filter((v): v is number => v !== undefined);
        if (agent && vals.length) {
          ssrByAgent.set(agent, round(vals.reduce((a, b) => a + b, 0) / vals.length, 2));
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < hdr.length; c++) {
      const harness = (hdr[c] ?? '').trim();
      if (!harness) continue;
      const rParsed = parseValAndCi(rRow[c] ?? '');
      const nParsed = parseValAndCi(nRow[c] ?? '');
      if (!rParsed) continue;
      const metrics: Record<string, number> = {};
      if (nParsed) metrics.novelty = round(nParsed.val, 2);
      const ssr = ssrByAgent.get(harness);
      if (ssr !== undefined) metrics.submissionSuccessRate = ssr;
      rows.push({
        model: 'DeepSeek-V3.1',
        harness,
        score: round(rParsed.val, 2),
        ...(rParsed.low !== undefined && rParsed.high !== undefined ? { low: round(rParsed.low, 2), high: round(rParsed.high, 2) } : {}),
        metrics,
      });
    }
    if (rows.length !== 3) throw new Error(`innogym: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
