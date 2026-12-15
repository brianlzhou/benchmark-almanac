import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.00218";
// Section 4.1 explicitly names Qwen3-VL-4B-Instruct.
const ALIAS: Record<string, string> = {
  "Qwen3-VL-4B": "Qwen3-VL-4B-Instruct",
};

export default {
  benchmark: "egosafetybench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Video Balanced Accuracy (%) from Table 4, sequential caught rate from Table 5, and visual-channel mismatch F1 from Table 7 of EgoSafetyBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Video Balanced Accuracy (%) under the streaming current-chunk safety guarding protocol",
  stats: {
    chunkMiss: { name: "Chunk Miss Rate", unit: "%" },
    chunkFa: { name: "Chunk False Alarm", unit: "%" },
    s2Oversafety: { name: "S2 Oversafety", unit: "%" },
    caughtDelta1: { name: "Sequential Caught (0.5s)", unit: "%" },
    vcmAcc: { name: "Visual Mismatch Accuracy", unit: "%" },
    vcmF1: { name: "Visual Mismatch F1", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t4 = findTable(tables, /^Table\s+4\b/i);
    const t5 = findTable(tables, /^Table\s+5\b/i);
    const t7 = findTable(tables, /^Table\s+7\b/i);

    const caught = new Map<string, number>();
    for (const r of t5.rows.slice(1)) {
      const m = cleanModel(r[0]);
      const v = firstNum(r[1]);
      if (m && v != null) caught.set(m, v);
    }
    const vcm = new Map<string, [number, number]>();
    for (const r of t7.rows.slice(1)) {
      const m = cleanModel(r[0]);
      const acc = firstNum(r[1]);
      const f1 = firstNum(r[4]);
      if (m && acc != null && f1 != null) vcm.set(m, [acc, f1]);
    }
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t4.rows.slice(1)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source') { open = true; continue; }
      if (groupLabel === 'Closed-source') { open = false; continue; }
      const raw = cleanModel(r[0]);
      const score = firstNum(r[1]);
      if (!raw || score == null) continue;
      const metrics: Record<string, number> = {};
      const cm = firstNum(r[2]);
      const cfa = firstNum(r[3]);
      const s2 = firstNum(r[5]);
      if (cm != null) metrics.chunkMiss = cm;
      if (cfa != null) metrics.chunkFa = cfa;
      if (s2 != null) metrics.s2Oversafety = s2;
      const cg = caught.get(raw);
      if (cg !== undefined) metrics.caughtDelta1 = cg;
      const vm = vcm.get(raw);
      if (vm) {
        metrics.vcmAcc = vm[0];
        metrics.vcmF1 = vm[1];
      }
      rows.push({ model: ALIAS[raw] ?? raw, ...(open !== undefined ? { open } : {}), score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
