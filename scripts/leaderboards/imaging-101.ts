import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.10789";

function pctInParens(cell: string | undefined): number | null {
  if (!cell) return null;
  const m = cell.match(/\(([0-9]+(?:\.[0-9]+)?)%\)/);
  return m ? Number(m[1]) : (firstNum(cell) ?? null);
}

export default {
  benchmark: "imaging-101",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `End-to-end reconstruction success rate (%) across 57 computational imaging tasks from Table I of Imaging-101 (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "End-to-end pipeline reconstruction success rate (%) across 57 tasks",
  stats: {
    planningOverall: { name: "Planning Overall", unit: "%" },
    funcModuleOverall: { name: "Function-Level Module Overall", unit: "%" },
    e2eRounds: { name: "End-to-End Avg Rounds", unit: "count" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^TABLE\s+I\b/i);
    const models = table.rows[0].slice(1).map((c) => guardSnapshot(cleanModel(c)));
    const planRow = table.rows.find((r, i) => i < 7 && /^Overall$/i.test(cleanModel(r[0])));
    const modRow = table.rows.find((r, i) => i >= 7 && i < 13 && /^Overall$/i.test(cleanModel(r[0])));
    const e2eRow = table.rows.find((r) => /^Success Rate$/i.test(cleanModel(r[0])));
    const roundsRow = table.rows.slice(17).find((r) => /^Avg\.\s*Rounds/i.test(cleanModel(r[0])));
    if (!e2eRow) throw new Error("imaging-101: End-to-End Success Rate row not found");
    const rows: LeaderboardRow[] = [];
    models.forEach((model, idx) => {
      const col = idx + 1;
      const score = pctInParens(e2eRow[col]);
      if (!model || score == null) return;
      const metrics: Record<string, number> = {};
      const pl = pctInParens(planRow?.[col]);
      const md = pctInParens(modRow?.[col]);
      const rd = firstNum(roundsRow?.[col]);
      if (pl != null) metrics.planningOverall = pl;
      if (md != null) metrics.funcModuleOverall = md;
      if (rd != null) metrics.e2eRounds = rd;
      rows.push({ model, score, metrics });
    });
    return rows;
  },
} satisfies Leaderboard;
