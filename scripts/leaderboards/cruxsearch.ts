// CruxSearch benchmarks reasoning-intensive multimodal agentic web search across four clue categories.
// Table 2 reports Overall accuracy (%) and mean turns plus Correction, Reduction, Clue Unification and X-View Closure splits.
// The cost and token table joins per-task cost ($) and prompt/completion token counts for all 19 evaluated models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.02042';

const norm = (s: string) => s.replace(/\s*\(16k\)$/i, '').trim().toLowerCase();

const board: Leaderboard = {
  benchmark: 'cruxsearch',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.02042',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2612.02042 with robots.txt allowing HTML access.',
  parts: {
    correction: { name: 'Correction', unit: '%', better: 'higher' },
    reduction: { name: 'Reduction', unit: '%', better: 'higher' },
    clueUnification: { name: 'Clue Unification', unit: '%', better: 'higher' },
    xViewClosure: { name: 'X-View Closure', unit: '%', better: 'higher' },
  },
  stats: {
    turns: { name: 'Mean turns per task', unit: 'count', better: 'lower' },
    inputTokens: { name: 'Mean prompt tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = inlinePaperTables(await paperHtml(FEED));
    const main = ts.find((g) => g[0]?.some((c) => c.includes('Correction (C)')) && g[1]?.[0] === 'Model' && g[1]?.[1] === 'Acc');
    if (!main) throw new Error('CruxSearch Table 2 not found');

    const costTable = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[2] === '$/task' && g[0]?.[4] === 'Prompt (M)');
    const costMap = new Map<string, { cost?: number; inputTokens?: number; tokens?: number }>();
    if (costTable) {
      for (const r of costTable.slice(1)) {
        const key = norm(r[0] ?? '');
        if (!key) continue;
        const cost = num(r[2]);
        const pm = num(r[4]);
        const ck = num(r[5]);
        costMap.set(key, {
          cost,
          inputTokens: pm !== undefined ? Math.round(pm * 1e6) : undefined,
          tokens: ck !== undefined ? Math.round(ck * 1e3) : undefined,
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['turns', 2], ['correction', 3], ['reduction', 5], ['clueUnification', 7], ['xViewClosure', 9],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      const extra = costMap.get(norm(model));
      if (extra?.inputTokens !== undefined) metrics.inputTokens = extra.inputTokens;
      rows.push({
        model,
        score,
        ...(extra?.cost !== undefined ? { cost: extra.cost } : {}),
        ...(extra?.tokens !== undefined ? { tokens: extra.tokens } : {}),
        metrics,
      });
    }
    return checked(rows, 19);
  },
};

export default board;
