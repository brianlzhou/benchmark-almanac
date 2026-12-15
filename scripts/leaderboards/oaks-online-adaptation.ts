import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.07392";

export default {
  benchmark: "oaks-online-adaptation",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OAKS (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "OAKS unweighted mean base-setting accuracy (%) across OAKS-BABI and OAKS-Novel online knowledge adaptation tracks from Table 2, with RAG accuracy in stats.",
  parts: {
    babi: "OAKS-BABI Base",
    novel: "OAKS-Novel Base",
  },
  stats: {
    babiRag: { name: "OAKS-BABI RAG", unit: "%", better: "higher" },
    novelRag: { name: "OAKS-Novel RAG", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /OAKS/i.test(x.caption));
    if (!t) throw new Error("oaks-online-adaptation: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const fam = (r[0] ?? "").trim();
      const size = (r[1] ?? "").trim();
      const act = (r[2] ?? "").trim();
      if (!fam || isRefRow(fam)) continue;
      const babi = firstNum(r[3]), novel = firstNum(r[11]);
      if (babi === undefined || novel === undefined) continue;
      let model = `${fam} ${size}`.trim();
      if (/^Qwen3$/i.test(fam) && size === "30B" && act === "3B") model = "Qwen3-30B-A3B";
      else if (/^Qwen3$/i.test(fam) && size === "80B" && act === "3B") model = "Qwen3-Next-80B-A3B";
      else if (/^Qwen3$/i.test(fam) && size === "235B" && act === "22B") model = "Qwen3-235B-A22B";
      const setting = /^Gemini/i.test(fam) ? "thinking" : undefined;
      const metrics: Record<string, number> = { babi: round(babi, 1), novel: round(novel, 1) };
      const br = firstNum(r[7]); if (br !== undefined) metrics.babiRag = round(br, 1);
      const nr = firstNum(r[15]); if (nr !== undefined) metrics.novelRag = round(nr, 1);
      rows.push({
        model: guardSnapshot(model),
        score: round((babi + novel) / 2, 2),
        ...(setting ? { setting } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`oaks-online-adaptation: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
