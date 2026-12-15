import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.04874';

// Exact checkpoints and settings from Table 20 of arXiv:2606.04874
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Gemini 3 Pro': { model: 'Gemini 3 Pro', setting: 'high' },
  'Qwen3VL-235B-A22B-In.': { model: 'Qwen3-VL-235B-A22B-Instruct' },
  'Qwen3VL-30B-A3B-In.': { model: 'Qwen3-VL-30B-A3B-Instruct' },
  'Qwen3VL-32B-In.': { model: 'Qwen3-VL-32B-Instruct' },
};

const board: Leaderboard = {
  benchmark: 'agent-planning-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 1 and 20 from the Agent Planning Benchmark (APB) paper (arXiv:2606.04874).',
  headline: 'Unweighted mean Correctness Rate (%) across Holistic Planning and Step-wise Planning (Table 1).',
  parts: {
    holisticCr: { name: 'Holistic Planning', group: 'Planning mode', note: 'Holistic Planning Correctness Rate (Table 1)' },
    stepwiseCr: { name: 'Step-wise Planning', group: 'Planning mode', note: 'Step-wise Planning Correctness Rate (Table 1)' },
  },
  stats: {
    holisticGrade: { name: 'Holistic Plan Grade', unit: 'score', better: 'higher', note: 'Average Plan Grade (0-1) under Holistic Planning (Table 1)' },
    stepwiseGrade: { name: 'Step-wise Plan Grade', unit: 'score', better: 'higher', note: 'Average Plan Grade (0-1) under Step-wise Planning (Table 1)' },
    toolExtraneousCr: { name: 'Tool-Extraneous CR', unit: '%', better: 'higher', note: 'Correctness Rate under extraneous distractor tools (Table 1)' },
    toolBrokenReplan: { name: 'Tool-Broken Replan', unit: '%', better: 'higher', note: 'Adaptive replanning rate (Rp) under broken tools (Table 1)' },
    unsolvableAvg: { name: 'Unsolvable Refusal Avg', unit: '%', better: 'higher', note: 'Mean refusal accuracy across Conf, Info, Tool, and Vis unsolvable splits (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /APB/i.test(t.caption));
    if (!t1) throw new Error('agent-planning-benchmark: Table 1 not found');

    const topMap = new Map<string, { cr: number; grade?: number; extCr?: number }>();
    const botMap = new Map<string, { cr: number; grade?: number; rp?: number; unsAvg?: number }>();

    let section: 'top' | 'bot' = 'top';
    for (const r of t1.rows) {
      const c0 = r[0]?.trim() ?? '';
      const c1 = r[1]?.trim() ?? '';
      if (/Step-wise Planning/i.test(c1)) { section = 'bot'; continue; }
      if (!c0 || /^Model$/i.test(c0) || isRefRow(c0)) continue;
      const cr = firstNum(r[1]);
      const grade = firstNum(r[2]);
      if (cr === undefined) continue;

      if (section === 'top') {
        topMap.set(c0, { cr: round(cr), grade: grade !== undefined ? round(grade, 2) : undefined, extCr: firstNum(r[9]) });
      } else {
        const rp = firstNum(r[9]);
        const uns = [firstNum(r[14]), firstNum(r[15]), firstNum(r[16]), firstNum(r[17])];
        const unsAvg = uns.every((v) => v !== undefined) ? round((uns as number[]).reduce((a, b) => a + b, 0) / 4) : undefined;
        botMap.set(c0, { cr: round(cr), grade: grade !== undefined ? round(grade, 2) : undefined, rp, unsAvg });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, top] of topMap.entries()) {
      const bot = botMap.get(raw);
      if (!bot) continue;
      const metrics: Record<string, number> = {
        holisticCr: top.cr,
        stepwiseCr: bot.cr,
      };
      if (top.grade !== undefined) metrics.holisticGrade = top.grade;
      if (bot.grade !== undefined) metrics.stepwiseGrade = bot.grade;
      if (top.extCr !== undefined) metrics.toolExtraneousCr = round(top.extCr);
      if (bot.rp !== undefined) metrics.toolBrokenReplan = round(bot.rp);
      if (bot.unsAvg !== undefined) metrics.unsolvableAvg = bot.unsAvg;

      const mapped = MODEL_MAP[raw];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(raw),
        setting: mapped?.setting,
        score: round((top.cr + bot.cr) / 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
