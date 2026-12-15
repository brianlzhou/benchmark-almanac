import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.03508";

// Exact checkpoints specified in Section 4.2 of arXiv:2511.03508
const CHECKPOINTS: Record<string, { model: string; setting?: string }> = {
  "GPT-5": { model: "gpt-5-2025-08-07" },
  "Gemini-3-Pro": { model: "Gemini-3-Pro" },
  "MiniMax-M2": { model: "MiniMax-M2" },
  "Kimi-K2": { model: "Kimi-K2-Instruct-0905" },
  "Qwen3-235B": { model: "Qwen3-235B-A22B-Instruct-2507" },
  "Grok-4-Fast": { model: "Grok-4-Fast", setting: "reasoning" },
  "DeepSeek-V3.2": { model: "DeepSeek-V3.2-Exp" },
  "Seed-1.6": { model: "Seed1.6-Thinking-250715" },
  "Llama-4-Maverick": { model: "Llama-4-Maverick" },
  "Mistral-Large-3": { model: "Mistral-Large-3" },
};

export default {
  benchmark: "evolif",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EvolIF (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2 (checkpoints from Section 4.2).`,
  headline: "EvolIF multi-turn instruction-following Robustness score (ROB, %) from Table 2, with CSR, ISR, REC, and Effective Dialogue Rounds (EDR) metrics in stats.",
  stats: {
    csr: { name: "Constraint Satisfaction Rate (CSR)", unit: "%", better: "higher" },
    isr: { name: "Instruction Satisfaction Rate (ISR)", unit: "%", better: "higher" },
    rec: { name: "Recovery Rate (REC)", unit: "%", better: "higher" },
    edrLen: { name: "Dialogue Length (EDR len)", unit: "score", better: "higher" },
    edrAcc: { name: "Effective Rounds (EDR acc)", unit: "score", better: "higher" },
    edrSucc: { name: "Successful Rounds (EDR succ)", unit: "score", better: "higher" },
    edrLss: { name: "Longest Streak (EDR lss)", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Main results on the EvolIF/i.test(x.caption));
    if (!t) throw new Error("evolif: Table 2 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const rob = firstNum(r[8]);
      if (rob === undefined) continue;
      const mapped = CHECKPOINTS[raw] ?? { model: guardSnapshot(raw) };
      const metrics: Record<string, number> = {};
      const edrLen = firstNum(r[1]); if (edrLen !== undefined) metrics.edrLen = round(edrLen, 2);
      const edrAcc = firstNum(r[2]); if (edrAcc !== undefined) metrics.edrAcc = round(edrAcc, 2);
      const edrSucc = firstNum(r[3]); if (edrSucc !== undefined) metrics.edrSucc = round(edrSucc, 2);
      const edrLss = firstNum(r[4]); if (edrLss !== undefined) metrics.edrLss = round(edrLss, 2);
      const csr = firstNum(r[5]); if (csr !== undefined) metrics.csr = round(csr, 2);
      const isr = firstNum(r[6]); if (isr !== undefined) metrics.isr = round(isr, 2);
      const rec = firstNum(r[7]); if (rec !== undefined) metrics.rec = round(rec, 2);
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: round(rob, 2),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`evolif: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
