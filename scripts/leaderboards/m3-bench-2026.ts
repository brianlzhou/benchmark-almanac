import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.08462";

export default {
  benchmark: "m3-bench-2026",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from M3-Bench (arXiv:${ARXIV}) HTML Tables 1 and 3.`,
  headline: "M3-Bench unweighted mean game-theoretic reasoning score (%) across BTA, RPA, and CCA views and four difficulty levels from Table 1 (with Table 3 request-time model mapping).",
  parts: {
    bta: "BTA Mean",
    rpa: "RPA Mean",
    cca: "CCA Mean",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Three-view module scores/i.test(x.caption));
    if (!t) throw new Error("m3-bench-2026: Table 1 not found");
    const byModel = new Map<string, { BTA?: number; RPA?: number; CCA?: number }>();
    let curModel = "";
    for (const r of t.rows.slice(2)) {
      const m0 = (r[0] ?? "").trim();
      if (m0) curModel = m0;
      if (!curModel || /^Human$/i.test(curModel) || isRefRow(curModel)) continue;
      const view = (r[1] ?? "").trim().toUpperCase();
      if (view !== "BTA" && view !== "RPA" && view !== "CCA") continue;
      const vals = [14, 15, 16, 17].map((idx) => firstNum(r[idx]));
      if (vals.some((v) => v === undefined)) continue;
      const avg = (vals as number[]).reduce((a, b) => a + b, 0) / 4;
      let rec = byModel.get(curModel);
      if (!rec) { rec = {}; byModel.set(curModel, rec); }
      rec[view] = round(avg, 2);
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, rec] of byModel) {
      if (rec.BTA === undefined || rec.RPA === undefined || rec.CCA === undefined) continue;
      let model = raw;
      // Table 3 exact request-time identifiers: Gemini-3 Pro -> gemini-3.1-pro-preview, Grok-4.1 -> grok-4
      if (/^Gemini-3\s+Pro$/i.test(raw)) model = "Gemini 3.1 Pro";
      else if (/^Grok-4\.1$/i.test(raw)) model = "Grok 4";
      else if (/^DeepSeek-V3\.2\s+Speciale$/i.test(raw)) model = "DeepSeek-V3.2-Speciale";
      rows.push({
        model: guardSnapshot(model),
        score: round((rec.BTA + rec.RPA + rec.CCA) / 3, 2),
        metrics: { bta: rec.BTA, rpa: rec.RPA, cca: rec.CCA },
      });
    }
    if (rows.length < 10) throw new Error(`m3-bench-2026: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
