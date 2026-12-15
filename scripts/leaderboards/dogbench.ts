import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.39909';

export default {
  benchmark: 'dogbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DogBench (arXiv:${ARXIV}) HTML Tables 1 and 3.`,
  headline: 'DogBench primary composite score (%) on the 117-item held-out split from Table 1, with decision accuracy and patch recall in stats.',
  stats: {
    conditionalQuality: { name: 'Conditional quality', unit: '%', better: 'higher', note: 'Table 3 reports the mean and 95% interval only for correct patch decisions on documentation-needed items.' },
    conditionalMedian: { name: 'Median conditional quality', unit: '%', better: 'higher' },
    correctPatches: { name: 'Correct patch decisions', unit: 'count', better: 'higher' },
    accuracy: { name: 'Decision accuracy', unit: '%', better: 'higher' },
    patchRecall: { name: 'Patch recall', unit: '%', better: 'higher' },
    abstentionRecall: { name: 'Abstention recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const quality = tables.find((x) => /^Table 3\b/.test(x.caption) && x.rows[0]?.[2] === '95% CI');
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /Patch recall/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('dogbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      let model = raw;
      let harness: string | undefined;
      if (raw.includes('+')) {
        const [m, h] = raw.split('+');
        model = m.trim();
        harness = h.trim();
      }
      const metrics: Record<string, number> = {};
      const acc = firstNum(r[2]); if (acc !== undefined) metrics.accuracy = round(acc, 1);
      const pr = firstNum(r[3]); if (pr !== undefined) metrics.patchRecall = round(pr, 1);
      const ar = firstNum(r[4]); if (ar !== undefined) metrics.abstentionRecall = round(ar, 1);
      // The interval measures conditional quality, not the 117-item composite.
      const q = quality?.rows.find((row) => row[0] === raw.replace(/\s*\+\s*/, '+'));
      const ci = q?.[2]?.match(/^\[(\d+\.\d+), (\d+\.\d+)\]$/);
      if (!q || !ci || !/^\d+(?:\.\d+)?$/.test(q[3]) || !/^\d+$/.test(q[4]) || q[1] !== r[7] || !(Number(ci[1]) <= Number(q[1]) && Number(q[1]) <= Number(ci[2]))) {
        throw new Error('DogBench Table 3 quality mismatch for ' + raw);
      }
      metrics.conditionalQuality = Number(q[1]);
      metrics.conditionalQualityLow = Number(ci[1]);
      metrics.conditionalQualityHigh = Number(ci[2]);
      metrics.conditionalMedian = Number(q[3]);
      metrics.correctPatches = Number(q[4]);
      rows.push({
        model: guardSnapshot(model),
        score: round(score, 1),
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`dogbench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
