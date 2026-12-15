import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'ataribench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.08755',
  feed: 'https://arxiv.org/html/2611.08755',
  terms: 'Table 2 from the AtariBench paper (arXiv:2611.08755, CC BY 4.0).',
  headline: 'Overall diagnostic accuracy across Perception, Motion, and Decision questions on AtariBench.',
  stats: {
    perception: { name: 'Perception', unit: '%' },
    motion: { name: 'Motion', unit: '%' },
    decision: { name: 'Decision', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.08755');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /diagnostic questions/i.test(t.caption));
    if (!tbl) throw new Error('AtariBench Table 2 not found');
    // The gameplay Runs columns refer to different experiments. Use the diagnostic caption.
    const trials = /\bwith five queries per question\b/i.test(tbl.caption) ? 5 : undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /model\s*\(reasoning\)/i.test(raw) || isRefRow(raw)) continue;
      const ov = firstNum(r[4]);
      if (ov === undefined) continue;
      const sm = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      const model = sm ? sm[1].trim() : raw;
      const setting = sm ? sm[2].trim() : undefined;
      rows.push({
        model: guardSnapshot(model),
        ...(trials !== undefined ? { trials } : {}),
        ...(setting ? { setting } : {}),
        score: ov,
        metrics: {
          ...(firstNum(r[1]) !== undefined ? { perception: firstNum(r[1])! } : {}),
          ...(firstNum(r[2]) !== undefined ? { motion: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { decision: firstNum(r[3])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
