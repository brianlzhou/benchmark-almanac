// Persona-Chat dialogue results (Original Persona Hits@1 %) from Zhang et al. (2018, arXiv:1801.07243 Table 5).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/1801.07243';

const board: Leaderboard = {
  benchmark: 'persona-chat',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  parts: {
    noPersona: { name: 'No persona Hits@1', group: 'Condition' },
    revisedPersona: { name: 'Revised persona Hits@1', group: 'Condition' },
  },
  stats: {
    pplOriginal: { name: 'Perplexity (original persona)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await paperHtml(URL)).map(grid);
    const t = tables.find((tbl) => tbl[0]?.[0] === 'Method' && tbl[0]?.includes('Original Persona'));
    if (!t) throw new Error('Persona-Chat Table 5 missing');
    const out: LeaderboardRow[] = [];
    let setting = 'Generative';
    for (const r of t.slice(2)) {
      const label = (r[0] || '').trim();
      if (!label) continue;
      if (/generative models/i.test(label)) { setting = 'Generative'; continue; }
      if (/ranking models/i.test(label)) { setting = 'Ranking'; continue; }
      const noHit = Number(r[2]);
      const origPpl = Number(r[3]);
      const origHit = Number(r[4]);
      const revHit = Number(r[6]);
      if (!Number.isFinite(origHit)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(noHit)) metrics.noPersona = Number((noHit * 100).toFixed(1));
      if (Number.isFinite(revHit)) metrics.revisedPersona = Number((revHit * 100).toFixed(1));
      if (Number.isFinite(origPpl)) metrics.pplOriginal = origPpl;
      out.push({
        model: label,
        setting,
        score: Number((origHit * 100).toFixed(1)),
        metrics,
      });
    }
    return checked(out, 5);
  },
};

export default board;
