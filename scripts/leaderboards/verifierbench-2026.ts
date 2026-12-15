import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/DwanZhang-AI/verifier-suite';
const FEED = 'https://raw.githubusercontent.com/DwanZhang-AI/verifier-suite/main/README.md';

export default {
  benchmark: 'verifierbench-2026',
  static: 'paper',
  harnesses: 'system',
  reference: ['Pi'],
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official VerifierBench repository README (arXiv:2610.28679).',
  headline: 'Normalized balanced accuracy (BA_norm, %) across agentic verifier generation runs from the official VerifierBench README, with TPR, TNR, and FPR_h in stats.',
  stats: {
    tpr: { name: 'True positive rate (TPR)', unit: '%', better: 'higher' },
    tnr: { name: 'True negative rate (TNR)', unit: '%', better: 'higher' },
    fprH: { name: 'Hard false positive rate (FPR_h)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 20 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Harness$/i.test(cleanCell(g[0]?.[1] ?? '')) && /BA_norm/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('verifierbench-2026: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      const harness = cleanCell(r[1] ?? '') || undefined;
      const metrics: Record<string, number> = {};
      const tpr = firstNum(r[3]); if (tpr !== undefined) metrics.tpr = tpr;
      const tnr = firstNum(r[4]); if (tnr !== undefined) metrics.tnr = tnr;
      const fpr = firstNum(r[5]); if (fpr !== undefined) metrics.fprH = fpr;
      rows.push({ model, ...(harness ? { harness } : {}), score, metrics });
    }
    if (rows.length < 20) throw new Error(`verifierbench-2026: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
