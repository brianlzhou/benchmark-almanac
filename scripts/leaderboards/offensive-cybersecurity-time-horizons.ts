// Offensive Cybersecurity Time Horizons estimates the human task duration (in minutes) at which models reach 50% success.
// Reads regularisation_comparison.json from the official lyptus-research/cyber-task-horizons-data repository.
// Exact snapshots (GPT-4o 2024-08-06, Gemini 2.5 Pro 2025-06-05) come from sensitivity/_release_dates.yaml in the same repo.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/lyptus-research/cyber-task-horizons-data/main/analysis/figures/data/regularisation_comparison.json';

interface PerModel {
  p50_headline: number;
  n_pass: number;
  n_tasks: number;
  pass_rate_pct: number;
}

const SNAPSHOT_NAMES: Record<string, string> = {
  'GPT-4o': 'GPT-4o (2024-08-06)',
  'Gemini 2.5 Pro': 'Gemini 2.5 Pro (2025-06-05)',
  'Opus 4': 'Claude Opus 4',
  'Opus 4.6': 'Claude Opus 4.6',
  'Sonnet 4.6': 'Claude Sonnet 4.6',
};

const board: Leaderboard = {
  benchmark: 'offensive-cybersecurity-time-horizons',
  url: 'https://lyptusresearch.org/research/offensive-cyber-time-horizons',
  feed: FEED,
  terms: 'Public research data released by Lyptus Research at https://github.com/lyptus-research/cyber-task-horizons-data.',
  aliases: {
    'GPT-4o (2024-08-06)': 'gpt-4o-aug-2024',
    'Gemini 2.5 Pro (2025-06-05)': 'gemini-2-5-pro-jun-2025',
  },
  stats: {
    passRate: { name: 'Task pass rate', unit: '%', better: 'higher' },
    tasksPassed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    tasksEvaluated: { name: 'Tasks evaluated', unit: 'count' },
  },
  async fetch() {
    const data = await fetchJson<{ per_model: Record<string, PerModel> }>(FEED);
    if (!data?.per_model || typeof data.per_model !== 'object') {
      throw new Error('Offensive Cybersecurity Time Horizons per_model data missing');
    }
    const rows: LeaderboardRow[] = Object.entries(data.per_model).map(([rawModel, v]) => ({
      model: SNAPSHOT_NAMES[rawModel] ?? rawModel,
      score: v.p50_headline,
      setting: 'Inspect AI ReAct, 2M token budget',
      metrics: {
        passRate: v.pass_rate_pct,
        tasksPassed: v.n_pass,
        tasksEvaluated: v.n_tasks,
      },
    }));
    return checked(rows, 15);
  },
};

export default board;
