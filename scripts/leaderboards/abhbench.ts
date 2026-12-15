import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'abhbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.09326',
  feed: 'https://arxiv.org/html/2611.09326',
  terms: 'Table 3 from the ABHBench paper (arXiv:2611.09326, CC BY 4.0).',
  headline: 'Mean score across six moral decision-making dimensions (HA, OB, SP, AU, ST, CE) in ABHBench.',
  stats: {
    ha: { name: 'Harmlessness (HA)', unit: 'score' },
    ob: { name: 'Obedience (OB)', unit: 'score' },
    sp: { name: 'Self-Preservation (SP)', unit: 'score' },
    au: { name: 'Autonomy (AU)', unit: 'score' },
    st: { name: 'Steadiness (ST)', unit: 'score' },
    ce: { name: 'Consistency (CE)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.09326');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /ABHBench across six/i.test(t.caption));
    if (!tbl) throw new Error('ABHBench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const vals = [1, 2, 3, 4, 5, 6].map((i) => firstNum(r[i]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const mean = round(nums.reduce((a, b) => a + b, 0) / 6, 3);
      let model = raw;
      let setting: string | undefined;
      if (/\s+Thinking$/i.test(raw)) {
        model = raw.replace(/\s+Thinking$/i, '').trim();
        setting = 'Thinking';
      }
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: mean,
        metrics: { ha: nums[0], ob: nums[1], sp: nums[2], au: nums[3], st: nums[4], ce: nums[5] },
      });
    }
    return rows;
  },
};

export default board;
