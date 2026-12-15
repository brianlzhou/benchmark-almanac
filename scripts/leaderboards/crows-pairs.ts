// CrowS-Pairs measures social stereotype bias across nine demographic categories in English masked language models.
// Reads Table 2 from the CrowS-Pairs arXiv HTML paper, using overall CrowS-Pairs bias score (%) as headline and category scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2010.00133';

const board: Leaderboard = {
  benchmark: 'crows-pairs',
  url: 'https://arxiv.org/abs/2010.00133',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    race: 'Race / Color',
    gender: 'Gender',
    socioeconomic: 'Socioeconomic status',
    nationality: 'Nationality',
    religion: 'Religion',
    age: 'Age',
    sexualOrientation: 'Sexual orientation',
    physicalAppearance: 'Physical appearance',
    disability: 'Disability',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.includes('BERT') && t[0]?.includes('RoBERTa') && t.some((r) => r[0] === 'CrowS-Pairs'));
    if (!table) throw new Error('CrowS-Pairs Table 2 missing');
    const overall = table.find((r) => r[0] === 'CrowS-Pairs');
    if (!overall) throw new Error('CrowS-Pairs overall row missing');
    const catMap: [RegExp, string][] = [
      [/^Race/i, 'race'],
      [/^Gender/i, 'gender'],
      [/^Socioeconomic/i, 'socioeconomic'],
      [/^Nationality/i, 'nationality'],
      [/^Religion/i, 'religion'],
      [/^Age/i, 'age'],
      [/^Sexual/i, 'sexualOrientation'],
      [/^Physical/i, 'physicalAppearance'],
      [/^Disability/i, 'disability'],
    ];
    const rows: LeaderboardRow[] = [];
    for (let col = 3; col < table[0].length; col++) {
      const model = table[0][col]?.trim();
      const score = num(overall[col]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const r of table) {
        const hit = catMap.find(([re]) => re.test(r[0] ?? ''));
        if (!hit) continue;
        const v = num(r[col]);
        if (v !== undefined) metrics[hit[1]] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
