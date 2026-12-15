import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.03889';

const MODEL_ALIAS: Record<string, string> = {
  'GPT-OSS 120B': 'gpt-oss-120b',
};

const board: Leaderboard = {
  benchmark: 'realclawbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 4 from the RealClawBench paper (arXiv:2606.03889).',
  headline: 'Task-type macro-average score (%) across 5 developer task types on 281 OpenClaw tasks (Table 4, matching paper rank).',
  parts: {
    fileCreation: { name: 'File Creation', group: 'Task type' },
    codeFixing: { name: 'Code Fixing', group: 'Task type' },
    codebaseQuerying: { name: 'Data/Codebase Querying', group: 'Task type' },
    commandExecution: { name: 'Command Execution', group: 'Task type' },
    projectBuilding: { name: 'Project Building', group: 'Task type' },
  },
  stats: {
    sampleAvg: { name: 'Sample Micro-Avg', unit: '%', better: 'higher', note: 'Instance-level average score across all 281 tasks (Table 4)' },
    subtaskAvg: { name: 'Subtask Macro-Avg', unit: '%', better: 'higher', note: 'Macro-average across fine-grained subtasks (Table 4)' },
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Pass@3 across 3 trials (Table 4)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /RealClawBench/i.test(t.caption));
    if (!t4) throw new Error('realclawbench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = r[1]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const sample = firstNum(r[2]);
      const fc = firstNum(r[3]);
      const cf = firstNum(r[4]);
      const cq = firstNum(r[5]);
      const ce = firstNum(r[6]);
      const pb = firstNum(r[7]);
      const taskAvg = firstNum(r[8]);
      const subAvg = firstNum(r[9]);
      const p3 = firstNum(r[10]);
      if (taskAvg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (fc !== undefined) metrics.fileCreation = round(fc);
      if (cf !== undefined) metrics.codeFixing = round(cf);
      if (cq !== undefined) metrics.codebaseQuerying = round(cq);
      if (ce !== undefined) metrics.commandExecution = round(ce);
      if (pb !== undefined) metrics.projectBuilding = round(pb);
      if (sample !== undefined) metrics.sampleAvg = round(sample);
      if (subAvg !== undefined) metrics.subtaskAvg = round(subAvg);
      if (p3 !== undefined) metrics.passAt3 = round(p3);

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, score: round(taskAvg), metrics });
    }
    return rows;
  },
};

export default board;
