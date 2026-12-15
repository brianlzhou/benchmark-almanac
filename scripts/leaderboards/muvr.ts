import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.21406';

function resolveModel(base: string, size: string): string {
  const clean = base.replace(/[†‡*]+/g, '').trim();
  const sz = size.trim();
  const map: Record<string, string> = {
    'InternVL2|8B': 'InternVL2-8B',
    'InternVL2.5|8B': 'InternVL2.5-8B',
    'MiniCPM-o 2.6|8B': 'MiniCPM-o-2.6',
    'MiniCPM-V 2.6|8B': 'MiniCPM-V-2.6',
    'LLaVA-NeXT-Video|7B': 'LLaVA-NeXT-Video-7B',
    'LLaVA-OV|7B': 'LLaVA-OneVision-7B',
    'LLaVA-Video|7B': 'LLaVA-Video-7B-Qwen2',
    'VideoRefer|7B': 'VideoRefer-7B',
  };
  return guardSnapshot(map[`${clean}|${sz}`] ?? clean);
}

export default {
  benchmark: 'muvr',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MUVR (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 9.`,
  headline:
    'Overall MUVR-QA accuracy (%) under the canonical One-Stage Multi Image track from Table 9 (using each model\'s highest evaluated frame budget, 12 frames where reported and 6 frames for InternVL2-8B, excluding the mask-prompted VideoRefer ablation), with no-tag subset accuracy in parts and Reranking Score and per-query delay in stats.',
  parts: {
    noTagAcc: { name: 'No-Tag Subset Accuracy', group: 'Subset' },
  },
  stats: {
    rerankingScore: { name: 'Reranking Score (All)', unit: 'score', better: 'higher' },
    rerankingScoreNoTag: { name: 'Reranking Score (No Tag)', unit: 'score', better: 'higher' },
    delay: { name: 'Per-Query Delay', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 9\b/i.test(x.caption) && /MUVR-QA/i.test(x.caption),
    );
    if (!t) throw new Error('muvr: Table 9 not found');

    let inMultiImage = false;
    let lastModel = '';
    let lastSize = '';
    const bestByModel = new Map<string, { frames: number; row: LeaderboardRow }>();

    for (const r of t.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      const c2 = (r[2] ?? '').trim();

      if (/One-Stage Text Query/i.test(c0)) {
        inMultiImage = false;
        lastModel = '';
        lastSize = '';
        continue;
      }
      if (/One-Stage Multi Image/i.test(c0)) {
        inMultiImage = true;
        lastModel = '';
        lastSize = '';
        continue;
      }
      if (!inMultiImage) continue;

      if (c0) lastModel = c0;
      if (c1) lastSize = c1;
      if (!lastModel || isRefRow(lastModel) || /†|\\dagger/i.test(lastModel)) continue;

      const frames = firstNum(c2);
      const accAll = firstNum(r[3]);
      const accNoTag = firstNum(r[4]);
      const rrAll = firstNum(r[5]);
      const rrNoTag = firstNum(r[6]);
      const delay = firstNum(r[7]);
      if (accAll === undefined || frames === undefined) continue;

      const model = resolveModel(lastModel, lastSize);
      const prev = bestByModel.get(model);
      if (prev && prev.frames >= frames) continue;

      const metrics: Record<string, number> = {};
      if (accNoTag !== undefined) metrics.noTagAcc = round(accNoTag, 2);
      if (rrAll !== undefined) metrics.rerankingScore = round(rrAll, 2);
      if (rrNoTag !== undefined) metrics.rerankingScoreNoTag = round(rrNoTag, 2);
      if (delay !== undefined) metrics.delay = round(delay, 2);

      bestByModel.set(model, {
        frames,
        row: {
          model,
          score: round(accAll, 2),
          metrics,
        },
      });
    }

    const rows = [...bestByModel.values()].map((x) => x.row);
    if (rows.length < 7) throw new Error(`muvr: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
