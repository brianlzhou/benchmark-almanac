// Gastric-X evaluates multimodal medical LLMs on endoscopic gastric cancer VQA, report generation, retrieval, and staging.
// Reads Table 2(a) (VQA accuracy %) from the Gastric-X arXiv HTML paper, using the full Image + Table + BBox setting as headline with all four settings in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.19516';

const board: Leaderboard = {
  benchmark: 'gastric-x',
  url: 'https://arxiv.org/abs/2603.19516',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Visual Question Answering accuracy (%) under the full Image + Table + BBox setting from Table 2(a), with all four input settings in parts and full-setting Precision, F1, and AUC in stats.',
  aliases: {
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
  },
  parts: {
    imageOnly: 'Image Only',
    imageTable: 'Image + Table',
    imageBbox: 'Image + BBox',
    imageTableBbox: 'Image + Table + BBox',
  },
  stats: {
    precision: { name: 'Precision (Image + Table + BBox)', unit: '%', better: 'higher' },
    f1: { name: 'F1 (Image + Table + BBox)', unit: '%', better: 'higher' },
    auc: { name: 'AUC (Image + Table + BBox)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('Image Only') && t[1]?.some((c) => /AUC/i.test(c)) && t.some((r) => /LLaVA-1\.5-7B/.test(r[0] ?? '')));
    if (!table) throw new Error('Gastric-X Table 2(a) missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').replace(/X\s*2\s*-/g, 'X2-').replace(/\s+/g, ' ').trim();
      const accOnly = num(r[2]);
      const accTab = num(r[6]);
      const accBox = num(r[10]);
      const prec = num(r[13]);
      const accFull = num(r[14]);
      const f1 = num(r[15]);
      const auc = num(r[16]);
      if (!model || accFull === undefined) continue;
      const metrics: Record<string, number> = { imageTableBbox: accFull };
      if (accOnly !== undefined) metrics.imageOnly = accOnly;
      if (accTab !== undefined) metrics.imageTable = accTab;
      if (accBox !== undefined) metrics.imageBbox = accBox;
      if (prec !== undefined) metrics.precision = prec;
      if (f1 !== undefined) metrics.f1 = f1;
      if (auc !== undefined) metrics.auc = auc;
      rows.push({ model, score: accFull, metrics });
    }
    return checked(rows, 6);
  },
};

export default board;
