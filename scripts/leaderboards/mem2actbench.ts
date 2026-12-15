import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.19935';

const MODELS = [
  { name: 'Qwen2.5-72B-Instruct', f1Col: 1, bleuCol: 2, taCol: 3 },
  { name: 'Qwen2.5-32B-Instruct', f1Col: 4, bleuCol: 5, taCol: 6 },
  { name: 'Qwen2.5-7B-Instruct', f1Col: 7, bleuCol: 8, taCol: 9 },
] as const;

export default {
  benchmark: 'mem2actbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Mem2ActBench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 3.`,
  headline: 'Mem2ActBench Tool Accuracy (TA, %) across 400 memory-dependent tool-use tasks for seven agent memory frameworks paired with three Qwen2.5 backbones from Table 3, with parameter F1 and BLEU-1 in stats.',
  stats: {
    f1: { name: 'Parameter F1', unit: '%', better: 'higher' },
    bleu1: { name: 'BLEU-1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /memory methods/i.test(x.caption));
    if (!t) throw new Error('mem2actbench: Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const harness = (r[0] ?? '').trim();
      if (!harness || isRefRow(harness)) continue;
      for (const m of MODELS) {
        const ta = firstNum(r[m.taCol]);
        if (ta === undefined) continue;
        const metrics: Record<string, number> = {};
        const f1 = firstNum(r[m.f1Col]); if (f1 !== undefined) metrics.f1 = round(f1, 2);
        const bleu = firstNum(r[m.bleuCol]); if (bleu !== undefined) metrics.bleu1 = round(bleu, 2);
        rows.push({
          model: guardSnapshot(m.name),
          harness,
          score: round(ta, 2),
          metrics,
        });
      }
    }
    if (rows.length < 21) throw new Error(`mem2actbench: expected >=21 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
