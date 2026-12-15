import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.14642";

export default {
  benchmark: "mcpevol-bench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Evolutionary Competency Score (ECS, scaled from 1 to 10 to %) and stage scores from Table 3 of MCPEvol-Bench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Evolutionary Competency Score (%, scaled from 1 to 10) across three MCP evolution stages",
  parts: {
    earlyTf: { name: "Early Task Fulfillment" },
    middleTf: { name: "Middle Task Fulfillment" },
    lateTf: { name: "Late Task Fulfillment" },
  },
  stats: {
    ecsRaw: { name: "ECS (1-10)", unit: "score" },
    earlyPlan: { name: "Early Planning", unit: "%" },
    middlePlan: { name: "Middle Planning", unit: "%" },
    latePlan: { name: "Late Planning", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+3\b/i);
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const raw = cleanModel(r[0]);
      const ecs = firstNum(r[7]);
      if (!raw || ecs == null) continue;
      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = { ecsRaw: ecs };
      const eTf = firstNum(r[1]);
      const ePl = firstNum(r[2]);
      const mTf = firstNum(r[3]);
      const mPl = firstNum(r[4]);
      const lTf = firstNum(r[5]);
      const lPl = firstNum(r[6]);
      if (eTf != null) metrics.earlyTf = round2(eTf * 10);
      if (mTf != null) metrics.middleTf = round2(mTf * 10);
      if (lTf != null) metrics.lateTf = round2(lTf * 10);
      if (ePl != null) metrics.earlyPlan = round2(ePl * 10);
      if (mPl != null) metrics.middlePlan = round2(mPl * 10);
      if (lPl != null) metrics.latePlan = round2(lPl * 10);
      rows.push({ model, score: round2(ecs * 10), metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
