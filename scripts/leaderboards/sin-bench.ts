import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.10108";

export default {
  benchmark: "sin-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SIN-Bench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "SIN-Bench overall average score (%) across SIN-Find, SIN-Verify, SIN-QA, and SIN-Summary interleaved multimodal reasoning tasks from Table 1 (reported proportions scaled to percent).",
  parts: {
    sinFind: "SIN-Find",
    sinVerify: "SIN-Verify",
    sinQa: "SIN-QA",
    sinSummary: "SIN-Summary",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /SIN-Bench/i.test(x.caption));
    if (!t) throw new Error("sin-bench: Table 1 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /^(?:Proprietary|Open-weight)$/i.test(raw)) continue;
      const ov = firstNum(r[16]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const f = firstNum(r[4]); if (f !== undefined) metrics.sinFind = toPct(f);
      const v = firstNum(r[6]); if (v !== undefined) metrics.sinVerify = toPct(v);
      const q = firstNum(r[11]); if (q !== undefined) metrics.sinQa = toPct(q);
      const s = firstNum(r[15]); if (s !== undefined) metrics.sinSummary = toPct(s);
      rows.push({ model: guardSnapshot(raw), score: toPct(ov), metrics });
    }
    if (rows.length < 8) throw new Error(`sin-bench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
