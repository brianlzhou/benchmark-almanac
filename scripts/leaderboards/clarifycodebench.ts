import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.00711";

export default {
  benchmark: "clarifycodebench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Interactive ambiguous-requirement code generation pass@1 (%) from Table 3 and turn statistics from Table 4 of ClarifyCodeBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Ambiguous-requirement pass@1 (%) after interactive clarification dialogue",
  stats: {
    pass1Full: { name: "Full-Spec pass@1", unit: "%" },
    tkqr: { name: "Turn-Discounted Key Question Rate", unit: "%" },
    ora: { name: "Optimal Round Adherence", unit: "%" },
    turns: { name: "Avg Clarification Turns", unit: "count" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t3 = findTable(tables, /^Table\s+3\b/i);
    const t4 = findTable(tables, /^Table\s+4\b/i);
    const turnMap = new Map<string, number>();
    let sec4 = "no-thinking";
    for (const r of t4.rows.slice(1)) {
      const m = cleanModel(r[0]);
      if (/^No-thinking$/i.test(m)) { sec4 = "no-thinking"; continue; }
      if (/^Thinking$/i.test(m)) { sec4 = "thinking"; continue; }
      const t = firstNum(r[1]);
      if (m && t != null) turnMap.set(`${m}||${sec4}`, t);
    }
    const rows: LeaderboardRow[] = [];
    let sec = "no-thinking";
    for (const r of t3.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      if (/^No-thinking$/i.test(raw)) { sec = "no-thinking"; continue; }
      if (/^Thinking$/i.test(raw)) { sec = "thinking"; continue; }
      const score = firstNum(r[3]);
      if (!raw || score == null) continue;
      const metrics: Record<string, number> = {};
      const tkqr = firstNum(r[1]);
      const ora = firstNum(r[2]);
      const full = firstNum(r[4]);
      const turns = turnMap.get(`${raw}||${sec}`);
      if (full != null) metrics.pass1Full = full;
      if (tkqr != null) metrics.tkqr = round2(tkqr * 100);
      if (ora != null) metrics.ora = round2(ora * 100);
      if (turns !== undefined) metrics.turns = turns;
      rows.push({ model: guardSnapshot(raw), setting: sec, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
