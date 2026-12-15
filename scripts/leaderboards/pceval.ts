import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.02404";

export default {
  benchmark: "pceval",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PCEval (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "PCEval overall power-electronics design success rate (%) across circuit generation and simulation code generation tasks from Table 3.",
  parts: {
    circuitGen: "Circuit Generation",
    codeGen: "Code Generation",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /PCEval/i.test(x.caption));
    if (!t) throw new Error("pceval: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const fam = (r[0] ?? "").trim();
      const param = (r[1] ?? "").trim();
      if (!fam || isRefRow(fam) || /LLMs$/i.test(fam)) continue;
      const tot = firstNum(r[8]);
      if (tot === undefined) continue;
      let model = fam;
      if (/^Phi\s+4$/i.test(fam)) model = "Phi-4";
      else if (/^Mistral-Small\s+3$/i.test(fam)) model = "Mistral Small 3";
      else if (/^DeepSeek-Coder-V2$/i.test(fam) && param === "16B") model = "DeepSeek-Coder-V2-Lite-Instruct";
      else if (param && param !== "-" && !fam.includes(param)) model = `${fam} ${param}`;
      const metrics: Record<string, number> = {};
      const cg = firstNum(r[4]); if (cg !== undefined) metrics.circuitGen = round(cg, 1);
      const co = firstNum(r[7]); if (co !== undefined) metrics.codeGen = round(co, 1);
      rows.push({ model: guardSnapshot(model), score: round(tot, 1), metrics });
    }
    if (rows.length < 12) throw new Error(`pceval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
