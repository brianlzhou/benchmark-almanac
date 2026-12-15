import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.00288";

export default {
  benchmark: "timeblind",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TimeBlind (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "TimeBlind instance-level spatio-temporal video reasoning accuracy (I-Acc %) at 1 FPS uniform sampling from Table 2, with Q-Acc, V-Acc, and Acc in stats.",
  stats: {
    qAcc: { name: "Q-Acc", unit: "%", better: "higher" },
    vAcc: { name: "V-Acc", unit: "%", better: "higher" },
    acc: { name: "Acc", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /TimeBlind/i.test(x.caption));
    if (!t) throw new Error("timeblind: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const fam = (r[0] ?? "").trim();
      const size = (r[1] ?? "").trim();
      if (!fam || isRefRow(fam) || /Models$|Model Size|Human/i.test(fam)) continue;
      const iacc = firstNum(r[5]);
      if (iacc === undefined) continue;
      let model = fam;
      if (/^Qwen3-VL$/i.test(fam) && size === "235B") model = "Qwen3-VL-235B-A22B";
      else if (/^InternVL\s+3\.5$/i.test(fam)) model = `InternVL3.5-${size}`;
      else if (/^Qwen3-VL\s+Plus$/i.test(fam)) model = "Qwen3-VL-Plus";
      else if (size && size !== "-" && !/^unknown$/i.test(size) && !fam.includes(size)) model = `${fam}-${size}`;
      const metrics: Record<string, number> = {};
      const qa = firstNum(r[2]); if (qa !== undefined) metrics.qAcc = round(qa, 1);
      const va = firstNum(r[3]); if (va !== undefined) metrics.vAcc = round(va, 1);
      const ac = firstNum(r[4]); if (ac !== undefined) metrics.acc = round(ac, 1);
      rows.push({ model: guardSnapshot(model), score: round(iacc, 1), metrics });
    }
    if (rows.length < 20) throw new Error(`timeblind: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
