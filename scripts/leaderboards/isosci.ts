import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.01431";
// Table 11 specifies exact API snapshots: openai/gpt-4o-mini-2024-07-18 and google/gemini-2.0-flash-001 (Feb 2025 GA).
const ALIAS: Record<string, string> = {
  "GPT-4o-mini": "gpt-4o-mini-2024-07-18",
  "Gemini 2.0 Flash": "Gemini 2.0 Flash (Feb 2025)",
  "Gemini Flash": "Gemini 2.0 Flash (Feb 2025)",
};

export default {
  benchmark: "isosci",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `IsoSci cross-domain scientific reasoning accuracy (%) from Table 5 and domain breakdowns from Table 9 of IsoSci (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "IsoSci accuracy (%) across isomorphic cross-domain science problem pairs",
  parts: {
    physics: { name: "Physics" },
    chemistry: { name: "Chemistry" },
    biology: { name: "Biology" },
    earthSci: { name: "Earth Science" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t5 = findTable(tables, /^Table\s+5\b/i);
    const t9 = findTable(tables, /^Table\s+9\b/i);
    const domMap = new Map<string, Record<string, number>>();
    let inIso = false;
    for (const r of t9.rows.slice(1)) {
      const c0 = cleanModel(r[0]);
      if (/^IsoSci\b/i.test(c0)) {
        inIso = true;
        continue;
      }
      if (/^(GPQA|MMLU|SciBench)/i.test(c0)) {
        inIso = false;
        continue;
      }
      if (!inIso) continue;
      const mode = cleanModel(r[1]);
      const model = ALIAS[c0] ?? c0;
      const metrics: Record<string, number> = {};
      const ph = firstNum(r[2]), ch = firstNum(r[3]), bi = firstNum(r[4]), ea = firstNum(r[5]);
      if (ph != null) metrics.physics = ph;
      if (ch != null) metrics.chemistry = ch;
      if (bi != null) metrics.biology = bi;
      if (ea != null) metrics.earthSci = ea;
      domMap.set(`${model}||${mode}`, metrics);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      const mode = cleanModel(r[1]);
      const score = firstNum(r[2]);
      if (!raw || score == null) continue;
      const model = ALIAS[raw] ?? raw;
      const setting = mode === "R" ? "reasoning" : "standard";
      const metrics = domMap.get(`${model}||${mode}`) ?? {};
      rows.push({ model, setting, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
