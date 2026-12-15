import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2508.06471';

// Table 12 of GLM-4.5 Team (2025), "GLM-4.5: Agentic, Reasoning, and Coding (ARC)
// Foundation Models" (arXiv:2508.06471): Human Scores on Selected Challenging Translation data (0 to 3).
export default {
  benchmark: 'challenging-translation-human-eval-zai',
  static: 'paper',
  headline: 'Blind human evaluation average score (0 to 3 scale) on 100 challenging translation cases from Table 12 of the GLM-4.5 report.',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 12 of arXiv:2508.06471 (Z.ai GLM-4.5 Team, 2025).',
  aliases: {
    'GLM-4.5': 'glm-4-5',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = inlinePaperTables(html);
    const t = tables.find(
      (g) =>
        g.length >= 4 &&
        /^Model$/i.test(g[0]?.[0] ?? '') &&
        /Average Score/i.test(g[0]?.[1] ?? '') &&
        g.some((r) => /Qwen-MT-plus/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('challenging-translation-human-eval-zai: Table 12 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t.length; i++) {
      const model = (t[i][0] ?? '').trim();
      const score = num(t[i][1]);
      if (!model || score === undefined) continue;
      rows.push({ model, score });
    }
    if (rows.length < 4) throw new Error(`challenging-translation-human-eval-zai: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
