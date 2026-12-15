import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.12267';

// MedGemma-4B in this Oct 2025 paper is MedGemma v1 (Google, 2025), distinct from MedGemma 1.5 4B (Jan 2026).
const MODEL_MAP: Record<string, string> = {
  'MedGemma-4B': 'MedGemma-4B (v1)',
  'Gpt-4o-2024-11-20': 'GPT-4o (Nov 2024)',
  'Claude-3-5-sonnet-20241022': 'Claude 3.5 Sonnet (October 2024)',
  'Gemini-2.5-pro-exp-03-25': 'Gemini 2.5 Pro (Mar 2025)',
};

export default {
  benchmark: 'spinebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpineBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Overall VQA accuracy (%) across Spinal Disease Diagnosis and Spinal Lesion Localization on SpineBench from Table 2, with both task accuracies in parts and lesion localization precision and recall in stats.',
  parts: {
    sdd: { name: 'Spinal Disease Diagnosis', group: 'Task' },
    sll: { name: 'Spinal Lesion Localization', group: 'Task' },
  },
  stats: {
    sllPrecision: { name: 'Lesion Localization Precision', unit: '%', better: 'higher' },
    sllRecall: { name: 'Lesion Localization Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /SpineBench/i.test(x.caption),
    );
    if (!t) throw new Error('spinebench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:random|generalist|medical)/i.test(raw)) continue;

      const sdd = firstNum(r[1]);
      const sll = firstNum(r[2]);
      const pre = firstNum(r[3]);
      const rec = firstNum(r[4]);
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (sdd !== undefined) metrics.sdd = round(sdd, 2);
      if (sll !== undefined) metrics.sll = round(sll, 2);
      if (pre !== undefined) metrics.sllPrecision = round(pre, 2);
      if (rec !== undefined) metrics.sllRecall = round(rec, 2);

      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 12) throw new Error(`spinebench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
