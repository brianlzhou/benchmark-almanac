import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.03712";

export default {
  benchmark: "swe-refactor",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SWE-Refactor (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "SWE-Refactor end-to-end successful Java code refactoring rate (%) verified by compilation, tests, and AST checks from Table 2.",
  stats: {
    compileTest: { name: "Compile and Test Success", unit: "%", better: "higher" },
    astVerify: { name: "AST Verification", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /SWE-Refactor/i.test(x.caption));
    if (!t) throw new Error("swe-refactor: Table 2 not found");
    const pct = (cell: string | undefined) => {
      const m = (cell ?? "").match(/\((\d+(?:\.\d+)?)%\)/);
      return m ? Number(m[1]) : undefined;
    };
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const fam = (r[0] ?? "").trim();
      const size = (r[1] ?? "").trim();
      if (!fam || isRefRow(fam)) continue;
      const sr = pct(r[5]);
      if (sr === undefined) continue;
      let model = fam;
      if (/^gpt-4o-mini$/i.test(fam)) model = "GPT-4o mini";
      else if (size && size !== "N/A") model = `${fam.replace(/\s+/g, "-")}-${size}`;
      else model = guardSnapshot(fam);
      const metrics: Record<string, number> = {};
      const ct = pct(r[2]); if (ct !== undefined) metrics.compileTest = round(ct, 2);
      const av = pct(r[3]); if (av !== undefined) metrics.astVerify = round(av, 2);
      rows.push({ model, score: round(sr, 2), metrics });
    }
    if (rows.length < 9) throw new Error(`swe-refactor: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
