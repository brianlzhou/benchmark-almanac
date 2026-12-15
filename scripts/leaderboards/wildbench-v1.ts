// WildBench v1 (Legacy, v1.01, 2024-04-01). Before upgrading the allenai/WildBench Space to v2 in May 2024,
// Ai2 published the v1.01 leaderboard with 26 models ranked by length-penalized Overall Elo (DEFAULT_LP = 0.5)
// across 12 task categories in data_dir/elo_ranks.all.L=0.5.jsonl at commit 35d4f62a3a02418c0b15a4923ed4b4c167e4c9e0.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const COMMIT = '35d4f62a3a02418c0b15a4923ed4b4c167e4c9e0';
const FEED = `https://huggingface.co/spaces/allenai/WildBench/resolve/${COMMIT}/data_dir/elo_ranks.all.L%3D0.5.jsonl`;

const TASK_PARTS = {
  infoSeeking: { field: 'Information seeking', name: 'Information seeking' },
  creativeWriting: { field: 'Creative Writing', name: 'Creative writing' },
  coding: { field: 'Coding & Debugging', name: 'Coding and debugging' },
  reasoning: { field: 'Reasoning', name: 'Reasoning' },
  editing: { field: 'Editing', name: 'Editing' },
  math: { field: 'Math', name: 'Math' },
  planning: { field: 'Planning', name: 'Planning' },
  brainstorming: { field: 'Brainstorming', name: 'Brainstorming' },
  rolePlaying: { field: 'Role playing', name: 'Role playing' },
  adviceSeeking: { field: 'Advice seeking', name: 'Advice seeking' },
  dataAnalysis: { field: 'Data Analysis', name: 'Data analysis' },
  others: { field: 'Others', name: 'Others' },
} as const;

const board: Leaderboard = {
  benchmark: 'wildbench-v1',
  static: 'paper',
  url: 'https://huggingface.co/spaces/allenai/WildBench',
  feed: FEED,
  terms: 'Historical v1.01 results file archived in the allenai/WildBench Hugging Face Space git history under Apache-2.0.',
  parts: Object.fromEntries(Object.entries(TASK_PARTS).map(([k, { name }]) => [k, { name, unit: 'elo' as const }])),
  stats: {
    taskAvg: { name: 'Task-average Elo', unit: 'elo', better: 'higher', note: 'Plain mean across the 12 task category Elo ratings.' },
    battles: { name: 'Battles', unit: 'count', note: 'Total pairwise comparisons included for this model.' },
  },
  aliases: {
    'mistral-large-2402': 'mistral-large',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'Llama-2-70b-chat-hf': 'llama-2-70b',
    'Llama-2-13b-chat-hf': 'llama-2-13b',
    'Llama-2-7b-chat-hf': 'llama-2-7b',
    'gemma-7b-it': 'gemma-7b',
    'gemma-2b-it': 'gemma-2b',
    'dbrx-instruct': 'dbrx',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await fetchText(FEED);
    const rows: LeaderboardRow[] = [];
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const rawName = String(obj['model name '] ?? obj['model name'] ?? '').trim();
      const score = Number(obj['elo overall']);
      if (!rawName || !Number.isFinite(score)) continue;
      const noSysPrompt = rawName.endsWith('.nosp');
      const model = noSysPrompt ? rawName.slice(0, -5) : rawName;
      const stamp = model.match(/(20\d\d)-?(\d\d)-?(\d\d)$/);
      const metrics: Record<string, number> = {};
      for (const [k, { field }] of Object.entries(TASK_PARTS)) {
        const v = Number(obj[field]);
        if (Number.isFinite(v)) metrics[k] = Number(v.toFixed(1));
      }
      const taskAvg = Number(obj.average);
      if (Number.isFinite(taskAvg)) metrics.taskAvg = Number(taskAvg.toFixed(1));
      const battles = Number(obj['# battles']);
      if (Number.isFinite(battles)) metrics.battles = Math.round(battles);
      rows.push({
        model,
        score: Number(score.toFixed(1)),
        ...(noSysPrompt ? { setting: 'no system prompt' } : {}),
        date: stamp ? `${stamp[1]}-${stamp[2]}-${stamp[3]}` : '2024-04-01',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 20);
  },
};

export default board;
