import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.04071";

export default {
  benchmark: "mteb-pt",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Unweighted 4-family mean Portuguese embedding score (%) from Table 3 of MTEB-PT (arXiv:${ARXIV}), excluding benchmark fine-tuned MRL checkpoints.`,
  static: "paper",
  headline: "Mean Portuguese embedding score (%) across STS, Classification, Retrieval, and Reranking",
  parts: {
    sts: { name: "STS" },
    classification: { name: "Classification" },
    retrieval: { name: "Retrieval" },
    reranking: { name: "Reranking" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+3\b/i);
    const rows: LeaderboardRow[] = [];
    let inFinetuned = false;
    for (const r of table.rows.slice(1)) {
      const model = cleanModel(r[0]);
      if (/^Fine-tuned/i.test(model)) {
        inFinetuned = true;
        continue;
      }
      if (inFinetuned) continue;
      const sts = firstNum(r[1]);
      const cls = firstNum(r[2]);
      const ret = firstNum(r[3]);
      const rer = firstNum(r[4]);
      if (!model || sts == null || cls == null || ret == null || rer == null) continue;
      const score = round2((sts + cls + ret + rer) / 4);
      rows.push({
        model,
        score,
        metrics: { sts, classification: cls, retrieval: ret, reranking: rer },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
