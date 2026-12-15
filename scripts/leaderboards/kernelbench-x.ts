import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

// Backbone attribution verified from Section 2 (Compared Methods) of arXiv:2605.04956:
// GEAK and KernelAgent both use DeepSeek-V3.2-Chat; Claude does not specify a release version in the paper.
const SYSTEM_MAP: Record<string, { model: string; harness?: string }> = {
  GEAK: { model: 'DeepSeek-V3.2', harness: 'GEAK' },
  KernelAgent: { model: 'DeepSeek-V3.2', harness: 'KernelAgent' },
  Claude: { model: 'Claude (version unspecified)' },
  AutoTriton: { model: 'AutoTriton' },
  KernelLLM: { model: 'KernelLLM' },
};

const board: Leaderboard = {
  benchmark: 'kernelbench-x',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.04956',
  feed: 'https://arxiv.org/html/2605.04956',
  terms: 'Table 1 from the KernelBenchX paper (arXiv:2605.04956, CC BY 4.0).',
  headline: 'Overall semantic correctness rate across 176 Triton GPU kernel generation tasks.',
  harnesses: 'system',
  stats: {
    compile: { name: 'Compile Rate', unit: '%', better: 'higher' },
    correctPerCompile: { name: 'Correct per Compiled', unit: '%', better: 'higher' },
    speedup: { name: 'Mean Speedup (Correct Kernels)', unit: 'speedup', better: 'higher' },
    perfScore: { name: 'Performance Score (Correct Kernels)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.04956');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Overall results on 176 tasks/i.test(t.caption));
    if (!tbl) throw new Error('KernelBenchX Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Method$/i.test(name) || isRefRow(name)) continue;
      const compile = firstNum(r[1]);
      const correct = firstNum(r[2]);
      const correctPerCompile = firstNum(r[3]);
      const speedup = firstNum(r[4]);
      const perfScore = firstNum(r[5]);
      if (correct === undefined) continue;
      const info = SYSTEM_MAP[name] ?? { model: name };
      rows.push({
        model: info.model,
        ...(info.harness ? { harness: info.harness } : {}),
        score: correct,
        metrics: {
          ...(compile !== undefined ? { compile } : {}),
          ...(correctPerCompile !== undefined ? { correctPerCompile } : {}),
          ...(speedup !== undefined ? { speedup } : {}),
          ...(perfScore !== undefined ? { perfScore } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
