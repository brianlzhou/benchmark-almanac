import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2606.31672";
// Section B.1 identifies Lyra 2.0 as NVIDIA Lyra 2.0.
const ALIAS: Record<string, string> = {
  "Lyra 2.0": "NVIDIA Lyra 2.0",
};

export default {
  benchmark: "worldroambench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `First-person Overall Score (%) and sub-dimension scores from Table 3 of WorldRoamBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "First-person Overall Score (%) across interactive world-model rollouts",
  parts: {
    action: { name: "Action Score" },
    visual: { name: "Visual Score" },
    physics: { name: "Physics Score" },
    memory: { name: "Memory Score" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+3\b/i);
    const models = table.rows[0].slice(1).map((c) => cleanModel(c));
    const findRow = (pat: RegExp) => table.rows.find((r) => pat.test(cleanModel(r[0])));
    const ovrRow = findRow(/^Overall Score/i);
    const actRow = findRow(/^Action Score/i);
    const visRow = findRow(/^Visual Score/i);
    const phyRow = findRow(/^Physics Score/i);
    const memRow = findRow(/^Memory Score/i);
    if (!ovrRow) throw new Error("worldroambench: Overall Score row not found");
    const rows: LeaderboardRow[] = [];
    models.forEach((raw, idx) => {
      const col = idx + 1;
      const score = firstNum(ovrRow[col]);
      if (!raw || score == null) return;
      const metrics: Record<string, number> = {};
      const act = firstNum(actRow?.[col]);
      const vis = firstNum(visRow?.[col]);
      const phy = firstNum(phyRow?.[col]);
      const mem = firstNum(memRow?.[col]);
      if (act != null) metrics.action = act;
      if (vis != null) metrics.visual = vis;
      if (phy != null) metrics.physics = phy;
      if (mem != null) metrics.memory = mem;
      rows.push({ model: ALIAS[raw] ?? raw, score, metrics });
    });
    return rows;
  },
} satisfies Leaderboard;
