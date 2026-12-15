import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.10238";
const ALIAS: Record<string, string> = {
  "Qwen3-VL-4B": "Qwen3-VL-4B-Instruct",
  "Qwen3-VL-8B": "Qwen3-VL-8B-Instruct",
};

export default {
  benchmark: "dar-dynamic-affective-reasoning",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Zero-shot emotion prediction accuracy (Emo-Acc, %) on the DAR test set from Table 2 of Dynamic Affective Reasoning (arXiv:${ARXIV}), excluding DAR-trained checkpoints.`,
  static: "paper",
  headline: "Emotion prediction accuracy (Emo-Acc, %) on the DAR video emotion test set",
  stats: {
    mIoU: { name: "Temporal Segmentation mIoU", unit: "%" },
    scAcc: { name: "Segment Count Accuracy", unit: "%" },
    gptScorePct: { name: "Reasoning Quality (GPT-Score)", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+2\b/i);
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const raw = cleanModel(r[0]);
      if (!raw || /^DAR-(?:SFT|R1)$/i.test(raw)) continue;
      const emoAcc = firstNum(r[3]);
      if (emoAcc == null) continue;
      const metrics: Record<string, number> = {};
      const sc = firstNum(r[1]);
      const iou = firstNum(r[2]);
      const gptAvg = firstNum(r[9]);
      if (iou != null) metrics.mIoU = iou;
      if (sc != null) metrics.scAcc = sc;
      if (gptAvg != null) metrics.gptScorePct = round2(gptAvg * 20);
      rows.push({ model: ALIAS[raw] ?? raw, score: emoAcc, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
