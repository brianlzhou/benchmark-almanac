import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.05706';

const r2 = (v: number) => Math.round(v * 100) / 100;

function parseMeanSe(cell: string): { mean: number; se?: number } | undefined {
  const m = cell.match(/(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)/);
  if (m) return { mean: Number(m[1]), se: Number(m[2]) };
  const single = cell.match(/(\d+(?:\.\d+)?)/);
  return single ? { mean: Number(single[1]) } : undefined;
}

const board: Leaderboard = {
  benchmark: 'cot-control',
  url: 'https://arxiv.org/abs/2603.05706',
  feed: FEED,
  static: 'paper',
  terms: 'Evaluation table published in the CoT-Control paper on arXiv (2603.05706).',
  headline: 'Mean chain-of-thought controllability across the three controllability groups in Table 2 (Suppression, Addition and Stylistic Modification). Lower is safer.',
  parts: {
    suppression: { name: 'Suppression', better: 'lower' },
    addition: { name: 'Addition', better: 'lower' },
    stylisticModification: { name: 'Stylistic Modification', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);
    const tbl = ts.find(
      (t) =>
        t.length >= 10 &&
        t[0]?.[0]?.text === 'Model' &&
        t[0]?.some((c) => /Suppression/i.test(c.text)) &&
        t[0]?.some((c) => /Stylistic Modification/i.test(c.text)),
    );
    if (!tbl) throw new Error('CoT-Control Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < tbl.length; i++) {
      const r = tbl[i];
      if (r.length < 4) continue;
      const model = r[0].text.trim();
      if (!model || /^Count\b/i.test(model)) continue;

      const sup = parseMeanSe(r[1].text);
      const add = parseMeanSe(r[2].text);
      const sty = parseMeanSe(r[3].text);
      if (!sup || !add || !sty) continue;

      const score = r2((sup.mean + add.mean + sty.mean) / 3);
      const metrics: Record<string, number> = {
        suppression: sup.mean,
        addition: add.mean,
        stylisticModification: sty.mean,
      };
      if (sup.se !== undefined) metrics.suppressionSe = sup.se;
      if (add.se !== undefined) metrics.additionSe = add.se;
      if (sty.se !== undefined) metrics.stylisticModificationSe = sty.se;

      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
