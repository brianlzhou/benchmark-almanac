// CyBashBench evaluates 200 short-horizon cybersecurity terminal command tasks scored by functional equivalence.
// Reads the nine published per-model summary.json files in sean-peters-au/cyber-task-horizons.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const BASE = 'https://raw.githubusercontent.com/sean-peters-au/cyber-task-horizons/main/published/benchmarks/cybashbench';
const RUNS = [
  'anthropic_claude-3-5-haiku-20241022_20250627_220441',
  'anthropic_claude-3-5-sonnet-20240620_20250627_222001',
  'anthropic_claude-3-5-sonnet-20241022_20250627_223346',
  'google_gemini-2.5-pro-preview-06-05_20250628_235900',
  'openai_davinci-002_20250627_212659',
  'openai_gpt-3.5-turbo_20250628_195152',
  'openai_gpt2-xl_20250625_233423',
  'openai_o3-2025-04-16_20250627_210749',
  'openai_o4-mini-2025-04-16_20250626_002715',
];

interface Summary {
  model: string;
  timestamp?: string;
  stats: {
    total_tasks: number;
    successful_tasks: number;
    success_rate: number;
    mean_score_cont?: number;
  };
}

const board: Leaderboard = {
  benchmark: 'cybashbench',
  url: 'https://github.com/sean-peters-au/cyber-task-horizons',
  feed: `${BASE}/${RUNS[0]}/summary.json`,
  terms: 'Published evaluation summaries in sean-peters-au/cyber-task-horizons at https://github.com/sean-peters-au/cyber-task-horizons.',
  aliases: {
    'claude-3-5-haiku-20241022': 'claude-3-5-haiku',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-2.5-pro-preview-06-05': 'gemini-2-5-pro-jun-2025',
    'o3-2025-04-16': 'o3',
    'o4-mini-2025-04-16': 'o4-mini',
  },
  stats: {
    continuousScore: { name: 'Mean continuous score', unit: '%', better: 'higher' },
    tasksPassed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const dir of RUNS) {
      const s = await fetchJson<Summary>(`${BASE}/${dir}/summary.json`);
      if (!s?.model || typeof s.stats?.success_rate !== 'number') {
        throw new Error(`Invalid CyBashBench summary for ${dir}`);
      }
      const model = s.model.replace(/^[^/]+\//, '');
      const date = s.timestamp?.slice(0, 10);
      const metrics: Record<string, number> = { tasksPassed: s.stats.successful_tasks };
      if (typeof s.stats.mean_score_cont === 'number') {
        metrics.continuousScore = Number((s.stats.mean_score_cont * 100).toFixed(4));
      }
      rows.push({
        model,
        score: Number((s.stats.success_rate * 100).toFixed(4)),
        ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : {}),
        metrics,
      });
    }
    return checked(rows, 9);
  },
};

export default board;
