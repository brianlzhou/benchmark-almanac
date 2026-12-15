import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const PARTS = [
  ['mcqDialect', 'MCQ Dialect', 'Multiple-choice'],
  ['mcqAmbig', 'MCQ Prosodic Ambiguity', 'Multiple-choice'],
  ['mcqDsc', 'MCQ Dialectal Speech', 'Multiple-choice'],
  ['mcqLong', 'MCQ Long-Form', 'Multiple-choice'],
  ['mcqEr', 'MCQ Emotion Recognition', 'Multiple-choice'],
  ['mcqSai', 'MCQ Speaker Attributes', 'Multiple-choice'],
  ['oeDialect', 'Open-Ended Dialect', 'Open-ended'],
  ['oeAmbig', 'Open-Ended Prosodic Ambiguity', 'Open-ended'],
  ['oeDsc', 'Open-Ended Dialectal Speech', 'Open-ended'],
  ['oeLong', 'Open-Ended Long-Form', 'Open-ended'],
  ['oeEr', 'Open-Ended Emotion Recognition', 'Open-ended'],
  ['oeSai', 'Open-Ended Speaker Attributes', 'Open-ended'],
] as const;

const board: Leaderboard = {
  benchmark: 'seabed',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.22586',
  feed: 'https://arxiv.org/html/2609.22586',
  terms: 'Table 1 from the SEABED paper (arXiv:2609.22586, CC BY 4.0).',
  headline: 'Weighted average answer accuracy across 5,404 multiple-choice and open-ended Southeast Asian audio reasoning items.',
  parts: Object.fromEntries(PARTS.map(([k, name, group]) => [k, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.22586');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Accuracy on SEABED/i.test(t.caption));
    if (!tbl) throw new Error('SEABED Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const weighted = firstNum(r[13]);
      if (weighted === undefined) continue;
      const metrics: Record<string, number> = {};
      PARTS.forEach(([k], i) => {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({
        model: guardSnapshot(name),
        score: weighted,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
