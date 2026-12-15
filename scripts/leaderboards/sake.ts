import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2606.29520";
const ALIAS: Record<string, string> = {
  "Grok 4.2": "Grok 4.20",
  "Qwen 3 235B A22B": "Qwen3-235B-A22B",
  "Deepseek v3.2": "DeepSeek-V3.2",
};

export default {
  benchmark: "sake",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Zero-shot and five-shot accuracy (%) across 2,154 software architecture questions from Table 2 and category breakdowns from Tables 3 and 4 of SAKE (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Multiple-choice accuracy (%) across 2,154 software architecture questions",
  parts: {
    cp: { name: "Creational Patterns" },
    spa: { name: "Structural Patterns" },
    bp: { name: "Behavioral Patterns" },
    qa: { name: "Quality Attributes" },
    aso: { name: "Architectural Styles" },
    spr: { name: "System Principles" },
    qc: { name: "Quality Constraints" },
    ast: { name: "Architectural Tactics" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t2 = findTable(tables, /^Table\s+2\b/i);
    const t3 = findTable(tables, /^Table\s+3\b/i);
    const t4 = findTable(tables, /^Table\s+4\b/i);
    const keys = ["cp", "spa", "bp", "qa", "aso", "spr", "qc", "ast"];
    const parseParts = (t: { rows: string[][] }) => {
      const map = new Map<string, Record<string, number>>();
      for (const r of t.rows.slice(1)) {
        const m = cleanModel(r[0]);
        if (!m || /^Mean$/i.test(m)) continue;
        const rec: Record<string, number> = {};
        keys.forEach((k, i) => {
          const v = firstNum(r[i + 1]);
          if (v != null) rec[k] = v;
        });
        map.set(m, rec);
      }
      return map;
    };
    const zsParts = parseParts(t3);
    const fsParts = parseParts(t4);
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      const zs = firstNum(r[1]);
      const fs = firstNum(r[2]);
      if (!raw) continue;
      const model = ALIAS[raw] ?? raw;
      if (zs != null) rows.push({ model, setting: "zero-shot", score: zs, metrics: zsParts.get(raw) ?? {} });
      if (fs != null) rows.push({ model, setting: "5-shot", score: fs, metrics: fsParts.get(raw) ?? {} });
    }
    return rows;
  },
} satisfies Leaderboard;
