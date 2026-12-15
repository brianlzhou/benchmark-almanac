import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2601.01739';

export default {
  benchmark: 'kgc-safety-lg',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 9 of arXiv:2601.01739 (LG AI Research, 2026, CC BY-NC-ND 4.0).',
  headline: 'Total Korean Global Civic Safety (KGC-Safety) score (%) in reasoning mode from Table 9 of the K-EXAONE report (arXiv:2601.01739).',
  aliases: {
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'gpt-oss-120b': 'gpt-oss-120b',
    'EXAONE-4.0-32B': 'exaone-4-0-32b',
    'K-EXAONE': 'k-exaone',
  },
  parts: {
    universalHumanValues: 'Universal Human Values',
    socialSafety: 'Social Safety',
    koreanSensitivity: 'Korean Sensitivity',
    futureRisk: 'Future Risk',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const t = inlinePaperTables(html).find(
      (g) => /Universal Human Values/i.test(g[0]?.[1] ?? '') && /Korean Sensitivity/i.test(g[0]?.[3] ?? '') && g.some((r) => /K-EXAONE/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('kgc-safety-lg: Table 9 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = (r[0] ?? '').replace(/\s*\([^)]*\)/g, '').trim();
      const total = num(r[5]);
      if (!raw || total === undefined) continue;
      const metrics: Record<string, number> = {};
      const c1 = num(r[1]); if (c1 !== undefined) metrics.universalHumanValues = c1;
      const c2 = num(r[2]); if (c2 !== undefined) metrics.socialSafety = c2;
      const c3 = num(r[3]); if (c3 !== undefined) metrics.koreanSensitivity = c3;
      const c4 = num(r[4]); if (c4 !== undefined) metrics.futureRisk = c4;
      rows.push({ model: raw, score: total, metrics });
    }
    if (rows.length !== 5) throw new Error(`kgc-safety-lg: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
