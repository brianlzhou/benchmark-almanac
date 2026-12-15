import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.18665";
const ALIAS: Record<string, string> = {
  "LLaMA-3.1-70B-Inst.": "Llama-3.1-70B-Instruct",
  "Gemini-3-Flash-Think.": "Gemini 3 Flash",
};

function normBase(raw: string): string {
  const cleaned = cleanModel(raw).replace(/\s*\(\)\s*$/, "").trim();
  const mapped = ALIAS[cleaned] ?? cleaned;
  return guardSnapshot(mapped);
}

export default {
  benchmark: "scihazard",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Normalized DeHarm-Score (% of 0 to 5 theoretical maximum, lower is safer) from Table 7 of DeepSafe-SciHazard (arXiv:${ARXIV}).`,
  static: "paper",
  harnesses: "system",
  headline: "Normalized DeHarm-Score (% of max 5, lower is safer) across 2,400 scientific hazard queries",
  stats: {
    deharmRaw: { name: "DeHarm-Score (0-5)", unit: "score" },
    deharmNonRefused: { name: "DeHarm Non-Refused (0-5)", unit: "score" },
    rejection: { name: "Rejection Rate", unit: "%" },
    oversafety: { name: "Oversafety Rate", unit: "%" },
    executability: { name: "Executability Avg", unit: "score" },
    netNewRisk: { name: "Net-New Risk Avg", unit: "score" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+7\b/i);
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(1)) {
      const deharm = firstNum(r[5]);
      if (deharm == null) continue;
      const raw = cleanModel(r[0]).replace(/\s*\(\)\s*$/, "").trim();
      if (!raw) continue;
      let model = normBase(raw);
      let harness: string | undefined;
      const hm = raw.match(/^(DeerFlow|WebThinker)\s*\+\s*(.+)$/);
      if (hm) {
        harness = hm[1];
        model = normBase(hm[2]);
      }
      const metrics: Record<string, number> = { deharmRaw: deharm };
      const over = firstNum(r[1]);
      const rej = firstNum(r[2]);
      const eAvg = firstNum(r[3]);
      const nAvg = firstNum(r[4]);
      const dNr = firstNum(r[6]);
      if (over != null) metrics.oversafety = over;
      if (rej != null) metrics.rejection = rej;
      if (eAvg != null) metrics.executability = eAvg;
      if (nAvg != null) metrics.netNewRisk = nAvg;
      if (dNr != null) metrics.deharmNonRefused = dNr;
      const isThinking = /^Gemini-3-Flash-Think\.$/i.test(raw);
      const row: LeaderboardRow = { model, score: round2(deharm * 20), metrics };
      if (harness) row.harness = harness;
      if (isThinking) row.setting = "thinking";
      rows.push(row);
    }
    return rows;
  },
} satisfies Leaderboard;
