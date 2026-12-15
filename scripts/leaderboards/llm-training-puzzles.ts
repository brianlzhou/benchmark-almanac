// Prime's public run metadata supplies avg_reward directly. The accompanying
// GPT-5 Mini run (4c9a5b65) covers one of the eight puzzles, so it is excluded.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';

const path = 'PrimeIntellect-ai/community-environments/main/environments/llm_training_puzzles/';
const root = 'https://raw.githubusercontent.com/' + path;
const runs = [
  ['google/gemini-3-pro-preview', '8535dd48', '<lambda>'],
  ['mistralai/mistral-nemo', 'e044f353', 'success_rate'],
  ['openai/gpt-5', '556d1307', '<lambda>'],
] as const;
interface Metadata {
  env_id: string;
  env_args: Record<string, unknown>;
  model: string;
  base_url: string;
  num_examples: number;
  rollouts_per_example: number;
  sampling_args: { n: number; extra_body: Record<string, unknown> };
  time_ms: number;
  avg_reward: number;
  avg_metrics: Record<string, number>;
}
const board: Leaderboard = {
  benchmark: 'llm-training-puzzles',
  url: 'https://github.com/PrimeIntellect-ai/community-environments/tree/main/environments/llm_training_puzzles/outputs/evals',
  feed: root + 'README.md',
  terms: 'Prime Intellect publishes the evaluation split, binary reward definition and run metadata in its public environment repository.',
  aliases: {
    'google/gemini-3-pro-preview': 'gemini-3-pro',
    'mistralai/mistral-nemo': 'mistral-nemo',
    'openai/gpt-5': 'gpt-5',
  },
  headline: 'Mean binary reward across all eight LLM Training Puzzles, with one sandboxed rollout per puzzle.',
  stats: {
    examples: { name: 'Puzzles evaluated', unit: 'count' },
    runTime: { name: 'Total run time', unit: 'ms', better: 'lower' },
  },
  async fetch() {
    const readme = await fetchText(this.feed);
    if (!readme.includes('eval = 8 (single evaluation split') || !readme.includes('Single binary reward') ||
        !readme.includes('| `max_turns` | int | `8` |')) throw new Error('Changed LLM Training Puzzles protocol');
    const rows: LeaderboardRow[] = [];
    for (const [model, id, rewardKey] of runs) {
      const dir = 'outputs/evals/llm_training_puzzles--' + model.replace('/', '--') + '/' + id;
      const r = await fetchJson<Metadata>(root + dir + '/metadata.json');
      if (r.env_id !== 'llm_training_puzzles' || r.model !== model || r.num_examples !== 8 ||
          Object.keys(r.env_args).length || r.rollouts_per_example !== 1 || r.sampling_args.n !== 1 ||
          Object.keys(r.sampling_args.extra_body).length || Object.keys(r.sampling_args).length !== 2 ||
          new URL(r.base_url).hostname !== 'api.pinference.ai' ||
          !Number.isFinite(r.time_ms) || r.time_ms <= 0 || !Number.isFinite(r.avg_reward) ||
          r.avg_reward < 0 || r.avg_reward > 1 || !Number.isInteger(8 * r.avg_reward) ||
          Object.keys(r.avg_metrics).length !== 1 || r.avg_metrics[rewardKey] !== r.avg_reward) {
        throw new Error('Invalid or partial LLM Training Puzzles run ' + id);
      }
      rows.push({ model, score: r.avg_reward, harness: 'vf-eval', trials: r.rollouts_per_example,
        setting: 'Prime Inference, 8 turns max, run ' + id,
        metrics: { examples: r.num_examples, runTime: r.time_ms } });
    }
    return rows;
  },
};
export default board;
