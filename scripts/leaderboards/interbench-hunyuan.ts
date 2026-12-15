import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.23429";

const CAT_KEYS: Record<string, string> = {
  "Environmental Interactions": "environmental",
  "Actor Actions": "actor",
  "Entity & Object Appearances": "entity",
};

export default {
  benchmark: "interbench-hunyuan",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from InterBench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 5.`,
  headline: "InterBench unweighted mean overall score across Environmental Interactions, Actor Actions, and Entity & Object Appearances from Table 5 using the paper's Overall = (5 * Trigger + Align + Fluency + Scope + EndState + Physics) / 6 formula, with category scores in parts and six dimension averages in stats.",
  parts: {
    environmental: "Environmental Interactions",
    actor: "Actor Actions",
    entity: "Entity & Object Appearances",
  },
  stats: {
    trigger: { name: "Trigger", unit: "score", better: "higher" },
    align: { name: "Align", unit: "score", better: "higher" },
    fluency: { name: "Fluency", unit: "score", better: "higher" },
    scope: { name: "Scope", unit: "score", better: "higher" },
    endState: { name: "EndState", unit: "score", better: "higher" },
    physics: { name: "Physics", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /InterBench protocol/i.test(x.caption));
    if (!t) throw new Error("interbench-hunyuan: Table 5 not found");

    interface Acc {
      cats: Record<string, number>;
      trigger: number[];
      align: number[];
      fluency: number[];
      scope: number[];
      endState: number[];
      physics: number[];
    }
    const byModel = new Map<string, Acc>();
    let curCat = "";
    for (const r of t.rows.slice(1)) {
      const c0 = (r[0] ?? "").trim();
      if (c0) curCat = c0;
      const catKey = CAT_KEYS[curCat];
      const raw = (r[1] ?? "").trim();
      if (!catKey || !raw || isRefRow(raw)) continue;
      const trig = firstNum(r[2]);
      const align = firstNum(r[3]);
      const flu = firstNum(r[4]);
      const scope = firstNum(r[5]);
      const end = firstNum(r[6]);
      const phys = firstNum(r[7]);
      if (trig === undefined || align === undefined || flu === undefined || scope === undefined || end === undefined || phys === undefined) continue;
      const overall = (5 * trig + align + flu + scope + end + phys) / 6;
      const acc = byModel.get(raw) ?? { cats: {}, trigger: [], align: [], fluency: [], scope: [], endState: [], physics: [] };
      acc.cats[catKey] = round(overall, 3);
      acc.trigger.push(trig);
      acc.align.push(align);
      acc.fluency.push(flu);
      acc.scope.push(scope);
      acc.endState.push(end);
      acc.physics.push(phys);
      byModel.set(raw, acc);
    }

    const avg = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length, 3);
    const rows: LeaderboardRow[] = [];
    for (const [raw, acc] of byModel.entries()) {
      const catVals = Object.values(acc.cats);
      if (catVals.length < 3) continue;
      rows.push({
        model: guardSnapshot(raw),
        score: avg(catVals),
        metrics: {
          ...acc.cats,
          trigger: avg(acc.trigger),
          align: avg(acc.align),
          fluency: avg(acc.fluency),
          scope: avg(acc.scope),
          endState: avg(acc.endState),
          physics: avg(acc.physics),
        },
      });
    }

    if (rows.length < 4) throw new Error(`interbench-hunyuan: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
