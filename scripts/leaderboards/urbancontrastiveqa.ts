import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const CHECKPOINTS: Record<string, string> = {
  'Gemma-3-4B': 'Gemma-3-4B-it',
  'Gemma-3-27B': 'Gemma-3-27B-it',
  'Llama-4-Scout-17B': 'Llama 4 Scout',
  'Mistral-Small-24B': 'Mistral Small 3.1',
};

const board: Leaderboard = {
  benchmark: 'urbancontrastiveqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.16607',
  feed: 'https://arxiv.org/html/2609.16607',
  terms: 'Table 2 from the UrbanContrastiveQA paper (arXiv:2609.16607, CC BY 4.0).',
  headline: 'Unweighted mean accuracy across all five tool-output rendering formats on the UrbanContrastiveQA pair bank, scaled to percentages.',
  parts: {
    countOnly: 'Count-only',
    baseline: '+Baseline',
    askScore: 'Ask-score',
    serverScore: '+Server-score',
    fullView: 'Full-view',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.16607');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Reference results on the pair bank/i.test(t.caption));
    if (!tbl) throw new Error('UrbanContrastiveQA Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const vals = [1, 2, 3, 4, 5].map((i) => firstNum(r[i]));
      if (vals.some((v) => v === undefined)) continue;
      const [c, b, a, s, f] = vals as number[];
      const name = CHECKPOINTS[raw] ?? raw;
      rows.push({
        model: guardSnapshot(name),
        score: round(((c + b + a + s + f) / 5) * 100, 1),
        metrics: {
          countOnly: round(c * 100, 1),
          baseline: round(b * 100, 1),
          askScore: round(a * 100, 1),
          serverScore: round(s * 100, 1),
          fullView: round(f * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
