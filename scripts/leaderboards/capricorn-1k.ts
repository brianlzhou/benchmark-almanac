import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.21949';

function normalizeModel(raw: string, size: string): string {
  const m = raw.trim();
  const s = size.trim();
  if (m === 'Qwen3-Omni-Instruct' && s === '30B-A3B') return 'Qwen3-Omni-30B-A3B-Instruct';
  if (m === 'Qwen3-Omni-Captioner' && s === '30B-A3B') return 'Qwen3-Omni-30B-A3B-Captioner';
  // Paper does not specify SFT vs RL or May vs Aug 2025 snapshot for MiMo-VL 7B.
  if (m === 'MiMo-VL' && s === '7B') return 'MiMo-VL-7B (variant unspecified)';
  const combined = s && s !== '-' ? `${m}-${s}` : m;
  return guardSnapshot(combined);
}

export default {
  benchmark: 'capricorn-1k',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CapRiCorn-1K (arXiv:${ARXIV}) HTML Table 2 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall caption accuracy score (0 to 100) for audiovisual models on the full CapRiCorn-1K benchmark in Table 2, with four video-duration bucket accuracies in parts and overall coverage and reference consistency in stats. Visual-only CapRiCorn-1K-V subset rows (Table 3) are excluded.',
  aliases: {
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'Gemini-3-Flash': 'gemini-3-flash',
    'Qwen2.5-Omni-3B': 'qwen2-5-omni-3b',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'Qwen3-Omni-30B-A3B-Instruct': 'qwen3-omni-30b-a3b',
  },
  parts: {
    dur0to2: { name: '0 to 2 Min Accuracy' },
    dur2to5: { name: '2 to 5 Min Accuracy' },
    dur5to8: { name: '5 to 8 Min Accuracy' },
    dur8to10: { name: '8 to 10 Min Accuracy' },
  },
  stats: {
    coverage: { name: 'Overall Coverage', unit: 'score', better: 'higher' },
    refConsistency: { name: 'Subject Reference Consistency', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /audiovisual captioning models/i.test(x.caption),
    );
    if (!t2) throw new Error('capricorn-1k: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cov = firstNum(r[3]);
      const ref = firstNum(r[4]);
      if (cov !== undefined) metrics.coverage = round(cov, 1);
      if (ref !== undefined) metrics.refConsistency = round(ref, 1);

      const durCols: [string, number][] = [
        ['dur0to2', 5], ['dur2to5', 8], ['dur5to8', 11], ['dur8to10', 14],
      ];
      for (const [k, idx] of durCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }

      rows.push({
        model: normalizeModel(raw, r[1] ?? ''),
        score: round(score, 1),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`capricorn-1k: expected >=10 audiovisual rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
