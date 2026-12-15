import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.18011';

// Paper reports Qwen2.5-VL-*-instruct in text; Qwen3-VL variant (Instruct vs Thinking) is unspecified and stays guarded.
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
};

export default {
  benchmark: 'roadbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RoadBench (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'The paper reports no single overall score, so this is the unweighted mean (%) across the seven higher-is-better classification and counting tasks (BEV, FPV, and cross-view F1 and accuracy) from Table 2, with BEV road network correction RMSE and Frechet distance in stats.',
  parts: {
    bevLaneCount: { name: 'BEV Lane Counting (F1)', group: 'BEV' },
    bevLaneDesig: { name: 'BEV Lane Designation (Acc)', group: 'BEV' },
    fpvLaneCount: { name: 'FPV Lane Counting (F1)', group: 'FPV' },
    fpvLaneDesig: { name: 'FPV Lane Designation (Acc)', group: 'FPV' },
    fpvRoadType: { name: 'FPV Road Type (Acc)', group: 'FPV' },
    cvLaneCount: { name: 'Cross-View Lane Counting (F1)', group: 'Cross-View' },
    cvLaneDesig: { name: 'Cross-View Lane Designation (Acc)', group: 'Cross-View' },
  },
  stats: {
    bevNetRmse: { name: 'BEV Road Network RMSE@20%', unit: 'score', better: 'lower' },
    bevNetFd: { name: 'BEV Road Network Frechet Distance@50%', unit: 'score', better: 'lower' },
    bevLaneCountRmse: { name: 'BEV Lane Counting RMSE', unit: 'score', better: 'lower' },
    bevLaneDesigHl: { name: 'BEV Lane Designation Hamming Loss', unit: 'score', better: 'lower' },
    fpvLaneCountRmse: { name: 'FPV Lane Counting RMSE', unit: 'score', better: 'lower' },
    fpvLaneDesigHl: { name: 'FPV Lane Designation Hamming Loss', unit: 'score', better: 'lower' },
    cvLaneCountRmse: { name: 'Cross-View Lane Counting RMSE', unit: 'score', better: 'lower' },
    cvLaneDesigHl: { name: 'Cross-View Lane Designation Hamming Loss', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /comprehensive evaluation results on RoadBench/i.test(x.caption),
    );
    if (!t) throw new Error('roadbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Rule-based|\(tuned\)/i.test(raw)) continue;

      const bevLcF1 = firstNum(r[1]);
      const bevLcRmse = firstNum(r[2]);
      const bevLdHl = firstNum(r[3]);
      const bevLdAcc = firstNum(r[4]);
      const bevNetRmse = firstNum(r[5]);
      const bevNetFd = firstNum(r[6]);
      const fpvLcF1 = firstNum(r[7]);
      const fpvLcRmse = firstNum(r[8]);
      const fpvLdHl = firstNum(r[9]);
      const fpvLdAcc = firstNum(r[10]);
      const fpvRtAcc = firstNum(r[11]);
      const cvLcF1 = firstNum(r[12]);
      const cvLcRmse = firstNum(r[13]);
      const cvLdHl = firstNum(r[14]);
      const cvLdAcc = firstNum(r[15]);

      const pctParts = [bevLcF1, bevLdAcc, fpvLcF1, fpvLdAcc, fpvRtAcc, cvLcF1, cvLdAcc];
      if (pctParts.some((v) => v === undefined)) continue;

      const scaled = (pctParts as number[]).map((v) => round(v * 100, 2));
      const score = round(scaled.reduce((a, b) => a + b, 0) / scaled.length, 2);

      const metrics: Record<string, number> = {
        bevLaneCount: scaled[0],
        bevLaneDesig: scaled[1],
        fpvLaneCount: scaled[2],
        fpvLaneDesig: scaled[3],
        fpvRoadType: scaled[4],
        cvLaneCount: scaled[5],
        cvLaneDesig: scaled[6],
      };
      if (bevNetRmse !== undefined) metrics.bevNetRmse = round(bevNetRmse, 3);
      if (bevNetFd !== undefined) metrics.bevNetFd = round(bevNetFd, 3);
      if (bevLcRmse !== undefined) metrics.bevLaneCountRmse = round(bevLcRmse, 3);
      if (bevLdHl !== undefined) metrics.bevLaneDesigHl = round(bevLdHl, 3);
      if (fpvLcRmse !== undefined) metrics.fpvLaneCountRmse = round(fpvLcRmse, 3);
      if (fpvLdHl !== undefined) metrics.fpvLaneDesigHl = round(fpvLdHl, 3);
      if (cvLcRmse !== undefined) metrics.cvLaneCountRmse = round(cvLcRmse, 3);
      if (cvLdHl !== undefined) metrics.cvLaneDesigHl = round(cvLdHl, 3);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`roadbench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
