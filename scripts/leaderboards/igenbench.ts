import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.04498';

const MODEL_MAP: Record<string, string> = {
  'Nanobanana-Pro': 'Gemini 3 Pro Image Preview (nano-banana-pro)',
  'Nanobanana': 'Gemini 2.5 Flash Image Preview (nano-banana)',
  'FLUX.1-dev': 'flux-1-dev',
};

const PART_KEYS = ['comp', 'enc', 'order', 'marks', 'anno', 'axes', 'leg', 'chart', 'title', 'deco'] as const;

export default {
  benchmark: 'igenbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from IGenBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'IGenBench question-level infographic reliability accuracy (Q-ACC, scaled to %) across 600 infographic generation prompts and 10 question types from Table 1, with full-infographic accuracy (I-ACC) in stats.',
  parts: {
    comp: 'Data Completeness',
    enc: 'Visual Encoding',
    order: 'Order & Hierarchy',
    marks: 'Marks & Shapes',
    anno: 'Annotations',
    axes: 'Axes & Scales',
    leg: 'Legend',
    chart: 'Chart Type',
    title: 'Title & Subtitle',
    deco: 'Decoration & Layout',
  },
  stats: {
    iAcc: { name: 'Infographic-level Accuracy (I-ACC)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /IGenBench/i.test(x.caption));
    if (!t) throw new Error('igenbench: Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').replace(/^\[[^\]]+\]\s*/, '').trim();
      if (!raw || isRefRow(raw)) continue;
      const qAcc = firstNum(r[11]);
      if (qAcc === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v * 100, 1);
      }
      const iAcc = firstNum(r[12]);
      if (iAcc !== undefined) metrics.iAcc = round(iAcc * 100, 1);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(qAcc * 100, 1),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`igenbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
