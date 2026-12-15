import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.12970';

export default {
  benchmark: 'trustmod-sm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TrustMod-SM (arXiv:${ARXIV}) HTML Tables 3, 6, 34, 37, 43 and 51.`,
  headline: 'TrustMod-SM overall social media moderation accuracy (%) across six demographic fairness attributes from Table 3 (reported proportions scaled to percent).',
  stats: {
    contextFpr: { name: 'Context integrity false positive rate', unit: '%', better: 'lower',
      note: 'Table 39 cautions that a low rate can result from very low recall. Table 34 gives the corresponding recall.' },
    contextRecall: { name: 'Context integrity recall', unit: '%', better: 'higher' },
    contextMeanFpr: { name: 'Mean demographic context integrity false positive rate', unit: '%', better: 'lower' },
    contextScalar: { name: 'Context integrity dimension score', unit: 'score', note: 'Table 43 gives this scalar on the 0 to 1 scale.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /Fairness/i.test(x.caption));
    if (!t) throw new Error('trustmod-sm: Table 3 not found');

    const t6 = tables.find(t => /^Table 6:/.test(t.caption) && t.rows[0]?.[1]?.startsWith('CI-FPR'));
    const t34 = tables.find(t => /^Table 34:/.test(t.caption) && t.rows[0]?.[6]?.startsWith('CI-FPR'));
    const t37 = tables.find(t => /^Table 37:/.test(t.caption) && t.rows[0]?.[1] === 'Mean CI-FPR');
    const t43 = tables.find(t => /^Table 43:/.test(t.caption) && t.rows[0]?.[3] === 'D CI');
    const t51 = tables.find(t => /^Table 51:/.test(t.caption) && t.rows[0]?.[3] === 'CI');
    if (!t6 || !t34 || !t37 || !t43 || !t51) throw new Error('trustmod-sm: context integrity tables missing');
    const overall = new Map(t6.rows.slice(1).map(r => [r[0], r]));
    const recall = new Map(t34.rows.slice(1).map(r => [r[1], r]));
    const demographics = new Map(t37.rows.slice(1).map(r => [r[0], r]));
    const coverage = new Set(t51.rows.slice(1).filter(r => r[3] === '✓').map(r => r[0]));
    const scalars = new Map(t43.rows.slice(1).map(r => [r[0], r]));
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      // Qwen-0.5B in Table 3 is not Qwen-1.5B in the context tables.
      const metrics: Record<string, number> = {};
      const fpr = firstNum(overall.get(name)?.[1]);
      const detail = recall.get(name);
      if (fpr !== undefined && fpr === firstNum(detail?.[6])) {
        metrics.contextFpr = round(fpr * 100, 1);
        const rec = firstNum(detail?.[4]);
        if (rec !== undefined) metrics.contextRecall = round(rec * 100, 1);
      }
      const demo = demographics.get(name);
      const mean = firstNum(demo?.[1]);
      const sd = firstNum(demo?.[2]);
      if (mean !== undefined) metrics.contextMeanFpr = round(mean * 100, 1);
      if (sd !== undefined) metrics.contextMeanFprStd = round(sd * 100, 1);
      const scalar = firstNum(scalars.get(name)?.[3]);
      if (coverage.has(name) !== (scalar !== undefined)) throw new Error('Inconsistent CI coverage for ' + name);
      if (scalar !== undefined) metrics.contextScalar = scalar;
      rows.push({ model: guardSnapshot(name), score: round(acc <= 1 ? acc * 100 : acc, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 8) throw new Error(`trustmod-sm: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
