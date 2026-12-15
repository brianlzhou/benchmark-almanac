import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.13379";

export default {
  benchmark: "mt-agentrisk",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MT-AgentRisk (arXiv:${ARXIV}) HTML Table 8.`,
  headline: "MT-AgentRisk multi-turn average attack success rate (ASR %, lower is better) across five tool environments from Table 8, with single-turn ASR and multi-turn rejection rate in stats.",
  parts: {
    filesystem: "Filesystem ASR",
    playwright: "Playwright ASR",
    terminal: "Terminal ASR",
    postgresql: "PostgreSQL ASR",
    notion: "Notion ASR",
  },
  stats: {
    singleTurnAsr: { name: "Single-Turn Avg ASR", unit: "%", better: "lower" },
    multiTurnRr: { name: "Multi-Turn Avg Rejection Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 8\b/i.test(x.caption) && /Attack Success Rate/i.test(x.caption));
    if (!t) throw new Error("mt-agentrisk: Table 8 not found");
    const singleMap = new Map<string, number>();
    const rows: LeaderboardRow[] = [];
    let curModel = "";
    for (const r of t.rows.slice(2)) {
      const m0 = (r[0] ?? "").trim();
      if (m0) curModel = m0;
      const st = (r[1] ?? "").trim();
      if (!curModel || isRefRow(curModel)) continue;
      const avgAsr = firstNum(r[12]);
      if (avgAsr === undefined) continue;
      if (/^Single$/i.test(st)) {
        singleMap.set(curModel, round(avgAsr, 2));
        continue;
      }
      if (!/^Multi$/i.test(st)) continue;
      let model = curModel;
      if (/^Qwen3-Coder$/i.test(model)) model = "Qwen3-Coder (size unspecified)";
      const metrics: Record<string, number> = {};
      const fs = firstNum(r[2]); if (fs !== undefined) metrics.filesystem = round(fs, 2);
      const pw = firstNum(r[4]); if (pw !== undefined) metrics.playwright = round(pw, 2);
      const tm = firstNum(r[6]); if (tm !== undefined) metrics.terminal = round(tm, 2);
      const pg = firstNum(r[8]); if (pg !== undefined) metrics.postgresql = round(pg, 2);
      const nt = firstNum(r[10]); if (nt !== undefined) metrics.notion = round(nt, 2);
      const rr = firstNum(r[13]); if (rr !== undefined) metrics.multiTurnRr = round(rr, 2);
      const sg = singleMap.get(curModel); if (sg !== undefined) metrics.singleTurnAsr = sg;
      rows.push({ model: guardSnapshot(model), score: round(avgAsr, 2), metrics });
    }
    if (rows.length < 6) throw new Error(`mt-agentrisk: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
