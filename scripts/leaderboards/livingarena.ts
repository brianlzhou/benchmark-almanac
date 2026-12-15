import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.24780";

export default {
  benchmark: "livingarena",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Answerer Accuracy (%) alongside Joint Elo and questioner metrics from Tables 2 and 5 of LivingArena (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Answerer Accuracy (%) on peer-posed admitted questions in LivingArena",
  stats: {
    sameDomainHits: { name: "Same-domain hits after failure", unit: "count", note: "Table 5 counts regular-round questions after the first answer failure in that domain." },
    sameDomainQuestions: { name: "Same-domain questions after failure", unit: "count" },
    jointElo: { name: "Joint Elo", unit: "elo" },
    questionerNetUtility: { name: "Questioner Net Utility", unit: "score" },
    hitRate: { name: "Questioner Hit Rate", unit: "%" },
    rejectedRate: { name: "Questioner Rejected Rate", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const table = findTable(tables, /^Table\s+2\b/i);
    const followUp = findTable(tables, /^Table\s+5\b/i);
    if (followUp.rows[0]?.join('|') !== 'Model|Hits|Questions|Wilson 95% CI') throw new Error('livingarena: Table 5 changed');
    const followUps = new Map(followUp.rows.slice(1).map(r => [r[0], r]));
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const model = cleanModel(r[0]);
      const acc = firstNum(r[6]);
      if (!model || acc == null) continue;
      const metrics: Record<string, number> = {};
      const follow = followUps.get(r[0]);
      const ci = follow?.[3]?.match(/^\[(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]$/);
      if (follow && ci) {
        metrics.sameDomainHits = Number(follow[1]);
        metrics.sameDomainQuestions = Number(follow[2]);
        // Table 5 reports Wilson bounds on the conditional hit proportion, in [0,1].
        metrics.sameDomainHitProportionLow = Number(ci[1]);
        metrics.sameDomainHitProportionHigh = Number(ci[2]);
      }
      const util = firstNum(r[2]);
      const hit = firstNum(r[3]);
      const rej = firstNum(r[4]);
      const elo = firstNum(r[8]);
      if (elo != null) metrics.jointElo = elo;
      if (util != null) metrics.questionerNetUtility = util;
      if (hit != null) metrics.hitRate = hit;
      if (rej != null) metrics.rejectedRate = rej;
      rows.push({ model, score: acc, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
