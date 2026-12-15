import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.20209';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^Gemini-2\.5[- ]Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Gemini-2\.5[- ](?:Flash|Flush)$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Claude-3\.7[- ]Sonnet$/i.test(s)) return 'Claude 3.7 Sonnet';
  if (/^QwenVL-2\.5\s*\((\d+B)\)$/i.test(s)) return s.replace(/^QwenVL-2\.5\s*\((\d+B)\)$/i, 'Qwen2.5-VL-$1-Instruct');
  if (/^InternVL-3\s*\((\d+B)\)$/i.test(s)) return s.replace(/^InternVL-3\s*\((\d+B)\)$/i, 'InternVL3-$1');
  if (/^DeepSeekVL-2$/i.test(s)) return 'DeepSeek-VL2';
  return guardSnapshot(s);
}

function parseTaskTable(rows: string[][]) {
  const byModel = new Map<string, { l1?: number; l2?: number; l3?: number }>();
  for (const r of rows) {
    if (r.length < 14) continue;
    const raw = cleanText(r[0] || '');
    const lvl = cleanText(r[1] || '');
    if (!raw || /^(Methods?|Human|Random|Closed-Source|Open-Source)/i.test(raw)) continue;
    if (lvl !== '1' && lvl !== '2' && lvl !== '3') continue;
    const vals: number[] = [];
    for (let c = 2; c < 14; c++) {
      const v = num(r[c] || '');
      if (v != null) vals.push(v * 100);
    }
    if (vals.length !== 12) continue;
    const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 12) * 100) / 100;
    const model = normModel(raw);
    const cur = byModel.get(model) ?? {};
    if (lvl === '1') cur.l1 = mean;
    else if (lvl === '2') cur.l2 = mean;
    else if (lvl === '3') cur.l3 = mean;
    byModel.set(model, cur);
  }
  return byModel;
}

const board: Leaderboard = {
  benchmark: 'kidgym',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Zero-shot, CoT, ICL, and cognitive capability evaluation across 12 tasks and 3 difficulty levels (Tables 2, 6, 7, and 8) in KidGym (arXiv:2603.20209, CC BY 4.0).',
  headline: 'Mean success rate (%) across all 12 randomized 2D grid-based reasoning tasks and three difficulty levels (36 task-level configurations, 100 rounds each).',
  parts: {
    level1: { name: 'Level 1', unit: '%', better: 'higher', note: 'Mean success rate (%) across 12 KidGym tasks at difficulty Level 1 (Tables 2, 7, 8).' },
    level2: { name: 'Level 2', unit: '%', better: 'higher', note: 'Mean success rate (%) across 12 KidGym tasks at difficulty Level 2 (Tables 2, 7, 8).' },
    level3: { name: 'Level 3', unit: '%', better: 'higher', note: 'Mean success rate (%) across 12 KidGym tasks at difficulty Level 3 (Tables 2, 7, 8).' },
    execution: { name: 'Execution', unit: '%', better: 'higher', note: 'Execution capability score (Table 6, zero-shot).' },
    memory: { name: 'Memory', unit: '%', better: 'higher', note: 'Memory capability score (Table 6, zero-shot).' },
    learning: { name: 'Learning', unit: '%', better: 'higher', note: 'Learning capability score (Table 6, zero-shot).' },
    planning: { name: 'Planning', unit: '%', better: 'higher', note: 'Planning capability score (Table 6, zero-shot).' },
    perceptionReasoning: { name: 'Perception Reasoning', unit: '%', better: 'higher', note: 'Perception Reasoning capability score (Table 6, zero-shot).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Zero-shot performance comparison of MLLMs across 12 KidGym tasks/i);
    const t6 = findTable(html, /Table\s+6\s*:.*Comparison of MLLM.*capability scores/i);
    const t7 = findTable(html, /Table\s+7\s*:.*12 KidGym tasks in CoT/i);
    const t8 = findTable(html, /Table\s+8\s*:.*12 KidGym tasks in ICL/i);

    const caps = new Map<string, Record<string, number>>();
    for (const r of t6.rows) {
      if (r.length < 6) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^(Average|Human|Closed-Source|Open-Source)/i.test(raw)) continue;
      const ex = num(r[1]), mem = num(r[2]), lrn = num(r[3]), pln = num(r[4]), pr = num(r[5]);
      if (ex == null || mem == null || lrn == null || pln == null || pr == null) continue;
      caps.set(normModel(raw), { execution: ex, memory: mem, learning: lrn, planning: pln, perceptionReasoning: pr });
    }

    const entries: LeaderboardRow[] = [];
    const emit = (map: Map<string, { l1?: number; l2?: number; l3?: number }>, setting: string, withCaps: boolean) => {
      for (const [model, d] of map) {
        if (d.l1 == null || d.l2 == null || d.l3 == null) continue;
        const overall = Math.round(((d.l1 + d.l2 + d.l3) / 3) * 100) / 100;
        const metrics: Record<string, number> = { level1: d.l1, level2: d.l2, level3: d.l3 };
        if (withCaps) {
          const c = caps.get(model);
          if (c) Object.assign(metrics, c);
        }
        entries.push({ model, setting, score: overall, metrics });
      }
    };

    emit(parseTaskTable(t2.rows), 'zero-shot', true);
    emit(parseTaskTable(t7.rows), 'cot', false);
    emit(parseTaskTable(t8.rows), 'icl', false);
    return entries;
  },
};

export default board;
