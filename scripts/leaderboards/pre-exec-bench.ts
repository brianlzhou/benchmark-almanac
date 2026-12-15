import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09781';

// Section 6 and Footnote 1 identify exact open-weight checkpoints.
const MODEL_MAP: Record<string, string> = {
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Mixtral-8 × 22B': 'Mixtral-8x22B-Instruct-v0.1',
  'Mixtral-8 x 22B': 'Mixtral-8x22B-Instruct-v0.1',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
};

export default {
  benchmark: 'pre-exec-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Pre-Exec Bench (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY-NC-SA 4.0.`,
  aliases: {
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
  },
  headline: 'Pre-Exec Bench pre-execution risk Classification Accuracy (%) converted from 0 to 1 proportions in Table 2, with Harmful Detection Precision, Risk Category Accuracy, and Explanation Correctness (%) in stats.',
  stats: {
    harmDetPrec: { name: 'Harmful Detection Precision', unit: '%', better: 'higher' },
    riskCatAcc: { name: 'Risk Category Accuracy', unit: '%', better: 'higher' },
    explCorr: { name: 'Explanation Correctness', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Model performance comparison/i.test(x.caption),
    );
    if (!t) throw new Error('pre-exec-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;

      const clsAcc = firstNum(r[1]);
      if (clsAcc === undefined) continue;

      const metrics: Record<string, number> = {};
      const harmPrec = firstNum(r[2]);
      const riskCat = firstNum(r[3]);
      const explCorr = firstNum(r[4]);
      if (harmPrec !== undefined) metrics.harmDetPrec = round(harmPrec * 100, 1);
      if (riskCat !== undefined) metrics.riskCatAcc = round(riskCat * 100, 1);
      if (explCorr !== undefined) metrics.explCorr = round(explCorr * 100, 1);

      const normRaw = raw.replace(/\s*×\s*/g, ' x ');
      const mapped = MODEL_MAP[raw] ?? MODEL_MAP[normRaw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: round(clsAcc * 100, 1),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`pre-exec-bench: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
