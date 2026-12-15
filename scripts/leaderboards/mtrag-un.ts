import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.23184";

const MAP: Record<string, string> = {
  "qwen-30b-a3b": "Qwen3-30B-A3B",
  "llama-4-mvk-17b": "Llama 4 Maverick",
  "mistral-small 24b": "Mistral Small 24B (version unspecified)",
  "mistral-large 675b": "Mistral Large 3",
};

export default {
  benchmark: "mtrag-un",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MTRAG-UN (arXiv:${ARXIV}) HTML Table 4.`,
  headline: "MTRAG-UN unweighted mean multi-turn RAG generation score (%) across RL_F, RB_llm, and RB_alg metrics under retrieved passages from Table 4 (reported proportions scaled to percent), with reference-passage mean in stats.",
  parts: {
    rlF: "RAG RL_F",
    rbLlm: "RAG RB_llm",
    rbAlg: "RAG RB_alg",
  },
  stats: {
    refMean: { name: "Reference-Passage Mean", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /Generation by retrieval setting/i.test(x.caption));
    if (!t) throw new Error("mtrag-un: Table 4 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || /^target$/i.test(raw) || isRefRow(raw)) continue;
      const g1 = firstNum(r[2]), g2 = firstNum(r[4]), g3 = firstNum(r[6]);
      if (g1 === undefined || g2 === undefined || g3 === undefined) continue;
      const mapped = MAP[raw.toLowerCase()] ?? guardSnapshot(raw);
      const metrics: Record<string, number> = { rlF: toPct(g1), rbLlm: toPct(g2), rbAlg: toPct(g3) };
      const r1 = firstNum(r[1]), r2 = firstNum(r[3]), r3 = firstNum(r[5]);
      if (r1 !== undefined && r2 !== undefined && r3 !== undefined) {
        metrics.refMean = round((toPct(r1) + toPct(r2) + toPct(r3)) / 3, 2);
      }
      rows.push({ model: mapped, score: round((toPct(g1) + toPct(g2) + toPct(g3)) / 3, 2), metrics });
    }
    if (rows.length < 12) throw new Error(`mtrag-un: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
