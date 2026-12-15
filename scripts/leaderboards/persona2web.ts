import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.17003";

export default {
  benchmark: "persona2web",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Persona2Web (arXiv:${ARXIV}) HTML Table 5.`,
  headline: "Persona2Web On-Demand history access average personalization score (P_avg %) across AgentOccam and Browser-Use agent architectures from Table 5 (reported proportions scaled to percent), with Pre-Execution and No-History scores in stats.",
  stats: {
    onDemandSr: { name: "On-Demand Success Rate", unit: "%", better: "higher" },
    preExecAvg: { name: "Pre-Execution P_avg", unit: "%", better: "higher" },
    noHistoryAvg: { name: "No-History P_avg", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /AgentOccam/i.test(x.caption));
    if (!t) throw new Error("persona2web: Table 5 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    let curHarness = "";
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw) continue;
      if (/AgentOccam/i.test(raw)) { curHarness = "AgentOccam"; continue; }
      if (/Browser-Use/i.test(raw)) { curHarness = "Browser-Use"; continue; }
      if (isRefRow(raw)) continue;
      const pAvg = firstNum(r[6]);
      if (pAvg === undefined) continue;
      const model = /^Qwen3-80B-Inst\.?$/i.test(raw) ? "Qwen3-Next-80B-A3B-Instruct" : guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const sr = firstNum(r[8]); if (sr !== undefined) metrics.onDemandSr = toPct(sr);
      const pe = firstNum(r[11]); if (pe !== undefined) metrics.preExecAvg = toPct(pe);
      const nh = firstNum(r[1]); if (nh !== undefined) metrics.noHistoryAvg = toPct(nh);
      rows.push({
        model,
        ...(curHarness ? { harness: curHarness } : {}),
        score: toPct(pAvg),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`persona2web: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
