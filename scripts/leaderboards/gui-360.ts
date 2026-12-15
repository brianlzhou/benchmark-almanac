import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.04307";

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen-2\.5-VL-7B-SFT$/i.test(s) || /^Qwen-2\.5 7B-SFT$/i.test(s)) return "Qwen2.5-VL-7B (GUI-360 SFT)";
  if (/^UI-TARS-1\.5 7B-SFT$/i.test(s)) return "UI-TARS-1.5-7B (GUI-360 SFT)";
  if (/^Qwen-2\.5-VL-7B$/i.test(s) || /^Qwen2\.5-VL-7B$/i.test(s) || /^Qwen-2\.5 7B$/i.test(s)) return "Qwen2.5-VL-7B";
  if (/^UI-TARS-1\.5 7B$/i.test(s)) return "UI-TARS-1.5-7B";
  if (/^GUI-Actor 7B$/i.test(s)) return "GUI-Actor-7B";
  if (/^GPT-o3$/i.test(s)) return "o3";
  return guardSnapshot(s);
}

export default {
  benchmark: "gui-360",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GUI-360 (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 7, 8, and 9.`,
  headline: "GUI-360 overall GUI grounding accuracy (%) across Word, Excel, and PowerPoint from Table 7, with Screen Parsing F1 (Table 8) and Action Prediction Visual-only and Visual+A11y accuracies (Table 9) in stats.",
  parts: {
    word: "Word",
    excel: "Excel",
    powerPoint: "PowerPoint",
  },
  stats: {
    screenParsingF1: { name: "Screen Parsing Overall F1", unit: "score", better: "higher" },
    actionPredVisual: { name: "Action Prediction Visual-Only", unit: "%", better: "higher" },
    actionPredVisualA11y: { name: "Action Prediction Visual+A11y", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /GUI grounding/i.test(x.caption));
    const t8 = tables.find((x) => /Table 8\b/i.test(x.caption) && /Precision, Recall, F1/i.test(x.caption));
    const t9 = tables.find((x) => /Table 9\b/i.test(x.caption) && /Visual-only/i.test(x.caption));
    if (!t7) throw new Error("gui-360: Table 7 not found");

    const spF1 = new Map<string, number>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        if (!/^Overall$/i.test((r[1] ?? "").trim())) continue;
        const m = normalizeModel(r[0] ?? "");
        const f1 = firstNum(r[4]);
        if (m && f1 !== undefined) spF1.set(m, round(f1, 3));
      }
    }

    const apVis = new Map<string, number>();
    const apA11y = new Map<string, number>();
    if (t9) {
      for (const r of t9.rows.slice(2)) {
        const raw = (r[0] ?? "").trim();
        if (!raw || isRefRow(raw)) continue;
        const m = normalizeModel(raw);
        const v = firstNum(r[4]);
        const a = firstNum(r[8]);
        if (v !== undefined) apVis.set(m, round(v, 2));
        if (a !== undefined) apA11y.set(m, round(a, 2));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t7.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[4]);
      if (overall === undefined) continue;
      const model = normalizeModel(raw);
      const metrics: Record<string, number> = {};
      const w = firstNum(r[1]); if (w !== undefined) metrics.word = round(w, 2);
      const e = firstNum(r[2]); if (e !== undefined) metrics.excel = round(e, 2);
      const p = firstNum(r[3]); if (p !== undefined) metrics.powerPoint = round(p, 2);
      if (spF1.has(model)) metrics.screenParsingF1 = spF1.get(model)!;
      if (apVis.has(model)) metrics.actionPredVisual = apVis.get(model)!;
      if (apA11y.has(model)) metrics.actionPredVisualA11y = apA11y.get(model)!;
      rows.push({ model, score: round(overall, 2), metrics });
    }

    if (rows.length < 11) throw new Error(`gui-360: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
