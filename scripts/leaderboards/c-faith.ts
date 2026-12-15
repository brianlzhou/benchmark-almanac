import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'c-faith',
  static: 'paper',
  url: 'https://arxiv.org/abs/2504.10167',
  feed: 'https://arxiv.org/html/2504.10167',
  terms: 'Table 5 from the C-FAITH paper (arXiv:2504.10167, CC BY 4.0).',
  headline: 'Overall non-hallucination rate (100 minus overall hallucination rate) across generation, multiple-choice, and true/false Chinese QA.',
  stats: {
    hallucination: { name: 'Overall Hallucination Rate', unit: '%', better: 'lower' },
    genHallucination: { name: 'Generation Hallucination Rate', unit: '%', better: 'lower' },
    choiceHallucination: { name: 'Choice Hallucination Rate', unit: '%', better: 'lower' },
    tfHallucination: { name: 'True/False Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2504.10167');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /hallucination rate/i.test(t.caption));
    if (!tbl) throw new Error('C-FAITH Table 5 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const gen = firstNum(r[1]);
      const choice = firstNum(r[2]);
      const tf = firstNum(r[3]);
      const ova = firstNum(r[4]);
      if (ova === undefined || gen === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(100 - ova, 2),
        metrics: {
          hallucination: ova,
          genHallucination: gen,
          ...(choice !== undefined ? { choiceHallucination: choice } : {}),
          ...(tf !== undefined ? { tfHallucination: tf } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
