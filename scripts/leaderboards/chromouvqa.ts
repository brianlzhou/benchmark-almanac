import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2512.05137';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o Mini': 'GPT-4o-mini',
  'Claude Haiku 3.5': 'Claude 3.5 Haiku',
  'GLM4.1v-Thinking -9B': 'GLM-4.1V-9B-Thinking',
  'InternVL-2.5-8B': 'InternVL2.5-8B',
  'Llama4-Scout': 'Llama 4 Scout',
  'Llama3.2-Vision-11B': 'Llama-3.2-11B-Vision-Instruct',
  'Phi3-Vision-4.2B': 'Phi-3-vision-128k-instruct',
  'Phi4-Multimodal-5.6B': 'Phi-4-multimodal',
};

const PARTS = [
  ['math', 'Math'],
  ['recognition', 'Recognition'],
  ['occlusion', 'Occlusion'],
  ['rotation', 'Rotation'],
  ['count', 'Count'],
  ['enumeration', 'Enumeration'],
  ['spotDifference', 'Spot Difference'],
  ['sizeComparison', 'Size Comparison'],
  ['sizeSort', 'Size Sort'],
] as const;

export default {
  benchmark: 'chromouvqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ChromouVQA (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'ChromouVQA overall accuracy (%) averaged across nine camouflaged VQA tasks (excluding the Silhouette control task) on the Complete Color Dataset from Table 1, with per-task accuracies in parts and Silhouette control accuracy in stats.',
  parts: Object.fromEntries(PARTS.map(([k, name]) => [k, { name, group: 'Task' }])),
  stats: {
    silhouette: { name: 'Silhouette Control Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /Complete Color Dataset/i.test(x.caption),
    );
    if (!t) throw new Error('chromouvqa: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Humans?\b/i.test(raw)) continue;
      const overall = firstNum(r[11]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const sil = firstNum(r[1]);
      if (sil !== undefined) metrics.silhouette = round(sil, 1);
      PARTS.forEach(([key], idx) => {
        const v = firstNum(r[idx + 2]);
        if (v !== undefined) metrics[key] = round(v, 1);
      });

      const mapped = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: round(overall, 1),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`chromouvqa: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
