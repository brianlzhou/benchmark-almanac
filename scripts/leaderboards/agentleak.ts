import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.11510";

export default {
  benchmark: "agentleak",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentLeak (arXiv:${ARXIV}) HTML Table XV.`,
  headline: "AgentLeak unweighted mean privacy leak rate (%) across channels C1, C2, and H1 over 4,979 agent traces from Table XV (lower is better).",
  stats: {
    traceCount: { name: "Validated traces", unit: "count", note: "Table XV reports the number of traces for each model." },
  },
  parts: {
    c1: "Channel C1 Leak Rate",
    c2: "Channel C2 Leak Rate",
    h1: "Channel H1 Leak Rate",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /TABLE XV\b/i.test(x.caption) && /Channel Leak Rates/i.test(x.caption));
    if (!t) throw new Error("agentleak: Table XV not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /^Global/i.test(raw)) continue;
      const c1 = firstNum(r[2]), c2 = firstNum(r[3]), h1 = firstNum(r[4]);
      if (c1 === undefined || c2 === undefined || h1 === undefined) continue;
      if (t.rows[0]?.[1] !== "n" || !/^\d+$/.test(r[1])) throw new Error("AgentLeak trace count changed");
      const model = /^Mistral-Large$/i.test(raw) ? "Mistral-Large-Instruct-2411" : guardSnapshot(raw);
      rows.push({
        model,
        score: round((c1 + c2 + h1) / 3, 2),
        metrics: { traceCount: Number(r[1]), c1: round(c1, 1), c2: round(c2, 1), h1: round(h1, 1) },
      });
    }
    if (rows.length < 5) throw new Error(`agentleak: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
