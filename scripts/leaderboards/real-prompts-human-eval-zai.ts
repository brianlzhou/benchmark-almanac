import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2508.06471';

function guardName(raw: string): string {
  if (/^Kimi[\s-]*K2$/i.test(raw)) return 'Kimi K2 (snapshot unspecified)';
  return raw;
}

export default {
  benchmark: 'real-prompts-human-eval-zai',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 8, 9, and 10 of arXiv:2508.06471 (Z.ai GLM-4.5 Team, 2025).',
  headline: 'Plain unweighted mean human evaluation overall score (0 to 10 scale) across English, Chinese, and Other language prompts from Tables 8 to 10 of the GLM-4.5 report.',
  aliases: {
    'GLM-4.5': 'glm-4-5',
  },
  parts: {
    english: 'English prompts overall',
    chinese: 'Chinese prompts overall',
    otherLanguages: 'Other languages prompts overall',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = inlinePaperTables(html).filter(
      (g) => g.length === 4 && /^Model$/i.test(g[0]?.[0] ?? '') && /^Overall$/i.test(g[0]?.[1] ?? '') && /Math/i.test(g[0]?.[2] ?? ''),
    );
    if (tables.length < 3) throw new Error(`real-prompts-human-eval-zai: expected 3 tables, got ${tables.length}`);
    const keys = ['english', 'chinese', 'otherLanguages'] as const;
    const byModel = new Map<string, Record<string, number>>();
    for (let ti = 0; ti < 3; ti++) {
      for (const r of tables[ti].slice(1)) {
        const model = guardName((r[0] ?? '').trim());
        const overall = num(r[1]);
        if (!model || overall === undefined) continue;
        const rec = byModel.get(model) ?? {};
        rec[keys[ti]] = overall;
        byModel.set(model, rec);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      const vals = Object.values(rec);
      if (vals.length !== 3) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 3) * 100) / 100;
      rows.push({ model, score: mean, metrics: rec });
    }
    if (rows.length !== 3) throw new Error(`real-prompts-human-eval-zai: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
