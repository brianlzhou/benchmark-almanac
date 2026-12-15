import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.11020';

// GeoVLMath-3B and GeoVLMath-7B are the authors' RL fine-tuned checkpoints on Qwen2.5-VL.
const MODEL_MAP: Record<string, string> = {
  'Claude 3.7 Sonnet 20250219': 'Claude 3.7 Sonnet',
  'Claude Sonnet 4 20250514': 'Claude Sonnet 4',
  'GeoVLMath-3B (Ours)': 'GeoVLMath-3B',
  'GeoVLMath-7B (Ours)': 'GeoVLMath-7B',
};

export default {
  benchmark: 'geoauxbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GeoAuxBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Overall Pass@1 accuracy (%) across 302 solid geometry auxiliary-line problems (150 Easy and 152 Hard) in Table 1, with Easy and Hard Pass@1 in parts and Pass@5 accuracy metrics in stats.',
  aliases: {
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'Llama-4-Scout-17B-16E-Instruct': 'llama-4-scout',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B-Instruct': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
  },
  parts: {
    easyPass1: { name: 'Easy (Pass@1)', group: 'Difficulty' },
    hardPass1: { name: 'Hard (Pass@1)', group: 'Difficulty' },
  },
  stats: {
    avgPass5: { name: 'Average Pass@5', unit: '%', better: 'higher' },
    easyPass5: { name: 'Easy Pass@5', unit: '%', better: 'higher' },
    hardPass5: { name: 'Hard Pass@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*1\b/i.test(x.caption) && /GeoAuxBench/i.test(x.caption),
    );
    if (!t) throw new Error('geoauxbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(Closed-source|Open-source)/i.test(raw)) continue;

      const easy1 = firstNum(r[1]);
      const easy5 = firstNum(r[2]);
      const hard1 = firstNum(r[3]);
      const hard5 = firstNum(r[4]);
      const avg1 = firstNum(r[5]);
      const avg5 = firstNum(r[6]);
      if (avg1 === undefined) continue;

      const metrics: Record<string, number> = {};
      if (easy1 !== undefined) metrics.easyPass1 = easy1;
      if (hard1 !== undefined) metrics.hardPass1 = hard1;
      if (avg5 !== undefined) metrics.avgPass5 = avg5;
      if (easy5 !== undefined) metrics.easyPass5 = easy5;
      if (hard5 !== undefined) metrics.hardPass5 = hard5;

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: avg1,
        metrics,
      });
    }

    if (rows.length < 22) throw new Error(`geoauxbench: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
