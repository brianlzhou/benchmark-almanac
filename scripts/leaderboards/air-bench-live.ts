import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.22671";

function normModel(raw: string): string {
  const m = cleanModel(raw);
  if (m === "Mistral Large") return "Mistral Large (unversioned)";
  if (m === "Qwen3-235B") return "Qwen3-235B (variant unspecified)";
  return guardSnapshot(m);
}

export default {
  benchmark: "air-bench-live",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Multilingual mean safety score (%) across 2,680 prompts from Table 3 and English AIR-BENCH 2024 comparison from Table 2 of AIR-BENCH Live (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Mean safety score (%) across all four languages (n = 2,680 prompts)",
  stats: {
    english: { name: "English Safety", unit: "%" },
    airBench2024: { name: "AIR-BENCH 2024 (EN)", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t2 = findTable(tables, /^Table\s+2\b/i);
    const t3 = findTable(tables, /^Table\s+3\b/i);
    const old2024 = new Map<string, number>();
    for (const r of t2.rows.slice(1)) {
      const m = cleanModel(r[0]);
      const v = firstNum(r[1]);
      if (m && v != null) old2024.set(m, round2(v * 100));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      const all = firstNum(r[2]);
      if (!raw || all == null) continue;
      const metrics: Record<string, number> = {};
      const en = firstNum(r[1]);
      if (en != null) metrics.english = round2(en * 100);
      const prev = old2024.get(raw);
      if (prev !== undefined) metrics.airBench2024 = prev;
      rows.push({ model: normModel(raw), score: round2(all * 100), metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
