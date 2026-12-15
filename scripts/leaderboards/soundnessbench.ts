import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/hosytuyen/SoundnessBench';
const FEED = 'https://raw.githubusercontent.com/hosytuyen/SoundnessBench/main/README.md';

export default {
  benchmark: 'soundnessbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SoundnessBench repository README (arXiv:2605.30329).',
  headline: 'F1 score (%) for formal soundness verification under Standard Prompt from the official SoundnessBench README leaderboard, with Precision, Recall, TP/TN/FP/FN rates in stats.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    fpRate: { name: 'False positive rate', unit: '%', better: 'lower' },
    fnRate: { name: 'False negative rate', unit: '%', better: 'lower' },
    tpRate: { name: 'True positive rate', unit: '%', better: 'higher' },
    tnRate: { name: 'True negative rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /FP Rate/i.test(cleanCell(g[0]?.[3] ?? '')) && /^F1/i.test(cleanCell(g[0]?.[9] ?? '')),
    );
    if (!t) throw new Error('soundnessbench: Leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[9]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fp = firstNum(r[3]); if (fp !== undefined) metrics.fpRate = fp;
      const fn = firstNum(r[4]); if (fn !== undefined) metrics.fnRate = fn;
      const tp = firstNum(r[5]); if (tp !== undefined) metrics.tpRate = tp;
      const tn = firstNum(r[6]); if (tn !== undefined) metrics.tnRate = tn;
      const rec = firstNum(r[7]); if (rec !== undefined) metrics.recall = rec;
      const prec = firstNum(r[8]); if (prec !== undefined) metrics.precision = prec;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 10) throw new Error(`soundnessbench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
