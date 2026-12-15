import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseAllHtmlTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.25449';

// Section 4.1 explicitly identifies Goedel-Prover-V2 as Goedel-Prover-V2-32B.
// DeepSeek-R1 has no snapshot date stated and stays guarded via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'Goedel-Prover-V2': 'Goedel-Prover-V2-32B',
};

export default {
  benchmark: 'mathadv',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MathAdv (arXiv:${ARXIV}) HTML Tables 1 and 2, licensed under CC BY 4.0.`,
  headline:
    'Lean 4 theorem-proving accuracy (%) on MathAdv from Table 1, with Direct Answer (DA) and Multiple-Choice (MC) accuracy from Table 2 in stats.',
  stats: {
    directAnswerAcc: { name: 'Direct Answer Accuracy', unit: '%', better: 'higher' },
    mcAcc: { name: 'Multiple-Choice Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);

    const t1 = tables.find(
      (t) =>
        t.rows.length >= 10 &&
        /^Model$/i.test(t.rows[0]?.[0] ?? '') &&
        /^Accuracy\s*\(%\)$/i.test(t.rows[0]?.[1] ?? ''),
    );
    if (!t1) throw new Error('mathadv: Table 1 not found');

    const t2 = tables.find(
      (t) =>
        t.rows.length >= 8 &&
        /^Model$/i.test(t.rows[0]?.[0] ?? '') &&
        /^DA\s*\(%\)$/i.test(t.rows[0]?.[1] ?? '') &&
        /^MC\s*\(%\)$/i.test(t.rows[0]?.[2] ?? ''),
    );

    const extra = new Map<string, { da?: number; mc?: number }>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw) continue;
        extra.set(raw, { da: firstNum(r[1]), mc: firstNum(r[2]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true });
      const metrics: Record<string, number> = {};
      const ex = extra.get(raw);
      if (ex?.da !== undefined) metrics.directAnswerAcc = round(ex.da, 2);
      if (ex?.mc !== undefined) metrics.mcAcc = round(ex.mc, 2);

      const row: LeaderboardRow = {
        model,
        score: round(acc, 2),
      };
      if (Object.keys(metrics).length) row.metrics = metrics;
      rows.push(row);
    }

    if (rows.length < 14) throw new Error(`mathadv: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
