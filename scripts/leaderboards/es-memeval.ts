import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.01885";

export default {
  benchmark: "es-memeval",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ES-MemEval (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "ES-MemEval overall QA F1 (%) across five long-horizon emotional-support memory capabilities under base context from Table 3, with BERTScore and RAG F1 in stats.",
  parts: {
    ie: "Information Extraction",
    tr: "Temporal Reasoning",
    cd: "Conflict Detection",
    abs: "Abstention",
    um: "User Modeling",
  },
  stats: {
    bertScore: { name: "Overall BERTScore", unit: "%", better: "higher" },
    ragF1: { name: "Overall F1 with RAG", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /ES-MemEval QA/i.test(x.caption));
    if (!t) throw new Error("es-memeval: Table 3 not found");
    const ragMap = new Map<string, number>();
    for (const r of t.rows.slice(2)) {
      const cat = (r[0] ?? "").trim();
      const raw = (r[1] ?? "").trim();
      const f1 = firstNum(r[7]);
      if (!/RAG/i.test(cat) || f1 === undefined) continue;
      const base = raw.replace(/\s*\+\s*RAG$/i, "").trim().toLowerCase();
      ragMap.set(base, round(f1, 1));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const cat = (r[0] ?? "").trim();
      const raw = (r[1] ?? "").trim();
      if (/RAG/i.test(cat) || !raw || isRefRow(raw)) continue;
      const f1 = firstNum(r[7]);
      if (f1 === undefined) continue;
      const clean = raw.replace(/\(\d+K\)$/i, "").trim();
      let model = clean;
      if (/^Mistral-(?:8B|24B)$/i.test(clean)) model = `${clean} (version unspecified)`;
      const metrics: Record<string, number> = {};
      const keys = ["ie", "tr", "cd", "abs", "um"];
      keys.forEach((k, i) => { const v = firstNum(r[i + 2]); if (v !== undefined) metrics[k] = round(v, 1); });
      const bs = firstNum(r[13]); if (bs !== undefined) metrics.bertScore = round(bs, 1);
      const rk = clean.toLowerCase().replace(/-turbo$/i, "");
      const rag = ragMap.get(clean.toLowerCase()) ?? ragMap.get(rk);
      if (rag !== undefined) metrics.ragF1 = rag;
      rows.push({ model: guardSnapshot(model), score: round(f1, 1), metrics });
    }
    if (rows.length < 5) throw new Error(`es-memeval: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
