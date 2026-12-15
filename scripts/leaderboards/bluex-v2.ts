import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Microsoft phi-4': 'Phi-4',
  'Qwen-2.5 7b-instruct': 'Qwen2.5-7B-Instruct',
  'cohere Command-r7b-12-2024': 'Command R7B 12-2024',
  'Llama-3.1-8b Instruct': 'Llama-3.1-8B-Instruct',
  'Llama-3.2-11b Vision Instruct': 'Llama-3.2-11B-Vision-Instruct',
};

const board: Leaderboard = {
  benchmark: 'bluex-v2',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.22723',
  feed: 'https://arxiv.org/html/2606.22723',
  terms: 'Table 3 from the BLUEX v2 paper (arXiv:2606.22723, CC BY 4.0).',
  headline: 'Exam score scaled from the 0 to 10 rubric to percentage for the top five and bottom five of 21 evaluated models.',
  stats: {
    rawScore: { name: 'Score (0 to 10)', unit: 'score', better: 'higher' },
    errorRate: { name: 'API error rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.22723');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /BLUEX v2/i.test(t.caption));
    if (!tbl) throw new Error('BLUEX v2 Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const rank = firstNum(r[0]);
      const raw = r[1]?.trim() ?? '';
      const score = firstNum(r[2]);
      const err = firstNum(r[3]);
      if (rank === undefined || !raw || score === undefined || isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(score * 10, 1),
        metrics: {
          rawScore: score,
          ...(err !== undefined ? { errorRate: err } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
