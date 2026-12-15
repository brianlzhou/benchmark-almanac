import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

// Exact model checkpoints reported in Section 5 of the paper
const MODEL_MAP: Record<string, string> = {
  'gpt-4o': 'gpt-4o-2024-05-13',
  'gpt-4-turbo': 'gpt-4-turbo-2024-04-09',
  'gpt-3.5-turbo': 'gpt-3.5-turbo-0125',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.2',
};

const board: Leaderboard = {
  benchmark: 'mirai-forecasting',
  static: 'paper',
  url: 'https://arxiv.org/abs/2407.01231',
  feed: 'https://arxiv.org/html/2407.01231',
  terms: 'Table 2 from the MIRAI paper (arXiv:2407.01231, CC BY 4.0).',
  headline: 'First-level international event relation forecasting F1 across Single Function and Code Block action types.',
  stats: {
    secondLevelF1: { name: 'Second-Level Relation F1', unit: '%' },
    binaryKl: { name: 'Binary KL Divergence', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2407.01231');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /base LLMs and action types/i.test(t.caption));
    if (!tbl) throw new Error('MIRAI Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let lastModel = '';
    for (const r of tbl.rows) {
      const mCell = r[0]?.trim() ?? '';
      const action = r[2]?.trim() ?? '';
      if (!/single function|code block/i.test(action)) continue;
      if (mCell && !isRefRow(mCell)) lastModel = mCell;
      if (!lastModel) continue;
      const bkl = firstNum(r[3]);
      const f1L1 = firstNum(r[7]);
      const f1L2 = firstNum(r[10]);
      if (f1L1 === undefined) continue;
      rows.push({
        model: MODEL_MAP[lastModel] ?? guardSnapshot(lastModel),
        setting: action,
        score: f1L1,
        metrics: {
          ...(f1L2 !== undefined ? { secondLevelF1: f1L2 } : {}),
          ...(bkl !== undefined ? { binaryKl: bkl } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
