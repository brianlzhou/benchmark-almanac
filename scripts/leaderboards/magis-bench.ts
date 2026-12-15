import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'magis-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.08437',
  feed: 'https://arxiv.org/html/2605.08437',
  terms: 'Table 2 from the Magis-Bench paper (arXiv:2605.08437, CC BY 4.0).',
  headline: 'Four-judge average score across 74 Brazilian judicial examination tasks (10-point scale, scaled to percentage).',
  aliases: {
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  stats: {
    avgRaw: { name: 'Four-Judge Average (0-10)', unit: 'score', better: 'higher' },
    gpt51Judge: { name: 'GPT-5.1 Judge (0-10)', unit: 'score', better: 'higher' },
    gemini25Judge: { name: 'Gemini 2.5 Pro Judge (0-10)', unit: 'score', better: 'higher' },
    gemini3Judge: { name: 'Gemini 3 Pro Judge (0-10)', unit: 'score', better: 'higher' },
    claude45Judge: { name: 'Claude 4.5 Opus Judge (0-10)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.08437');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Model rankings across four LLM judges/i.test(t.caption));
    if (!tbl) throw new Error('Magis-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(1)) {
      const name = r[1]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const gpt51Judge = firstNum(r[2]);
      const gemini25Judge = firstNum(r[3]);
      const gemini3Judge = firstNum(r[4]);
      const claude45Judge = firstNum(r[5]);
      const avgRaw = firstNum(r[6]);
      if (avgRaw === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(avgRaw * 10, 1),
        metrics: {
          avgRaw,
          ...(gpt51Judge !== undefined ? { gpt51Judge } : {}),
          ...(gemini25Judge !== undefined ? { gemini25Judge } : {}),
          ...(gemini3Judge !== undefined ? { gemini3Judge } : {}),
          ...(claude45Judge !== undefined ? { claude45Judge } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
