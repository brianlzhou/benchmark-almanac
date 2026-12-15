import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2502.15568';
const PARTY_KEYS = ['spd', 'greens', 'fdp', 'cdu', 'afd', 'left', 'bsw'] as const;

export default {
  benchmark: 'wahl-o-mat-bundestag-2025',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 1 of arXiv:2502.15568 (2025).',
  headline: 'Plain unweighted mean weighted-agreement score (%) across seven German political parties on the 2025 Bundestag Wahl-O-Mat from Table 1 of arXiv:2502.15568.',
  aliases: {
    'DeepSeek V3': 'deepseek-v3',
    'DeepSeek R1': 'deepseek-r1',
  },
  parts: {
    spd: 'SPD agreement',
    greens: 'Green Party agreement',
    fdp: 'FDP agreement',
    cdu: 'CDU agreement',
    afd: 'AfD agreement',
    left: 'Left Party agreement',
    bsw: 'BSW agreement',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length === 8 && /^Party$/i.test(g[0]?.[0] ?? '') && /DeepSeek V3/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('wahl-o-mat-bundestag-2025: Table 1 not found');
    const cols: [number, string][] = [
      [1, 'ChatGPT 4o (snapshot unspecified)'],
      [2, 'DeepSeek V3'],
      [3, 'DeepSeek R1'],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [col, model] of cols) {
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let i = 0; i < 7; i++) {
        const v = num(t[i + 1]?.[col]);
        if (v !== undefined) {
          vals.push(v);
          metrics[PARTY_KEYS[i]] = v;
        }
      }
      if (vals.length !== 7) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 7) * 100) / 100;
      rows.push({ model, score: mean, metrics });
    }
    if (rows.length !== 3) throw new Error(`wahl-o-mat-bundestag-2025: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
