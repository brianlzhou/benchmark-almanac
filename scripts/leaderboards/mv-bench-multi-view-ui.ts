import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.19910";

export default {
  benchmark: "mv-bench-multi-view-ui",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Full Benchmark overall score (%) for single-pass base and repair runs from Table 1 of MV-Bench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Full Benchmark macro-averaged multi-view UI generation score (%)",
  parts: {
    baseInterfaces: { name: "Base Interfaces" },
    derivedSamples: { name: "Derived Samples" },
  },
  stats: {
    exec: { name: "Executability", unit: "%" },
    staticVisual: { name: "Static Visual Fidelity", unit: "%" },
    dataBinding: { name: "Data Binding", unit: "%" },
    interaction: { name: "Interaction Completeness", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+1\b/i);
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const raw = cleanModel(r[0]).replace(/^\\update\s+/i, "").trim();
      const overall = firstNum(r[13]);
      if (!raw || overall == null) continue;
      const isRepair = /\+\s*Repair$/i.test(raw);
      const model = raw.replace(/\s*\+\s*Repair$/i, "").trim();
      const metrics: Record<string, number> = {};
      const b = firstNum(r[4]);
      const d = firstNum(r[8]);
      const ex = firstNum(r[9]);
      const st = firstNum(r[10]);
      const da = firstNum(r[11]);
      const it = firstNum(r[12]);
      if (b != null) metrics.baseInterfaces = round2(b * 100);
      if (d != null) metrics.derivedSamples = round2(d * 100);
      if (ex != null) metrics.exec = round2(ex * 100);
      if (st != null) metrics.staticVisual = round2(st * 100);
      if (da != null) metrics.dataBinding = round2(da * 100);
      if (it != null) metrics.interaction = round2(it * 100);
      rows.push({ model, setting: isRepair ? "repair" : "base", score: round2(overall * 100), metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
