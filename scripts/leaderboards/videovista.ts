// VideoVista evaluates video understanding and reasoning across 27 fine-grained task types and varied video durations.
// Table 3 of arXiv:2406.11303 reports Overall, Understanding, and Reasoning accuracy (%) across 11 multimodal video models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2406.11303';

const board: Leaderboard = {
  benchmark: 'videovista',
  static: 'paper',
  url: 'https://arxiv.org/abs/2406.11303',
  feed,
  terms: 'The authors publish Table 3 on arXiv. https://arxiv.org/abs/2406.11303',
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    'Gemini-1.5-Flash': 'gemini-1-5-flash-may-2024',
  },
  parts: {
    understanding: { name: 'Understanding', group: 'Ability' },
    reasoning: { name: 'Reasoning', group: 'Ability' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t3 = tables.find((t) =>
      t[0]?.some((c) => /Unders/i.test(c)) &&
      t[0]?.some((c) => /Reason/i.test(c)) &&
      t[0]?.includes('Overall'),
    );
    if (!t3) throw new Error('Missing VideoVista Table 3');

    const rows: LeaderboardRow[] = [];
    for (const cells of t3.slice(1)) {
      const model = (cells[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 6) continue;
      const understanding = numberCell(cells[3] ?? '');
      const reasoning = numberCell(cells[4] ?? '');
      const overall = numberCell(cells[5] ?? '');
      if (!Number.isFinite(overall)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(understanding)) metrics.understanding = understanding;
      if (Number.isFinite(reasoning)) metrics.reasoning = reasoning;
      rows.push({ model, score: overall, metrics });
    }
    return checked(rows, 11);
  },
};

export default board;
