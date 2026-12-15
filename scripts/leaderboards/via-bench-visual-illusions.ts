import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.01816";

export default {
  benchmark: "via-bench-visual-illusions",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VIA-Bench (arXiv:${ARXIV}) HTML Tables 1 and 5.`,
  headline: "VIA-Bench overall visual illusion perception accuracy (%) across six illusion categories from Table 1.",
  stats: Object.fromEntries([1, 2, 3, 4, 5].flatMap(run =>
    ['Match', 'Judge'].map(method => [
      'color' + method + 'Run' + run,
      { name: 'Color illusions ' + method + ' accuracy, run ' + run, unit: '%', better: 'higher' },
    ]))),
  parts: {
    colorMatch: { name: 'Color illusions (pattern match)', group: 'Color illusions', unit: '%', better: 'higher' },
    colorJudge: { name: 'Color illusions (judge)', group: 'Color illusions', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /VIA-Bench/i.test(x.caption));
    if (!t) throw new Error("via-bench-visual-illusions: Table 1 not found");
    const runs = tables.find(t => /^Table 5\s*:/.test(t.caption) && t.rows[0][3] === 'CI');
    if (!runs || runs.rows[1].slice(3, 5).join('|') !== 'Match|Judge' || !t.caption.includes('Each model is run 5 times')) {
      throw new Error('VIA-Bench trial reporting changed');
    }
    const individual = new Map<string, Record<string, number>>();
    let current: Record<string, number> | undefined;
    for (const r of runs.rows.slice(2)) {
      if (!r[1]) {
        current = {};
        individual.set(r[0] === 'Openai o3' ? 'OpenAI o3' : r[0], current);
        continue;
      }
      if (!current || !/^[1-5]$/.test(r[0])) throw new Error('VIA-Bench run labels changed');
      for (const [index, metric] of ['colorMatchRun', 'colorJudgeRun'].entries()) {
        const cell = r[index + 3];
        // Table 5 prints "37,31" for one judge result. Leave that cell unresolved.
        if (/^\d+(?:\.\d+)?$/.test(cell)) current[metric + r[0]] = Number(cell);
      }
    }
    const rows: LeaderboardRow[] = [];
    let inBlind = false;
    let open: boolean | undefined;
    if (t.rows[0]?.[5] !== 'CI' || t.rows[1]?.slice(5, 7).join('|') !== 'Match|Judge') throw new Error('VIA-Bench color columns changed');
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw) continue;
      if (raw === 'Open-source Models') open = true;
      if (raw === 'Proprietary Systems') open = false;
      if (raw === 'Reasoning-enhanced Models') open = undefined;
      if (/^Blind Evaluation$/i.test(raw)) { inBlind = true; continue; }
      if (/^(?:Proprietary Systems|Open-source Models|Reasoning-enhanced Models)$/i.test(raw)) { inBlind = false; continue; }
      if (/^Human Evaluation$/i.test(raw)) break;
      if (inBlind || isRefRow(raw)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/\(w\/o thinking\)/i.test(raw)) { model = raw.replace(/\s*\(w\/o thinking\)/i, "").trim(); setting = "non-thinking"; }
      else if (/\(w\/ thinking\)/i.test(raw)) { model = raw.replace(/\s*\(w\/ thinking\)/i, "").trim(); setting = "thinking"; }
      if (/^Claude-3\.5-sonnet-20241022$/i.test(model)) model = "Claude 3.5 Sonnet (October 2024)";
      else if (/^ChatGPT-4o-latest$/i.test(model)) model = "ChatGPT-4o-latest (snapshot unspecified)";
      else if (/^GPT-5-chat-latest$/i.test(model)) model = "GPT-5-chat-latest (snapshot unspecified)";
      else if (/^Qwen-vl-max-latest$/i.test(model)) model = "Qwen-VL-Max-Latest (snapshot unspecified)";
      else model = guardSnapshot(model);
      const colorMatch = firstNum(r[5]);
      const colorJudge = firstNum(r[6]);
      if (colorMatch === undefined || colorJudge === undefined) throw new Error('Missing color accuracy for ' + raw);
      rows.push({ model, score: round(avg, 2), ...(setting ? { setting } : {}),
        ...(open !== undefined ? { open } : {}), trials: 5, metrics: { colorMatch, colorJudge, ...individual.get(raw) } });
    }
    if (rows.length < 20) throw new Error(`via-bench-visual-illusions: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
