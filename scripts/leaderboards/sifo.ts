// SIFo (arXiv:2406.19999, Table 2): Sequential Instruction Following benchmark across four tasks
// (Text Modification, Question Answering, Mathematics, Security Rules), reporting unweighted mean
// sample-level accuracy (Acc_S, %) with instruction-level accuracy and depth in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2406.19999';
const r2 = (v: number) => Math.round(v * 100) / 100;

// LaTeXML emits a phantom leading "0 " before each aligned decimal cell in Table 2 (e.g. "0 42.50").
function lastNum(s: string | undefined): number | undefined {
  const matches = (s ?? '').match(/-?\d+(?:\.\d+)?/g);
  return matches?.length ? Number(matches[matches.length - 1]) : undefined;
}

const TASKS: Record<string, 'textModification' | 'questionAnswering' | 'mathematics' | 'securityRules'> = {
  'Text Modification': 'textModification',
  'Question Answering': 'questionAnswering',
  'Mathematics': 'mathematics',
  'Security Rules': 'securityRules',
};

const board: Leaderboard = {
  benchmark: 'sifo',
  static: 'paper',
  url: 'https://arxiv.org/abs/2406.19999',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean sample-level accuracy (Acc_S, %) across Text Modification, Question Answering, Mathematics, and Security Rules from Table 2.',
  parts: {
    textModification: 'Text Modification',
    questionAnswering: 'Question Answering',
    mathematics: 'Mathematics',
    securityRules: 'Security Rules',
  },
  stats: {
    accI: { name: 'Mean instruction-level accuracy (Acc_I)', unit: '%', better: 'higher' },
    depth: { name: 'Mean instruction-following depth (0 to 4)', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Mistral-7B-Instruct': 'mistral-7b-instruct-v0-2',
    'Llama2-7B-Chat': 'llama-2-7b',
    'Llama2-70B-Chat': 'llama-2-70b',
    'Llama3-8B-Instruct': 'llama-3-8b',
    'Llama3-70B-Instruct': 'llama-3-70b',
    'DeepSeek-LLM-67B-Chat': 'deepseek-llm-67b',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'Qwen2-72B-Instruct': 'qwen2-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = flatPaperTables(html)
      .map(grid)
      .find((t) => t.length >= 40 && t[0]?.[0] === 'Model' && /Acc_S/i.test(t[0]?.[1] ?? '') && /Acc_I/i.test(t[0]?.[2] ?? ''));
    if (!tbl) throw new Error('SIFo Table 2 not found');

    type TaskKey = 'textModification' | 'questionAnswering' | 'mathematics' | 'securityRules';
    const byModel = new Map<string, { accS: Partial<Record<TaskKey, number>>; accI: number[]; depth: number[] }>();
    let curTask: TaskKey | null = null;
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (raw in TASKS) {
        curTask = TASKS[raw];
        continue;
      }
      if (!curTask || !raw) continue;
      const accS = lastNum(r[1]);
      const accI = lastNum(r[2]);
      const depth = lastNum(r[3]);
      if (accS === undefined) continue;
      const model = /^Claude-3$/i.test(raw) ? 'Claude-3 (snapshot unspecified)' : raw;
      const rec = byModel.get(model) ?? { accS: {}, accI: [], depth: [] };
      rec.accS[curTask] = accS;
      if (accI !== undefined) rec.accI.push(accI);
      if (depth !== undefined) rec.depth.push(depth);
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      const vals = [rec.accS.textModification, rec.accS.questionAnswering, rec.accS.mathematics, rec.accS.securityRules];
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {
        textModification: nums[0],
        questionAnswering: nums[1],
        mathematics: nums[2],
        securityRules: nums[3],
      };
      if (rec.accI.length === 4) metrics.accI = r2(rec.accI.reduce((a, b) => a + b, 0) / 4);
      if (rec.depth.length === 4) metrics.depth = r2(rec.depth.reduce((a, b) => a + b, 0) / 4);
      rows.push({
        model,
        score: r2(nums.reduce((a, b) => a + b, 0) / 4),
        metrics,
      });
    }
    return checked(rows, 11);
  },
};

export default board;
