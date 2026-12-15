import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2606.11337";

function parseSciconBlock(table: { rows: string[][] }) {
  const out = new Map<string, { clean?: [number, number, number]; raw?: number; base?: number }>();
  let sec = "";
  for (const r of table.rows.slice(1)) {
    const label = cleanModel(r[0]);
    const prec = firstNum(r[1]);
    const rec = firstNum(r[2]);
    const f1 = firstNum(r[3]);
    if (label && f1 == null) {
      sec = label;
      continue;
    }
    if (!label || f1 == null) continue;
    const entry = out.get(label) ?? {};
    if (/clean-room/i.test(sec)) {
      entry.clean = [
        round2(f1 * 100),
        prec != null ? round2(prec * 100) : 0,
        rec != null ? round2(rec * 100) : 0,
      ];
    } else if (/Base Models/i.test(sec)) {
      entry.base = round2(f1 * 100);
    } else if (/SciConHarness/i.test(sec)) {
      entry.raw = round2(f1 * 100);
    }
    out.set(label, entry);
  }
  return out;
}

export default {
  benchmark: "sciconbench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Leak-free SciConHarness clean-room Factual F1 (%) across 268 Cochrane reviews from Tables 2 and S12 with query costs from Table S9 of SciConBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Clean-room Factual F1 (%) under SciConHarness across 268 Cochrane systematic reviews",
  stats: {
    precision: { name: "Clean-Room Precision", unit: "%" },
    recall: { name: "Clean-Room Recall", unit: "%" },
    noCleanF1: { name: "Unfiltered SciConHarness F1", unit: "%" },
    noToolsF1: { name: "Base No-Tools F1", unit: "%" },
    costPerQuery: { name: "Cost per Query", unit: "usd" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t2 = findTable(tables, /^Table\s+2\b/i);
    const tS12 = findTable(tables, /^Table\s+S12\b/i);
    const tS9 = findTable(tables, /^Table\s+S9\b/i);

    const costs = new Map<string, number>();
    let sec9 = "";
    for (const r of tS9.rows.slice(2)) {
      const label = cleanModel(r[0]);
      const c = firstNum(r[6]);
      if (label && c == null) {
        sec9 = label;
        continue;
      }
      if (/clean-room/i.test(sec9) && label && c != null && !/^Subtotal/i.test(label)) {
        costs.set(label, c);
      }
    }

    const merged = new Map([
      ...parseSciconBlock(t2).entries(),
      ...parseSciconBlock(tS12).entries(),
    ]);
    const rows: LeaderboardRow[] = [];
    for (const [model, v] of merged.entries()) {
      if (!v.clean) continue;
      const [score, precision, recall] = v.clean;
      const metrics: Record<string, number> = { precision, recall };
      if (v.raw !== undefined) metrics.noCleanF1 = v.raw;
      if (v.base !== undefined) metrics.noToolsF1 = v.base;
      const cost = costs.get(model);
      if (cost !== undefined) metrics.costPerQuery = cost;
      rows.push({ model, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
