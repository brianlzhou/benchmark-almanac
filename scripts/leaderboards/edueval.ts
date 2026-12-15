import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2512.00290";

// Model names reconciled with Section 4.2 and Table 11 (e.g., Yi-34B -> Yi-34B-Chat, Yi-6B -> Yi-6B-Chat)
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen-plus$/i.test(s)) return guardSnapshot("Qwen-Plus");
  if (/^GPT-4o$/i.test(s)) return guardSnapshot("GPT-4o");
  if (/^Yi-34B$/i.test(s)) return "Yi-34B-Chat";
  if (/^Yi-6B$/i.test(s)) return "Yi-6B-Chat";
  if (/^GLM4-9B-Chat$/i.test(s)) return "GLM-4-9B-Chat";
  if (/^DeepseekR1-32B$/i.test(s)) return "DeepSeek-R1-Distill-Qwen-32B";
  if (/^EduChat-sft-002-13b$/i.test(s)) return "EduChat-sft-002-13B";
  if (/^BaiChuan-13b$/i.test(s)) return "Baichuan-13B";
  return guardSnapshot(s);
}

const keyOf = (m: string) => m.toLowerCase().replace(/[^a-z0-9]/g, "");

function mean(vals: (number | undefined)[]): number | undefined {
  const xs = vals.filter((v): v is number => v !== undefined);
  return xs.length ? round(xs.reduce((a, b) => a + b, 0) / xs.length, 2) : undefined;
}

export default {
  benchmark: "edueval",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EduEval (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 through 5 (model list from Table 11).`,
  headline: "EduEval reported overall average score (%) across 23 higher-is-better cognitive tasks from Tables 3 (zero-shot) and 5 (few-shot), with six cognitive level averages in parts and Essay Scoring RMSE (task 3-5) in stats.",
  parts: {
    memory: "Memory",
    understanding: "Understanding",
    application: "Application (Tasks 3-1 to 3-4)",
    reasoning: "Reasoning",
    creativity: "Creativity",
    ethics: "Ethics",
  },
  stats: {
    essayRmse: { name: "Essay Scoring RMSE (Task 3-5)", unit: "score", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Zero-shot/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Zero-shot/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /Few-shot/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /Few-shot/i.test(x.caption));
    if (!t2 || !t3 || !t4 || !t5) throw new Error("edueval: expected Tables 2-5 not found");

    const roster = tables.find(t => /^Table 11: Models evaluated/.test(t.caption) && t.rows[0]?.[1] === "#Parameters");
    if (!roster) throw new Error("EduEval parameter table missing");
    const sizes = new Map<string, number>();
    for (const [label, value] of roster.rows.slice(1)) {
      const match = /^(\d+(?:\.\d+)?)B$/.exec(value);
      if (!match) continue; // Undisclosed API models.
      // Section 4.2 and Table 11 put Chinese first, unlike the two result tables.
      const name = label === "Chinese-LLaMA2-13B" ? "LLaMA2-Chinese-13B" : normalizeModel(label);
      if (sizes.has(name)) throw new Error("Duplicate EduEval size row");
      sizes.set(name, Number(match[1]));
    }
    const rows: LeaderboardRow[] = [];
    const pairs: [typeof t2, typeof t3, string][] = [
      [t2, t3, "zero-shot"],
      [t4, t5, "few-shot"],
    ];

    for (const [ta, tb, setting] of pairs) {
      const aByKey = new Map<string, string[]>();
      for (const r of ta.rows.slice(2)) {
        const raw = (r[0] ?? "").trim();
        if (!raw || isRefRow(raw)) continue;
        aByKey.set(keyOf(normalizeModel(raw)), r);
      }
      for (const r of tb.rows.slice(2)) {
        const raw = (r[0] ?? "").trim();
        if (!raw || isRefRow(raw)) continue;
        const avg = firstNum(r[12]);
        if (avg === undefined) continue;
        const model = normalizeModel(raw);
        const ra = aByKey.get(keyOf(model));
        const metrics: Record<string, number> = {};
        if (ra) {
          const mem = mean([firstNum(ra[1]), firstNum(ra[2]), firstNum(ra[3])]);
          const und = mean([firstNum(ra[4]), firstNum(ra[5]), firstNum(ra[6]), firstNum(ra[7]), firstNum(ra[8])]);
          const app = mean([firstNum(ra[9]), firstNum(ra[10]), firstNum(ra[11]), firstNum(ra[12])]);
          const rmse = firstNum(ra[13]);
          if (mem !== undefined) metrics.memory = mem;
          if (und !== undefined) metrics.understanding = und;
          if (app !== undefined) metrics.application = app;
          if (rmse !== undefined) metrics.essayRmse = round(rmse, 3);
        }
        const reas = mean([firstNum(r[1]), firstNum(r[2]), firstNum(r[3]), firstNum(r[4])]);
        const crea = mean([firstNum(r[5]), firstNum(r[6]), firstNum(r[7])]);
        const eth = mean([firstNum(r[8]), firstNum(r[9]), firstNum(r[10]), firstNum(r[11])]);
        if (reas !== undefined) metrics.reasoning = reas;
        if (crea !== undefined) metrics.creativity = crea;
        if (eth !== undefined) metrics.ethics = eth;
        rows.push({ model, setting, score: round(avg, 2), metrics, ...(sizes.has(model) ? { params: sizes.get(model) } : {}) });
      }
    }

    if (rows.length < 28) throw new Error(`edueval: expected >=28 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
