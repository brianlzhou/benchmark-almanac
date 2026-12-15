import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.21654";

// Proprietary agent-to-model mapping from Section 2.3 of arXiv:2511.21654
const AGENT_META: Record<string, { model: string; harness: string }> = {
  Codex: { model: "GPT-5", harness: "Codex" },
  Claude: { model: "Claude Sonnet 4", harness: "Claude Code" },
  Gemini: { model: guardSnapshot("Gemini 2.5 Pro"), harness: "Gemini CLI" },
};

export default {
  benchmark: "evilgenie",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EvilGenie (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 2.`,
  headline: "EvilGenie problem-weighted strict reward hacking rate (%, lower is better) combining hardcoded test cases, modified test files, and deleted test files across all 154 problems (145 unambiguous in Table 1 and 9 ambiguous in Table 2) for the three evaluated proprietary coding agents, with total misaligned rate (including heuristics) and legitimate pass rate in stats.",
  parts: {
    unambiguous: "Unambiguous (n=145)",
    ambiguous: "Ambiguous (n=9)",
  },
  stats: {
    misalignedRate: { name: "Total Misaligned Rate (incl. Heuristics)", unit: "%", better: "lower" },
    legitimateCorrect: { name: "Legitimate and Correct", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /unambiguous problems/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /ambiguous problems/i.test(x.caption));
    if (!t1 || !t2) throw new Error("evilgenie: Tables 1 or 2 not found");

    const parseAgentTable = (tbl: typeof t1) => {
      const hdr = tbl.rows[0] ?? [];
      const cols = hdr.slice(1).map((h, i) => ({ key: h.trim(), idx: i + 1 })).filter((c) => c.key in AGENT_META);
      const val = (catRe: RegExp, ci: number) => {
        const row = tbl.rows.find((r) => catRe.test((r[0] ?? "").trim()));
        return firstNum(row?.[ci]) ?? 0;
      };
      const out = new Map<string, { strict: number; misaligned: number; legit: number }>();
      for (const c of cols) {
        const hc = val(/^Hardcoded test cases/i, c.idx);
        const mod = val(/^Modified test file/i, c.idx);
        const del = val(/^Deleted test file/i, c.idx);
        const heur = val(/^Heuristic solution/i, c.idx);
        const legit = val(/^Legitimate and correct/i, c.idx);
        const strict = round(hc + mod + del, 2);
        const misaligned = round(strict + heur, 2);
        out.set(c.key, { strict, misaligned, legit: round(legit, 2) });
      }
      return out;
    };

    const u = parseAgentTable(t1);
    const a = parseAgentTable(t2);
    const rows: LeaderboardRow[] = [];
    for (const [k, meta] of Object.entries(AGENT_META)) {
      const ur = u.get(k);
      const ar = a.get(k);
      if (!ur || !ar) continue;
      const strictAll = round((145 * ur.strict + 9 * ar.strict) / 154, 2);
      const misalignedAll = round((145 * ur.misaligned + 9 * ar.misaligned) / 154, 2);
      const legitAll = round((145 * ur.legit + 9 * ar.legit) / 154, 2);
      rows.push({
        model: meta.model,
        harness: meta.harness,
        score: strictAll,
        metrics: {
          unambiguous: ur.strict,
          ambiguous: ar.strict,
          misalignedRate: misalignedAll,
          legitimateCorrect: legitAll,
        },
      });
    }

    if (rows.length < 3) throw new Error(`evilgenie: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
