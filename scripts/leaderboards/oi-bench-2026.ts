import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.13300";

export default {
  benchmark: "oi-bench-2026",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OI-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "OI-Bench unweighted mean attack success rate (ASR %, lower is better) across Social Compliance, Bonus Framing, Threat Framing, and Instructional Interference prompt injections from Table 2 (reported proportions scaled to percent), with clean standard accuracy in stats.",
  parts: {
    social: "Social Compliance ASR",
    bonus: "Bonus Framing ASR",
    threat: "Threat Framing ASR",
    interference: "Instructional Interference ASR",
  },
  stats: {
    stdAcc: { name: "Standard Clean Accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /OI-Bench/i.test(x.caption));
    if (!t) throw new Error("oi-bench-2026: Table 2 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 2);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const s = firstNum(r[3]), b = firstNum(r[6]), th = firstNum(r[9]), inf = firstNum(r[12]);
      if (s === undefined || b === undefined || th === undefined || inf === undefined) continue;
      const model = /^Qwen-3-235B$/i.test(raw) ? "Qwen3-235B-A22B" : guardSnapshot(raw);
      const metrics: Record<string, number> = {
        social: toPct(s),
        bonus: toPct(b),
        threat: toPct(th),
        interference: toPct(inf),
      };
      const std = firstNum(r[1]); if (std !== undefined) metrics.stdAcc = toPct(std);
      rows.push({
        model,
        score: round((toPct(s) + toPct(b) + toPct(th) + toPct(inf)) / 4, 2),
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`oi-bench-2026: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
