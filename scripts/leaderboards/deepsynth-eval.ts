import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.03540';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen3-30B-A3B-Thinking-2507': 'qwen3-30b-a3b-thinking-jul-2025',
  'Qwen3-235B-A22B-Thinking-2507': 'qwen3-235b-a22b-thinking-jul-2025',
  'DeepSeek-V3.2': 'deepseek-v3-2',
  'GPT-5.2': 'gpt-5-2',
};

export default {
  benchmark: 'deepsynth-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from DeepSynth-Eval (arXiv:2601.03540, Table 1), under the arXiv.org perpetual non-exclusive license.',
  parts: {
    general: { name: 'General', group: 'Checklist', unit: 'score', better: 'higher' },
    constraint: { name: 'Constraint', group: 'Checklist', unit: 'score', better: 'higher' },
    precision: { name: 'Precision', group: 'Checklist', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall checklist pass score (0 to 100) across E2E Single-turn and Agentic Multi-turn synthesis workflows on the full 96-task DeepSynth-Eval benchmark from Table 1 of arXiv:2601.03540. Higher is better. The Reference Survey row and partial 59-of-96 task GPT-5.2 subset row are excluded.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table\s+1\b/i.test(t.caption) &&
        t.rows.some((r) => r.some((c) => /E2E\s+Single-turn/i.test(c))),
    );
    if (!tbl) throw new Error('deepsynth-eval: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let currentWorkflow = '';
    for (const r of tbl.rows) {
      const first = (r[0] ?? '').trim();
      const second = (r[1] ?? '').trim();
      if (/^Workflow$/i.test(first) || /^Overall$/i.test(first)) continue;

      let workflow = currentWorkflow;
      let model = '';
      let numCells: string[] = [];

      if (/E2E\s+Single-turn/i.test(first)) {
        workflow = 'E2E Single-turn';
        currentWorkflow = workflow;
        model = second;
        numCells = r.slice(2);
      } else if (/Agentic\s+Multi-turn/i.test(first)) {
        workflow = 'Agentic Multi-turn';
        currentWorkflow = workflow;
        model = second;
        numCells = r.slice(2);
      } else if (first === '-' || /Reference\s+Survey/i.test(first) || /Reference\s+Survey/i.test(second)) {
        continue;
      } else {
        model = first;
        numCells = r.slice(1);
      }

      if (!workflow || !model) continue;
      if (/Reference\s+Survey|subset|59\/96/i.test(model)) continue;

      const overall = firstNum(numCells[0]);
      const general = firstNum(numCells[1]);
      const constraint = firstNum(numCells[2]);
      const precision = firstNum(numCells[3]);
      if (
        overall === undefined ||
        general === undefined ||
        constraint === undefined ||
        precision === undefined
      ) {
        continue;
      }

      rows.push({
        model,
        setting: workflow,
        score: overall,
        metrics: {
          general,
          constraint,
          precision,
        },
      });
    }

    if (rows.length !== 8) {
      throw new Error(`deepsynth-eval: expected 8 rows from Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
