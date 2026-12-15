import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.02024";

export default {
  benchmark: "mmr-life",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MMR-Life (arXiv:${ARXIV}) HTML Tables 3 and 6.`,
  headline: "MMR-Life overall accuracy (%) across seven multimodal real-world reasoning types (Abductive, Analogical, Causal, Deductive, Inductive, Spatial, Temporal) from Table 6.",
  parts: {
    abd: "Abductive",
    ana: "Analogical",
    cau: "Causal",
    ded: "Deductive",
    ind: "Inductive",
    spa: "Spatial",
    tem: "Temporal",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 6\b/i.test(x.caption) && /MMR-Life/i.test(x.caption));
    if (!t) throw new Error("mmr-life: Table 6 not found");
    const comparison = tables.find((x) => /^Table 3\b/i.test(x.caption) && /MMR-Life/i.test(x.caption));
    if (!comparison) throw new Error("mmr-life: Table 3 not found");
    // Table 3 uses periods in the two InternVL3.5 names. Require the entire eight-score vector too.
    const labels: Record<string, string> = {
      "InternVL3.5-30B-A3B": "InternVL3_5-30B-A3B",
      "InternVL3.5-8B": "InternVL3_5-8B",
      "Claude-Sonnet-4": "claude-sonnet-4-thinking",
    };
    const references = new Map<string, { open: boolean; scores: string[] }>();
    let status: boolean | undefined;
    for (const [name, ...cells] of comparison.rows) {
      if (/^Open-source & (No )?Thinking$/.test(name)) status = true;
      else if (/^Closed-source & (No )?Thinking$/.test(name)) status = false;
      else if (status !== undefined && cells.length === 8) {
        const label = (labels[name] ?? name).toLowerCase();
        if (references.has(label)) throw new Error("MMR-Life duplicate source label " + name);
        references.set(label, { open: status, scores: cells });
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[8]);
      if (avg === undefined) continue;
      let model = raw.replace(/^InternVL3_5-/i, "InternVL3.5-");
      let setting: string | undefined;
      if (/^gpt-4o$/i.test(raw)) model = "GPT-4o (Nov 2024)";
      else if (/^gpt-4o-mini$/i.test(raw)) model = "GPT-4o mini";
      else if (/^claude-sonnet-4-thinking$/i.test(raw)) { model = "Claude Sonnet 4"; setting = "thinking"; }
      else model = guardSnapshot(model);
      const metrics: Record<string, number> = {};
      const keys = ["abd", "ana", "cau", "ded", "ind", "spa", "tem"];
      keys.forEach((k, i) => { const v = firstNum(r[i + 1]); if (v !== undefined) metrics[k] = round(v, 2); });
      const reference = references.get(raw.toLowerCase());
      references.delete(raw.toLowerCase());
      if (reference && !reference.scores.every((cell, i) => cell === r[i + 1])) throw new Error('MMR-Life group mismatch for ' + raw);
      rows.push({ model, score: round(avg, 2), ...(reference ? { open: reference.open } : {}), ...(setting ? { setting } : {}), metrics });
    }
    if (references.size) throw new Error("MMR-Life unmatched model in Table 3");
    if (rows.length < 30) throw new Error(`mmr-life: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
