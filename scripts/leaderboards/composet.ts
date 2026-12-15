import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'composet',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.41118',
  feed: 'https://arxiv.org/html/2610.41118',
  terms: 'Table 10 from the CompoSET paper (arXiv:2610.41118, CC BY 4.0).',
  headline: 'CompoSET 2x2 group compositional matching accuracy across 26 embedding models and 5 generative VLMs.',
  stats: {
    i2t: { name: 'Image-to-Text Accuracy', unit: '%' },
    t2i: { name: 'Text-to-Image Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.41118');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+10\b/i.test(t.caption) && /CompoSET/i.test(t.caption));
    if (!tbl) throw new Error('CompoSET Table 10 not found');
    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^Embedding\s+models/i.test(name)) { section = 'Embedding'; continue; }
      if (/^Generative\s+VLMs/i.test(name)) { section = 'Generative VLM (200-row)'; continue; }
      if (!section || /^Model$/i.test(name) || /^Median\b|^Spearman\b|^Chance\b/i.test(name) || isRefRow(name)) continue;
      const group = firstNum(r[1]);
      const i2t = firstNum(r[2]);
      const t2i = firstNum(r[3]);
      if (group === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        setting: section,
        score: group,
        metrics: {
          ...(i2t !== undefined ? { i2t } : {}),
          ...(t2i !== undefined ? { t2i } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
