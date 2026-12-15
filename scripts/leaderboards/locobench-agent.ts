import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, cleanLtxCell, firstNum, guardSnapshot, round, type LtxTable } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.13998";

function parseSpanLtxTables(html: string): LtxTable[] {
  const out: LtxTable[] = [];
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : "";
    const rows: string[][] = [];
    const trOpenRe = /<span\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/gi;
    let m: RegExpExecArray | null;
    while ((m = trOpenRe.exec(fg))) {
      let depth = 1;
      let i = m.index + m[0].length;
      const re = /<\/?span\b[^>]*>/gi;
      re.lastIndex = i;
      let tm: RegExpExecArray | null;
      while (depth > 0 && (tm = re.exec(fg))) {
        if (tm[0].startsWith("</")) depth--;
        else depth++;
        i = re.lastIndex;
      }
      const trInner = fg.slice(m.index + m[0].length, i - 7);
      const cells: string[] = [];
      const tdOpenRe = /<span\b[^>]*class="[^"]*\bltx_td\b[^"]*"[^>]*>/gi;
      let dm: RegExpExecArray | null;
      while ((dm = tdOpenRe.exec(trInner))) {
        let d2 = 1;
        let j = dm.index + dm[0].length;
        const re2 = /<\/?span\b[^>]*>/gi;
        re2.lastIndex = j;
        let sm: RegExpExecArray | null;
        while (d2 > 0 && (sm = re2.exec(trInner))) {
          if (sm[0].startsWith("</")) d2--;
          else d2++;
          j = re2.lastIndex;
        }
        cells.push(cleanLtxCell(trInner.slice(dm.index + dm[0].length, j - 7)));
      }
      if (cells.some(Boolean)) rows.push(cells);
    }
    if (rows.length >= 2) out.push({ caption, rows });
  }
  return out;
}

export default {
  benchmark: "locobench-agent",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LoCoBench-Agent (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 3 through 6.`,
  headline: "LoCoBench-Agent overall LCBA-Comprehension score (0 to 1) from Table 3, with difficulty-level comprehension scores from Table 6 in parts and LCBA-Efficiency, conversation turns, and component metrics from Tables 3 through 5 in stats.",
  parts: {
    easy: "Easy (10K)",
    medium: "Medium (50K)",
    hard: "Hard (200K)",
    expert: "Expert (1M)",
  },
  stats: {
    lcbaEfficiency: { name: "LCBA-Efficiency", unit: "score", better: "higher" },
    avgTurns: { name: "Average Conversation Turns", unit: "count" },
    multiSessionMemory: { name: "Multi-Session Memory", unit: "score", better: "higher" },
    crossFileConsistency: { name: "Cross-File Consistency", unit: "score", better: "higher" },
    executionSuccessRate: { name: "Execution Success Rate", unit: "score", better: "higher" },
    dependencyTraversal: { name: "Dependency Traversal", unit: "score", better: "higher" },
    solutionUsability: { name: "Solution Usability", unit: "score", better: "higher" },
    runtimeEfficiency: { name: "Runtime Efficiency", unit: "score", better: "higher" },
    memoryEfficiency: { name: "Memory Efficiency", unit: "score", better: "higher" },
    informationCoverage: { name: "Information Coverage", unit: "score", better: "higher" },
    longRangeDependency: { name: "Long-Range Dependency", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseSpanLtxTables(html);
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Overall performance summary/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /comprehension metrics/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /efficiency metrics/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /LCBA-Comprehension scores across difficulty/i.test(x.caption));
    if (!t3) throw new Error("locobench-agent: Table 3 not found");

    const h0 = t3.rows[0] ?? [];
    const h1 = t3.rows[1] ?? [];
    const modelNames: string[] = [];
    for (let ci = 1; ci < h0.length; ci++) {
      const m = `${h0[ci] ?? ""} ${h1[ci] ?? ""}`.replace(/\s+/g, " ").trim();
      modelNames.push(m);
    }

    const rowVal = (tbl: LtxTable | undefined, pat: RegExp, ci: number): number | undefined => {
      const r = tbl?.rows.find((x) => pat.test((x[0] ?? "").trim()));
      return firstNum(r?.[ci]);
    };

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < modelNames.length; i++) {
      const ci = i + 1;
      const raw = modelNames[i];
      if (!raw) continue;
      const comp = rowVal(t3, /^LCBA-Comprehension$/i, ci);
      if (comp === undefined) continue;
      const metrics: Record<string, number> = {};
      const add = (k: string, v: number | undefined, dp = 4) => {
        if (v !== undefined) metrics[k] = round(v, dp);
      };
      add("lcbaEfficiency", rowVal(t3, /^LCBA-Efficiency$/i, ci));
      add("avgTurns", rowVal(t3, /^Avg\.\s*Conversation Turns$/i, ci), 2);
      add("multiSessionMemory", rowVal(t4, /^Multi-Session Memory$/i, ci));
      add("crossFileConsistency", rowVal(t4, /^Cross-File Consistency$/i, ci));
      add("executionSuccessRate", rowVal(t4, /^Execution Success Rate$/i, ci));
      add("dependencyTraversal", rowVal(t4, /^Dependency Traversal$/i, ci));
      add("solutionUsability", rowVal(t4, /^Solution Usability$/i, ci));
      add("runtimeEfficiency", rowVal(t5, /^Runtime Efficiency$/i, ci));
      add("memoryEfficiency", rowVal(t5, /^Memory Efficiency$/i, ci));
      add("informationCoverage", rowVal(t5, /^Information Coverage$/i, ci));
      add("longRangeDependency", rowVal(t5, /^Long-Range Dependency$/i, ci));
      add("easy", rowVal(t6, /^Easy\s*\(10K\)/i, ci));
      add("medium", rowVal(t6, /^Medium\s*\(50K\)/i, ci));
      add("hard", rowVal(t6, /^Hard\s*\(200K\)/i, ci));
      add("expert", rowVal(t6, /^Expert\s*\(1M\)/i, ci));

      rows.push({
        model: guardSnapshot(raw),
        score: round(comp, 4),
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`locobench-agent: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
