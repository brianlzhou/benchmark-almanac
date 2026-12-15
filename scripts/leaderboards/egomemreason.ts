import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'egomemreason',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.09874',
  feed: 'https://arxiv.org/html/2605.09874',
  terms: 'Table 1 from the EgoMemReason paper (arXiv:2605.09874, CC BY 4.0).',
  headline: 'Overall accuracy across 500 week-long egocentric video memory reasoning questions spanning six dimensions.',
  parts: {
    tracking: 'Tracking',
    counting: 'Counting',
    ordering: 'Ordering',
    linking: 'Linking',
    spatial: 'Spatial',
    activity: 'Activity',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.09874');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /EgoMemReason/i.test(t.caption));
    if (!tbl) throw new Error('EgoMemReason Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(?:Method|General MLLMs|Video-specific|Agentic Video)/i.test(raw) || isRefRow(raw)) continue;
      const tracking = firstNum(r[1]);
      const counting = firstNum(r[2]);
      const ordering = firstNum(r[3]);
      const linking = firstNum(r[4]);
      const spatial = firstNum(r[5]);
      const activity = firstNum(r[6]);
      const overall = firstNum(r[7]);
      if (overall === undefined) continue;
      const model = raw.replace(/^Qwen-3-VL-/i, 'Qwen3-VL-');
      rows.push({
        model: guardSnapshot(model),
        score: overall,
        metrics: {
          ...(tracking !== undefined ? { tracking } : {}),
          ...(counting !== undefined ? { counting } : {}),
          ...(ordering !== undefined ? { ordering } : {}),
          ...(linking !== undefined ? { linking } : {}),
          ...(spatial !== undefined ? { spatial } : {}),
          ...(activity !== undefined ? { activity } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
