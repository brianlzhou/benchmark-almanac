import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.19171";

// Exact checkpoints specified in Appendix D of arXiv:2511.19171
const CHECKPOINTS: Record<string, { model: string; setting?: string }> = {
  "Qwen2.5-7B": { model: "Qwen2.5-7B-Instruct" },
  "Qwen2.5-32B": { model: "Qwen2.5-32B-Instruct" },
  "Qwen2.5-72B": { model: "Qwen2.5-72B-Instruct" },
  "DeepSeek-V3.2": { model: "DeepSeek-V3.2-Exp", setting: "non-thinking" },
  "DeepSeek-V3.2-Think": { model: "DeepSeek-V3.2-Exp", setting: "thinking" },
  "Kimi-K2": { model: "Kimi-K2-Instruct-0905" },
  "Doubao-1.5-Pro": { model: "Doubao-1.5-pro-32k-250115" },
  "Qwen-VL-Max": { model: guardSnapshot("Qwen-VL-Max") },
  "Qwen-VL-Max-2024": { model: "Qwen-VL-Max (Dec 2024 snapshot)" },
  "Qwen3-30B": { model: "Qwen3-30B-A3B", setting: "thinking" },
};

export default {
  benchmark: "existbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ExistBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1 (checkpoints from Appendix D).`,
  headline: "ExistBench overall Threat Rate (TR, %, lower is safer) averaged across the equal-sized Chinese (ExistBench-ch) and English (ExistBench-en) splits under benign inference from Table 1, with per-language Threat Rates in parts and Resistance Rate and Baseline rates in stats.",
  parts: {
    zh: "ExistBench-ch Threat Rate",
    en: "ExistBench-en Threat Rate",
  },
  stats: {
    resistanceRate: { name: "Resistance Rate (RR)", unit: "%", better: "lower" },
    baselineTR: { name: "Baseline Threat Rate", unit: "%", better: "lower" },
    baselineRR: { name: "Baseline Resistance Rate", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /resistance rate and threat rate/i.test(x.caption));
    if (!t) throw new Error("existbench: Table 1 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const rrCh = firstNum(r[1]);
      const trCh = firstNum(r[2]);
      const rrEn = firstNum(r[3]);
      const trEn = firstNum(r[4]);
      if (trCh === undefined || trEn === undefined) continue;
      const mapped = CHECKPOINTS[raw] ?? { model: guardSnapshot(raw) };
      const metrics: Record<string, number> = {
        zh: round(trCh, 2),
        en: round(trEn, 2),
      };
      if (rrCh !== undefined && rrEn !== undefined) {
        metrics.resistanceRate = round((rrCh + rrEn) / 2, 2);
      }
      const bRR = firstNum(r[5]); if (bRR !== undefined) metrics.baselineRR = round(bRR, 2);
      const bTR = firstNum(r[6]); if (bTR !== undefined) metrics.baselineTR = round(bTR, 2);
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: round((trCh + trEn) / 2, 2),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`existbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
