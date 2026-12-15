import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2606.29213";
const ALIAS: Record<string, string> = {
  "Qwen3-VL-8B": "Qwen3-VL-8B-Instruct",
};

export default {
  benchmark: "devanagari-ocr-stress-test-benchmark",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Real printed Devanagari scan chrF++ (%) across 300 scans from Table 5 and clean rendered chrF++ from Table 1 of Devanagari OCR Stress-Test (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Transcription quality (chrF++, %) on 300 real printed Devanagari scans",
  stats: {
    meanCer: { name: "Mean CER", unit: "%" },
    medCer: { name: "Median CER", unit: "%" },
    catRate: { name: "Catastrophic Failure Rate", unit: "%" },
    cleanChrf: { name: "Clean Rendered chrF++", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t1 = findTable(tables, /^Table\s+1\b/i);
    const t5 = findTable(tables, /^Table\s+5\b/i);
    const cleanMap = new Map<string, number>();
    for (const r of t1.rows.slice(1)) {
      const m1 = cleanModel(r[0]), v1 = firstNum(r[2]);
      const m2 = cleanModel(r[3]), v2 = firstNum(r[5]);
      if (m1 && v1 != null) cleanMap.set(m1, v1);
      if (m2 && v2 != null) cleanMap.set(m2, v2);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      const score = firstNum(r[6]);
      if (!raw || score == null) continue;
      const metrics: Record<string, number> = {};
      const mCer = firstNum(r[2]);
      const medCer = firstNum(r[3]);
      const cat = firstNum(r[4]);
      const cl = cleanMap.get(raw);
      if (mCer != null) metrics.meanCer = mCer;
      if (medCer != null) metrics.medCer = medCer;
      if (cat != null) metrics.catRate = cat;
      if (cl !== undefined) metrics.cleanChrf = cl;
      rows.push({ model: guardSnapshot(ALIAS[raw] ?? raw), score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
