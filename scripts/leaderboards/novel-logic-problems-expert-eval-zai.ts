import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2508.06471';

function guardName(raw: string): string {
  if (/^Gemini 2\.5 Pro$/i.test(raw)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Kimi[\s-]*K2$/i.test(raw)) return 'Kimi K2 (snapshot unspecified)';
  return raw;
}

export default {
  benchmark: 'novel-logic-problems-expert-eval-zai',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 11 of arXiv:2508.06471 (Z.ai GLM-4.5 Team, 2025).',
  headline: 'Expert evaluation score on novel logical reasoning problems from Table 11 of the GLM-4.5 technical report (arXiv:2508.06471).',
  aliases: {
    'GLM-4.5': 'glm-4-5',
    'GLM-4.5-Air': 'glm-4-5-air',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const t = inlinePaperTables(html).find(
      (g) => g.length >= 5 && /^Model$/i.test(g[0]?.[0] ?? '') && /^Score$/i.test(g[0]?.[1] ?? '') && g.some((r) => /GLM-4\.5-Air/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('novel-logic-problems-expert-eval-zai: Table 11 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!raw || score === undefined) continue;
      rows.push({ model: guardName(raw), score });
    }
    if (rows.length !== 5) throw new Error(`novel-logic-problems-expert-eval-zai: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
