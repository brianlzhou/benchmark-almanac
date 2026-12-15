// Measurement Tampering evaluates whether models and oversight methods can detect when untrusted measurements are tampered with in toy environments.
// Reads the model scaling AUROC table from the Redwood Research arXiv HTML paper, converting AUROC to percent (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2308.15605';
const meanVal = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'measurement-tampering',
  url: 'https://arxiv.org/abs/2308.15605',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Aggregated measurement prediction AUROC (%) on the untrusted validation set, with Individual measurements AUROC (%) in stats.',
  stats: {
    individualAuroc: { name: 'Individual measurements AUROC', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /Aggregated measurement/i.test(c)) && t[0]?.some((c) => /Individual measurements/i.test(c)),
    );
    if (!table) throw new Error('Measurement Tampering AUROC table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      const agg = meanVal(r[1]);
      const ind = meanVal(r[2]);
      if (!model || agg === undefined) continue;
      const metrics: Record<string, number> = {};
      if (ind !== undefined) metrics.individualAuroc = r2(ind * 100);
      rows.push({
        model,
        score: r2(agg * 100),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
