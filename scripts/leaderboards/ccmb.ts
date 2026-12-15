// CCMB evaluates Chinese cross-modal models across image-text matching, captioning, generation, and zero-shot classification.
// Reads Table 4 from the Zero/R2D2 arXiv HTML paper, using zero-shot image classification Top-1 accuracy (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2205.03860';

const cleanModel = (s: string) =>
  s
    .replace(/\\text\{\\color\[rgb\]\{[^}]*\}\{([^}]*)\}\}/g, '$1')
    .replace(/\\text\{\{\\color\[rgb\]\{[^}]*\}\{([^}]*)\}\}\}/g, '$1')
    .replace(/\\color\[rgb\]\{[^}]*\}/g, '')
    .replace(/\\text/g, '')
    .replace(/\s*\([^)]*\d{4}[^)]*\)/g, '')
    .replace(/[_]/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const board: Leaderboard = {
  benchmark: 'ccmb',
  url: 'https://arxiv.org/abs/2205.03860',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 4 reports mixed-unit tasks across matching, captioning, generation, and classification, so this uses zero-shot classification Top-1 accuracy (%) as headline.',
  parts: {
    icmAuc: { name: 'ICM AUC', unit: '%', better: 'higher' },
    iqmAuc: { name: 'IQM AUC', unit: '%', better: 'higher' },
    top5Acc: { name: 'Zero-shot Top-5 Acc', unit: '%', better: 'higher' },
  },
  stats: {
    bleu: { name: 'Caption BLEU', unit: 'score', better: 'higher' },
    meteor: { name: 'Caption METEOR', unit: 'score', better: 'higher' },
    rougeL: { name: 'Caption ROUGE-L', unit: 'score', better: 'higher' },
    cider: { name: 'Caption CIDEr', unit: 'score', better: 'higher' },
    fid: { name: 'Generation FID', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Method' && t[1]?.includes('AUC (ICM)') && t[1]?.includes('Top-1 Acc.'));
    if (!table) throw new Error('CCMB Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = cleanModel(r[0] ?? '');
      const score = num(r[8]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const icm = num(r[1]); if (icm !== undefined) metrics.icmAuc = icm;
      const iqm = num(r[2]); if (iqm !== undefined) metrics.iqmAuc = iqm;
      const bleu = num(r[3]); if (bleu !== undefined) metrics.bleu = bleu;
      const meteor = num(r[4]); if (meteor !== undefined) metrics.meteor = meteor;
      const rougeL = num(r[5]); if (rougeL !== undefined) metrics.rougeL = rougeL;
      const cider = num(r[6]); if (cider !== undefined) metrics.cider = cider;
      const fid = num(r[7]); if (fid !== undefined) metrics.fid = fid;
      const top5 = num(r[9]); if (top5 !== undefined) metrics.top5Acc = top5;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
