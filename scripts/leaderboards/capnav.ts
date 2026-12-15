import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.18424";

export default {
  benchmark: "capnav",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CapNav (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "CapNav overall embodiment-aware navigation score (%) across 13 vision-language models in non-thinking and thinking modes from Table 2.",
  parts: {
    feasF1: "Feasibility F1",
    pv: "Path Validity",
    rta: "Reachable Target Accuracy",
    rv: "Route Validity",
    HUMAN: { name: "Human", group: "Agent type", unit: "%" },
    HUMANOID: { name: "Humanoid", group: "Agent type", unit: "%" },
    QUAD: { name: "Quadrupedal", group: "Agent type", unit: "%" },
    SWEEP: { name: "Sweeper", group: "Agent type", unit: "%" },
    WHEEL: { name: "Wheelchair", group: "Agent type", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /CapNav/i.test(x.caption));
    if (!t) throw new Error("capnav: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    let mode = "non-thinking";
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw) continue;
      if (/^Non-thinking mode$/i.test(raw)) { mode = "non-thinking"; continue; }
      if (/^Thinking mode$/i.test(raw)) { mode = "thinking"; continue; }
      if (isRefRow(raw)) continue;
      const cap = firstNum(r[5]);
      if (cap === undefined) continue;
      const model = raw.replace(/^Intern-VL/i, "InternVL");
      const metrics: Record<string, number> = {};
      const f = firstNum(r[1]); if (f !== undefined) metrics.feasF1 = round(f, 2);
      const pv = firstNum(r[2]); if (pv !== undefined) metrics.pv = round(pv, 2);
      const rta = firstNum(r[3]); if (rta !== undefined) metrics.rta = round(rta, 2);
      const rv = firstNum(r[4]); if (rv !== undefined) metrics.rv = round(rv, 2);
      // Table 2, right block. These are composites by embodiment, distinct from Table 1 feasibility ratios.
      for (const agent of ["HUMAN", "HUMANOID", "QUAD", "SWEEP", "WHEEL"]) {
        const col = t.rows[0].indexOf(agent);
        const v = firstNum(r[col]);
        if (col > 5 && v !== undefined) metrics[agent] = v;
      }
      rows.push({ model: guardSnapshot(model), setting: mode, score: round(cap, 2), metrics });
    }
    if (rows.length < 15) throw new Error(`capnav: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
