// smolagents LLM Leaderboard (Hugging Face): code-writing and tool-calling agents across GAIA, MATH, and SimpleQA.
// Reads the live Hugging Face Datasets Server JSON for smolagents/results (2025-03-08 release)
// and averages accuracy (%) across all three benchmarks per (model, agent action type).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/smolagents/smolagents-leaderboard';
const FEED = 'https://datasets-server.huggingface.co/rows?dataset=smolagents/results&config=2025-03-08&split=train&offset=0&length=100';

interface SmolRow {
  truncated_cells?: string[];
  row: {
    model_id: string;
    agent_action_type: string;
    source: string;
    acc: number;
  };
}

const board: Leaderboard = {
  benchmark: 'smolagents-llm-leaderboard',
  url: PAGE,
  feed: FEED,
  terms: 'Public evaluation dataset published by Hugging Face smolagents via the Hugging Face Datasets Server API.',
  headline: 'Unweighted mean accuracy (%) across GAIA, MATH, and SimpleQA for each model and smolagents action mode.',
  // Keep the published action mode in setting. The plain baseline is the reference.
  reference: ['vanilla'],
  harnesses: 'system',
  aliases: {
    'anthropic/claude-3-5-sonnet-latest': 'claude-3-5-sonnet-october-2024',
    'deepseek-ai/DeepSeek-R1': 'deepseek-r1',
    'gpt-4.5-preview': 'gpt-4-5',
  },
  parts: {
    gaia: { name: 'GAIA', group: 'Task' },
    math: { name: 'MATH', group: 'Task' },
    simpleqa: { name: 'SimpleQA', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ rows?: SmolRow[]; num_rows_total?: number; partial?: boolean }>(FEED);
    if (data.partial || (typeof data.num_rows_total === 'number' && data.num_rows_total !== data.rows?.length)) {
      throw new Error('Incomplete smolagents/results release');
    }
    if (!Array.isArray(data.rows) || data.rows.length < 30) {
      throw new Error(`smolagents/results returned too few rows: ${data.rows?.length ?? 0}`);
    }
    const grouped = new Map<string, { modelId: string; mode: string; tasks: Record<string, number> }>();
    for (const { row, truncated_cells } of data.rows) {
      if (truncated_cells?.length) throw new Error('Truncated smolagents row');
      if (!row?.model_id || !row.source || !Number.isFinite(row.acc) || row.acc < 0 || row.acc > 1) continue;
      const mode = row.agent_action_type?.replace(/_/g, '-').trim();
      if (!['vanilla', 'code', 'tool-calling'].includes(mode)) throw new Error('Unknown smolagents action type');
      const k = `${row.model_id}||${mode}`;
      if (!grouped.has(k)) grouped.set(k, { modelId: row.model_id.trim(), mode, tasks: {} });
      const tasks = grouped.get(k)!.tasks;
      const task = row.source.toLowerCase();
      if (Object.hasOwn(tasks, task)) throw new Error('Duplicate smolagents task for ' + k);
      tasks[task] = Math.round(row.acc * 10000) / 100;
    }
    const rows: LeaderboardRow[] = [];
    for (const g of grouped.values()) {
      const { gaia, math, simpleqa } = g.tasks;
      if (gaia === undefined || math === undefined || simpleqa === undefined) continue;
      // On 2025-03-08: gpt-4o had multiple snapshots (May/Aug/Nov 2024) so guard it; DeepSeek-R1 was exclusively Jan 2025.
      const model = /^gpt-4o$/i.test(g.modelId) ? 'gpt-4o (snapshot unspecified)' : g.modelId;
      const score = Math.round(((gaia + math + simpleqa) / 3) * 100) / 100;
      rows.push({
        model,
        setting: g.mode,
        harness: g.mode === 'vanilla' ? 'vanilla' : 'smolagents',
        score,
        date: '2025-03-08',
        metrics: { gaia, math, simpleqa },
      });
    }
    if (rows.length < 20) throw new Error(`smolagents complete-task groups too few: ${rows.length}`);
    return rows;
  },
};

export default board;
