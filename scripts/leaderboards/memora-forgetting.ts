import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'memora-forgetting',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.20006',
  feed: 'https://arxiv.org/html/2604.20006',
  harnesses: 'system',
  terms: 'Table 3 from the Memora paper (arXiv:2604.20006, CC BY 4.0).',
  headline: 'Mean Forgetting-Aware Memory Accuracy (FAMA, %) averaged across remembering, recommending, and reasoning tasks over weekly, monthly, and quarterly durations.',
  parts: {
    remembering: 'Remembering',
    recommending: 'Recommending',
    reasoning: 'Reasoning',
    weekly: 'Weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.20006');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Task-level FAMA scores/i.test(x.caption));
    if (!t) throw new Error('Memora Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let section: 'standard' | 'reasoning' | 'agent' | '' = '';
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/w\/o Reasoning Tokens/i.test(name)) {
        section = 'standard';
        continue;
      }
      if (/w\/ Reasoning Tokens/i.test(name)) {
        section = 'reasoning';
        continue;
      }
      if (/Long-Term Memory Agents/i.test(name)) {
        section = 'agent';
        continue;
      }
      if (!section || isRefRow(name)) continue;
      const vals = r.slice(1, 10).map((c) => firstNum(c));
      if (vals.length !== 9 || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const [remW, remM, remQ, recW, recM, recQ, reaW, reaM, reaQ] = nums;
      const overall = nums.reduce((a, b) => a + b, 0) / 9;
      const remembering = (remW + remM + remQ) / 3;
      const recommending = (recW + recM + recQ) / 3;
      const reasoning = (reaW + reaM + reaQ) / 3;
      const weekly = (remW + recW + reaW) / 3;
      const monthly = (remM + recM + reaM) / 3;
      const quarterly = (remQ + recQ + reaQ) / 3;

      if (section === 'agent') {
        rows.push({
          model: 'GPT-4o-mini',
          harness: name,
          score: round(overall, 2),
          metrics: {
            remembering: round(remembering, 2),
            recommending: round(recommending, 2),
            reasoning: round(reasoning, 2),
            weekly: round(weekly, 2),
            monthly: round(monthly, 2),
            quarterly: round(quarterly, 2),
          },
        });
      } else {
        const cleanName = name.replace(/\s+Preview$/i, '').trim();
        rows.push({
          model: guardSnapshot(cleanName),
          setting: section,
          score: round(overall, 2),
          metrics: {
            remembering: round(remembering, 2),
            recommending: round(recommending, 2),
            reasoning: round(reasoning, 2),
            weekly: round(weekly, 2),
            monthly: round(monthly, 2),
            quarterly: round(quarterly, 2),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
