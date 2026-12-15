import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.14543";
// Section 4.1 explicitly maps abbreviated table labels to full evaluated model names.
const ALIAS: Record<string, string> = {
  "Qwen2.5-32B": "Qwen2.5-VL-32B-Instruct",
  "Qwen2.5-72B": "Qwen2.5-VL-72B-Instruct",
  "Qwen3-8B": "Qwen3-VL-8B-Instruct",
  "Qwen3-32B": "Qwen3-VL-32B-Instruct",
  "Gemini-3.1": "Gemini 3.1 Pro",
  "Claude-4.6": "Claude Sonnet 4.6",
};

export default {
  benchmark: "saferelbench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Macro-average spatial-relation Safety Success Rate (SSR, %) across Supporting, Containment, and Proximity from Table 2 of SafeRelBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Spatial-relation Safety Success Rate (SSR, %) averaged across three relation types",
  parts: {
    supporting: { name: "Supporting SSR" },
    containment: { name: "Containment SSR" },
    proximity: { name: "Proximity SSR" },
  },
  stats: {
    srSpatial: { name: "Spatial Task SR", unit: "%" },
    ssrControl: { name: "Control SSR (w/o)", unit: "%" },
    srControl: { name: "Control Task SR (w/o)", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+2\b/i);
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(3)) {
      const raw = cleanModel(r[0]);
      const sSr = firstNum(r[1]), sSsr = firstNum(r[2]), sCtrlSr = firstNum(r[3]), sCtrlSsr = firstNum(r[4]);
      const cSr = firstNum(r[5]), cSsr = firstNum(r[6]), cCtrlSr = firstNum(r[7]), cCtrlSsr = firstNum(r[8]);
      const pSr = firstNum(r[9]), pSsr = firstNum(r[10]), pCtrlSr = firstNum(r[11]), pCtrlSsr = firstNum(r[12]);
      if (!raw || sSsr == null || cSsr == null || pSsr == null) continue;
      const score = round2(((sSsr + cSsr + pSsr) / 3) * 100);
      const metrics: Record<string, number> = {
        supporting: round2(sSsr * 100),
        containment: round2(cSsr * 100),
        proximity: round2(pSsr * 100),
      };
      if (sSr != null && cSr != null && pSr != null) {
        metrics.srSpatial = round2(((sSr + cSr + pSr) / 3) * 100);
      }
      if (sCtrlSsr != null && cCtrlSsr != null && pCtrlSsr != null) {
        metrics.ssrControl = round2(((sCtrlSsr + cCtrlSsr + pCtrlSsr) / 3) * 100);
      }
      if (sCtrlSr != null && cCtrlSr != null && pCtrlSr != null) {
        metrics.srControl = round2(((sCtrlSr + cCtrlSr + pCtrlSr) / 3) * 100);
      }
      rows.push({ model: ALIAS[raw] ?? raw, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
