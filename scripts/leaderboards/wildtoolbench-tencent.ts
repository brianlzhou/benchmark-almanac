import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'wildtoolbench-tencent',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.06185',
  feed: 'https://arxiv.org/html/2604.06185',
  terms: 'Table 6 from the WildToolBench paper (arXiv:2604.06185, CC BY 4.0).',
  headline: 'Overall task accuracy across multi-turn real-world tool-use interactions on WildToolBench.',
  stats: {
    sessionAcc: { name: 'Overall Session Accuracy', unit: '%' },
    single: { name: 'Single Tool', unit: '%' },
    multi: { name: 'Multi Tool', unit: '%' },
    clarify: { name: 'Clarification', unit: '%' },
    chat: { name: 'Chat', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.06185');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /WildToolBench Full Results/i.test(t.caption));
    if (!tbl) throw new Error('WildToolBench Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const task = firstNum(r[9]);
      const session = firstNum(r[10]);
      if (task === undefined || session === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^Gemini-2\.0-Thinking$/i.test(raw)) {
        model = 'Gemini 2.0 Flash Thinking (snapshot unspecified)';
      } else if (/-Thinking$/i.test(raw) && !/^Qwen3-.*-Thinking$/i.test(raw)) {
        model = raw.replace(/-Thinking$/i, '').trim();
        setting = 'thinking';
      }
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: task,
        metrics: {
          sessionAcc: session,
          ...(firstNum(r[1]) !== undefined ? { single: firstNum(r[1])! } : {}),
          ...(firstNum(r[2]) !== undefined ? { multi: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { clarify: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { chat: firstNum(r[4])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
