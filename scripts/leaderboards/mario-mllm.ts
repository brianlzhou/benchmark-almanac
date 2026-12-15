import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'mario-mllm',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.10344',
  feed: 'https://arxiv.org/html/2611.10344',
  terms: 'Table 2 from the MaRiO paper (arXiv:2611.10344, CC BY 4.0).',
  headline: 'Zero-shot overall accuracy on multi-agent collaborative spatial reasoning in MaRiO.',
  stats: {
    ego: { name: 'Egocentric Motion', unit: '%' },
    nav: { name: 'Navigation', unit: '%' },
    dist: { name: 'Distance Awareness', unit: '%' },
    occ: { name: 'Occlusion', unit: '%' },
    rel: { name: 'Relative Position', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.10344');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /MaRiO/i.test(t.caption));
    if (!tbl) throw new Error('MaRiO Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const ov = firstNum(r[6]);
      if (ov === undefined || firstNum(r[1]) === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: ov,
        metrics: {
          ego: firstNum(r[1])!,
          ...(firstNum(r[2]) !== undefined ? { nav: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { dist: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { occ: firstNum(r[4])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { rel: firstNum(r[5])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
