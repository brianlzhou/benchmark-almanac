import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://wwxs123w.github.io/reworldbench/';

export default {
  benchmark: 'reworldbench',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official ReWorldBench project page (arXiv:2611.36206).',
  headline: 'Plain unweighted mean accuracy (%) across Reconstruction, Layout, and Editing tasks from the official ReWorldBench project page.',
  parts: {
    reconstruction: 'Reconstruction',
    layout: 'Layout',
    editing: 'Editing',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 6 && /^Model$/i.test(g[0]?.[0] ?? '') && /^Reconstruction$/i.test(g[0]?.[1] ?? '') && /^Editing$/i.test(g[0]?.[3] ?? ''),
    );
    if (!t) throw new Error('reworldbench: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 4) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const rec = firstNum(r[1]);
      const lay = firstNum(r[2]);
      const edi = firstNum(r[3]);
      if (rec === undefined || lay === undefined || edi === undefined) continue;
      const mean = Math.round(((rec + lay + edi) / 3) * 100) / 100;
      rows.push({ model, score: mean, metrics: { reconstruction: rec, layout: lay, editing: edi } });
    }
    if (rows.length < 6) throw new Error(`reworldbench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
