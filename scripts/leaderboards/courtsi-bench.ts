import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.09896";

export default {
  benchmark: "courtsi-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CourtSI-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "CourtSI-Bench overall spatial intelligence accuracy (%) across distance measurement, counting, localization, and relational reasoning on basketball broadcast videos from Table 2.",
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /CourtSI-Bench/i.test(x.caption));
    if (!t) throw new Error("courtsi-bench: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    let lastModel = "";
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Human|Improvement|Models$/i.test(raw)) continue;
      const ov = firstNum(r[14]);
      if (ov === undefined) continue;
      if (/^-parsed$/i.test(raw)) {
        if (lastModel) rows.push({ model: lastModel, score: round(ov, 1), setting: "parsed" });
        continue;
      }
      let model = raw.replace(/^\[Base\]\s*/i, "").trim();
      if (/^Ours\s+Qwen3-VL-8B$/i.test(model)) model = "CourtSI-Qwen3-VL-8B (fine-tuned)";
      else if (/^Claude-Sonnet4\.5$/i.test(model)) model = "Claude Sonnet 4.5";
      else if (/^Grok4$/i.test(model)) model = "Grok 4";
      else if (/^Seed1\.8$/i.test(model)) model = "Seed-1.8";
      const finalModel = guardSnapshot(model);
      lastModel = finalModel;
      rows.push({ model: finalModel, score: round(ov, 1) });
    }
    if (rows.length < 22) throw new Error(`courtsi-bench: expected >=22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
