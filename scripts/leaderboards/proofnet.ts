// ProofNet (arXiv:2302.12433, Table 3): undergraduate mathematics autoformalization accuracy
// across few-shot, prompt retrieval, and distilled backtranslation settings, with informalization metrics in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2302.12433';

const SETTINGS: Record<string, string> = {
  'Few-shot': 'Few-shot',
  'Prompt retrieval': 'Prompt retrieval',
  'Dist. backtrans': 'Distilled backtranslation',
};

const board: Leaderboard = {
  benchmark: 'proofnet',
  static: 'paper',
  url: 'https://arxiv.org/abs/2302.12433',
  feed: FEED,
  terms: 'Static paper table from arXiv:2302.12433; arXiv non-exclusive distribution license.',
  headline: 'Autoformalization accuracy on ProofNet in Lean 3, in percent, Table 3.',
  stats: {
    typecheckRate: { name: 'Formalization typecheck rate', unit: '%', better: 'higher' },
    bleu: { name: 'Formalization BLEU', unit: 'score', better: 'higher' },
    compileRate: { name: 'Informalization compile rate', unit: '%', better: 'higher' },
    informalizationBleu: { name: 'Informalization BLEU', unit: 'score', better: 'higher' },
    informalizationAccuracy: { name: 'Informalization accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 8 && /Formalization/i.test(t[0].join(' ')) && /Informalization/i.test(t[0].join(' ')));
    if (!tbl) throw new Error('arXiv:2302.12433 Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let setting = 'Few-shot';
    for (let i = 2; i < tbl.length; i++) {
      const cells = tbl[i].map((c) => c.trim());
      const raw = cells[0];
      if (!raw) continue;
      const cleaned = raw.replace(/[.:]+$/, '').trim();
      const acc = num(cells[3]);
      if (cleaned in SETTINGS && acc === undefined) {
        setting = SETTINGS[cleaned];
        continue;
      }
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const tc = num(cells[1]);
      const fBleu = num(cells[2]);
      const cr = num(cells[4]);
      const iBleu = num(cells[5]);
      const iAcc = num(cells[6]);
      if (tc !== undefined) metrics.typecheckRate = tc;
      if (fBleu !== undefined) metrics.bleu = fBleu;
      if (cr !== undefined) metrics.compileRate = cr;
      if (iBleu !== undefined) metrics.informalizationBleu = iBleu;
      if (iAcc !== undefined) metrics.informalizationAccuracy = iAcc;
      // Only the exact Table 3 model names give the reported sizes.
      const params = raw === 'proofGPT-1.3B' ? 1.3 : raw === 'proofGPT-6.7B' ? 6.7 : undefined;
      rows.push({ model: raw, setting, score: acc, metrics, ...(params !== undefined ? { params } : {}) });
    }
    return checked(rows, 5);
  },
};
export default board;
