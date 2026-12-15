import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.23452";

export default {
  benchmark: "citeaudit",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CiteAudit (arXiv:${ARXIV}) HTML Table 4.`,
  headline: "CiteAudit citation verification F1 (%) on the real-world test set from Table 4 (reported proportions scaled to percent), with accuracy, precision, and recall in stats.",
  stats: {
    priceIn: { name: "Input price", unit: "usd-per-mtok", better: "lower", note: "The authors estimate GPTZero token pricing from its per-word rate." },
    priceOut: { name: "Output price", unit: "usd-per-mtok", better: "lower", note: "The authors report an estimate for GPTZero." },
    timePerTenRefs: { name: "Time per 10 references (unit unspecified)", better: "lower", note: "Table 4 gives the average batch time without naming a time unit." },
    accuracy: { name: "Accuracy", unit: "%", better: "higher" },
    precision: { name: "Precision", unit: "%", better: "higher" },
    recall: { name: "Recall", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /real-world test set/i.test(x.caption));
    if (!t) throw new Error("citeaudit: Table 4 not found");
    if (t.rows[1]?.slice(1, 4).join('|') !== '/10 refs|In|Out') throw new Error('citeaudit: time or price columns changed');
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const f1 = firstNum(r[11]);
      if (f1 === undefined) continue;
      const model = /^Our Model$/i.test(raw) ? "CiteAudit (Ours)" : guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const time = firstNum(r[1]); if (time !== undefined) metrics.timePerTenRefs = time;
      const input = firstNum(r[2]); if (input !== undefined) metrics.priceIn = input;
      const output = firstNum(r[3]); if (output !== undefined) metrics.priceOut = output;
      const acc = firstNum(r[8]); if (acc !== undefined) metrics.accuracy = toPct(acc);
      const pre = firstNum(r[9]); if (pre !== undefined) metrics.precision = toPct(pre);
      const rec = firstNum(r[10]); if (rec !== undefined) metrics.recall = toPct(rec);
      rows.push({ model, score: toPct(f1), metrics });
    }
    if (rows.length < 7) throw new Error(`citeaudit: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
