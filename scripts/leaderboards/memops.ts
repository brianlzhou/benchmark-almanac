import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.12893";

export default {
  benchmark: "memops",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Long-context memory operation accuracy (%) and memory-system baselines from Table 3 of MemOps (arXiv:${ARXIV}).`,
  static: "paper",
  harnesses: "system",
  headline: "Long-context accuracy (%) across explicit memory lifecycle operations",
  stats: {
    operationF1: { name: "Operation F1", unit: "%" },
    provenance: { name: "Provenance", unit: "%" },
    leakage: { name: "Leakage Rate", unit: "%" },
    staleValue: { name: "Stale Value Rate", unit: "%" },
    reflectPrecision: { name: "Reflect Precision", unit: "%" },
    adjacentAcc: { name: "Adjacent-Context Accuracy", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+3\b/i);
    const adjAcc = new Map<string, number>();
    for (const r of table.rows.slice(1)) {
      const label = cleanModel(r[0]);
      const acc = firstNum(r[1]);
      const m = label.match(/^(.+?)\s*\(Adjacent\)$/);
      if (m && acc != null) adjAcc.set(m[1].trim(), round2(acc * 100));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(1)) {
      const label = cleanModel(r[0]);
      const acc = firstNum(r[1]);
      if (!label || acc == null) continue;
      if (/\(Adjacent\)$/.test(label)) continue;
      const metrics: Record<string, number> = {};
      const f1 = firstNum(r[2]);
      const prov = firstNum(r[3]);
      const leak = firstNum(r[4]);
      const stale = firstNum(r[5]);
      const refl = firstNum(r[6]);
      if (f1 != null) metrics.operationF1 = round2(f1 * 100);
      if (prov != null) metrics.provenance = round2(prov * 100);
      if (leak != null) metrics.leakage = round2(leak * 100);
      if (stale != null) metrics.staleValue = round2(stale * 100);
      if (refl != null) metrics.reflectPrecision = round2(refl * 100);

      const lc = label.match(/^(.+?)\s*\(Long Context\)$/);
      if (lc) {
        const base = lc[1].trim();
        const adj = adjAcc.get(base);
        if (adj !== undefined) metrics.adjacentAcc = adj;
        rows.push({ model: guardSnapshot(base), score: round2(acc * 100), metrics });
        continue;
      }
      const rag = label.match(/^RAG\s*\((.+?)\)\s*\((.+?)\)$/);
      if (rag) {
        rows.push({
          model: guardSnapshot(rag[1].trim()),
          harness: `RAG (${rag[2].trim()})`,
          score: round2(acc * 100),
          metrics,
        });
        continue;
      }
      rows.push({ model: label, score: round2(acc * 100), metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
