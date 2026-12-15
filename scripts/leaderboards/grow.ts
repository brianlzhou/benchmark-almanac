import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2612.00853';

export default {
  benchmark: 'grow',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 2 of arXiv:2612.00853 (GROW, 2026).',
  headline: 'Overall ALL3 joint decomposed QA accuracy (%) across four agricultural operation categories from Table 2 of arXiv:2612.00853, with Reasoning, Visual Evidence, and Agricultural Knowledge accuracies in stats.',
  aliases: {
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-6-Luna': 'gpt-6-luna',
    'Gemini-3.5-flash-lite': 'gemini-3-5-flash-lite',
    'Gemini-4-Carbon': 'gemini-4-carbon',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-38B': 'internvl3-5-38b',
    'Gemma4-31B-it': 'gemma-4-31b-it',
  },
  parts: {
    pruning: 'Pruning (ALL3)',
    thinning: 'Thinning (ALL3)',
    fruitManagement: 'Fruit Management (ALL3)',
    shootCanopy: 'Shoot and Canopy (ALL3)',
  },
  stats: {
    reasoning: { name: 'Overall Reasoning (R) accuracy', unit: '%', better: 'higher' },
    visualEvidence: { name: 'Overall Visual Evidence (VE) accuracy', unit: '%', better: 'higher' },
    agKnowledge: { name: 'Overall Agricultural Knowledge (AK) accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 12 && g[0]?.length >= 21 && /Pruning/i.test(g[0]?.[1] ?? '') && /Overall/i.test(g[0]?.[20] ?? ''),
    );
    if (!t) throw new Error('grow: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      if (!model || /Closed-source|Open-weight/i.test(model)) continue;
      const all3 = num(r[20]);
      if (all3 === undefined) continue;
      const metrics: Record<string, number> = {};
      const pr = num(r[4]); if (pr !== undefined) metrics.pruning = pr;
      const th = num(r[8]); if (th !== undefined) metrics.thinning = th;
      const fm = num(r[12]); if (fm !== undefined) metrics.fruitManagement = fm;
      const sc = num(r[16]); if (sc !== undefined) metrics.shootCanopy = sc;
      const ovR = num(r[17]); if (ovR !== undefined) metrics.reasoning = ovR;
      const ovVe = num(r[18]); if (ovVe !== undefined) metrics.visualEvidence = ovVe;
      const ovAk = num(r[19]); if (ovAk !== undefined) metrics.agKnowledge = ovAk;
      rows.push({ model, score: all3, metrics });
    }
    if (rows.length !== 10) throw new Error(`grow: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
