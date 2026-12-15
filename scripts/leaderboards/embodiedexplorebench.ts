// EmbodiedExploreBench evaluates embodied agents on 307 exploration, interaction and memory tasks across five categories.
// Table 2 reports overall and per-category task success rate (SR) and subtask completion rate (SCR) for 12 models.
// Table S1 joins average input and output token counts per task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.36464v1';

const board: Leaderboard = {
  benchmark: 'embodiedexplorebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.36464',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.36464 with robots.txt allowing HTML access.',
  parts: {
    vss: { name: 'Visual Search and Selection', unit: '%', better: 'higher' },
    sare: { name: 'Spatial Action and Route Execution', unit: '%', better: 'higher' },
    igc: { name: 'Information Gathering and Communication', unit: '%', better: 'higher' },
    ira: { name: 'Instruction Reasoning and Adaptation', unit: '%', better: 'higher' },
    mst: { name: 'Memory and State Tracking', unit: '%', better: 'higher' },
  },
  stats: {
    overallScr: { name: 'Overall subtask completion rate', unit: '%', better: 'higher' },
    inputTokens: { name: 'Mean input tokens per task', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t2 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'VSS' && g[0]?.[11] === 'Overall');
    if (!t2) throw new Error('EmbodiedExploreBench Table 2 not found');

    const tokTable = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Input / k' && g[0]?.[2] === 'Output / k');
    const tokMap = new Map<string, { inputTokens?: number; tokens?: number }>();
    if (tokTable) {
      for (const r of tokTable.slice(1)) {
        const m = (r[0] ?? '').trim().toLowerCase();
        if (!m) continue;
        const inp = num(r[1]);
        const out = num(r[2]);
        tokMap.set(m, {
          inputTokens: inp !== undefined ? Math.round(inp * 1000) : undefined,
          tokens: out !== undefined ? Math.round(out * 1000) : undefined,
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[11]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['vss', 1], ['sare', 3], ['igc', 5], ['ira', 7], ['mst', 9], ['overallScr', 12],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      const tk = tokMap.get(model.toLowerCase());
      if (tk?.inputTokens !== undefined) metrics.inputTokens = tk.inputTokens;
      rows.push({
        model,
        score,
        ...(tk?.tokens !== undefined ? { tokens: tk.tokens } : {}),
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
