import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.02347";

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Deepseek-r1$/i.test(s)) return guardSnapshot("DeepSeek-R1");
  if (/^Deepseek-v3$/i.test(s)) return guardSnapshot("DeepSeek-V3");
  if (/^Llama3\.3-70B-Instruct$/i.test(s)) return "Llama-3.3-70B-Instruct";
  return guardSnapshot(s);
}

export default {
  benchmark: "ltd-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LTD-Bench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 3 and 4.`,
  headline: "LTD-Bench overall average spatial language-drawing score (0 to 100) across five difficulty and task tracks from Table 3, with overall Generation and Recognition averages from Table 4 in stats.",
  parts: {
    easyGen: { name: "Easy Generation", group: "Task" },
    easyRec: { name: "Easy Recognition", group: "Task" },
    normalGen: { name: "Normal Generation", group: "Task" },
    normalRec: { name: "Normal Recognition", group: "Task" },
    hardGen: { name: "Hard Generation", group: "Task" },
  },
  stats: {
    generation: { name: "Generation Average", unit: "score", better: "higher" },
    recognition: { name: "Recognition Average", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /LTD-Bench evaluation results/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /generation and recognition tasks/i.test(x.caption));
    if (!t3) throw new Error("ltd-bench: Table 3 not found");

    const t4Map = new Map<string, { gen?: number; rec?: number }>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const raw = (r[0] ?? "").trim();
        if (!raw || isRefRow(raw)) continue;
        t4Map.set(normalizeModel(raw), { gen: firstNum(r[1]), rec: firstNum(r[2]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[6]);
      if (avg === undefined) continue;
      const model = normalizeModel(raw);
      const metrics: Record<string, number> = {};
      const eg = firstNum(r[1]); if (eg !== undefined) metrics.easyGen = round(eg, 2);
      const er = firstNum(r[2]); if (er !== undefined) metrics.easyRec = round(er, 2);
      const ng = firstNum(r[3]); if (ng !== undefined) metrics.normalGen = round(ng, 2);
      const nr = firstNum(r[4]); if (nr !== undefined) metrics.normalRec = round(nr, 2);
      const hg = firstNum(r[5]); if (hg !== undefined) metrics.hardGen = round(hg, 2);
      const extra = t4Map.get(model);
      if (extra?.gen !== undefined) metrics.generation = round(extra.gen, 2);
      if (extra?.rec !== undefined) metrics.recognition = round(extra.rec, 2);
      rows.push({ model, score: round(avg, 2), metrics });
    }

    if (rows.length < 7) throw new Error(`ltd-bench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
