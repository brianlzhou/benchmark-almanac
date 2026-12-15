// The original Prime Intellect port includes three full runs. The later GPT-5 mini run
// covered just one puzzle. All three archived runs share an earlier test for puzzle eight.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';

const commit = 'd2289d40a38d4ca9c6a34c251ab060934abdab6f';
const repo = 'PrimeIntellect-ai/community-environments';
const dir = 'environments/transformerpuzzles/outputs/evals';
const runs = [
  ['openai/gpt-5', 'f6c925d3', '71e9a323cc34400f1b8e887ce4e5bde539ec1f1a2cf054db0e91cabf011e8167'],
  ['mistralai/mistral-nemo', '2db25494', 'fd40d77baafacab19e18172767172c5e336baa709c025bbe4382c0987374cfc1'],
  ['mistralai/mistral-nemo', 'c6a095fc', 'd8463b7db86f5c60dac1bc5693cf7382f006f6d7fa68da5b29a0ceda17e1a19d'],
] as const;
const link = (model: string, id: string) => 'https://raw.githubusercontent.com/' + repo + '/' + commit + '/' +
  dir + '/transformerpuzzles--' + model.replace('/', '--') + '/' + id + '/metadata.json';
const harness = 'TransformerPuzzles (vf-eval)';
export default {
  benchmark: 'transformer-puzzles-raspy',
  url: 'https://github.com/' + repo + '/tree/' + commit + '/' + dir,
  feed: link(runs[0][0], runs[0][1]),
  host: 'Prime Intellect',
  terms: 'Prime Intellect publishes the run metadata and per-puzzle results in its public community environments repository.',
  headline: 'Mean binary reward across eight puzzles with one rollout each. These November 2025 runs use an earlier test for puzzle eight. The GPT-5 starter template also lists draw.',
  aliases: { 'openai/gpt-5': 'gpt-5', 'mistralai/mistral-nemo': 'mistral-nemo' },
  reference: [harness],
  stats: {
    examples: { name: 'Puzzles evaluated', unit: 'count' },
    runTime: { name: 'Total run time', unit: 'ms', better: 'lower' },
  },
  exactMetrics: ['runTime'],
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const [model, id, digest] of runs) {
      const url = link(model, id);
      const body = await fetchText(url);
      // The commit and hashes identify the runs even when both NeMo rewards are zero.
      if (createHash('sha256').update(body).digest('hex') !== digest)
        throw new Error('Review changed TransformerPuzzles metadata ' + id);
      const r = JSON.parse(body);
      if (r.env_id !== 'transformerpuzzles' || r.model !== model || r.num_examples !== 8 ||
          r.rollouts_per_example !== 1 || Object.keys(r.env_args).length ||
          r.sampling_args.n !== 1 || Object.keys(r.sampling_args.extra_body).length ||
          r.base_url !== 'https://api.pinference.ai/api/v1/' ||
          !Number.isFinite(r.time_ms) || r.time_ms <= 0 ||
          !Number.isFinite(r.avg_reward) || r.avg_reward < 0 || r.avg_reward > 1 ||
          !Number.isInteger(8 * r.avg_reward) || r.avg_metrics.success_rate !== r.avg_reward)
        throw new Error('Review TransformerPuzzles protocol and reward ' + id);
      rows.push({ model, harness, setting: 'Up to 8 turns, run ' + id, score: r.avg_reward,
        link: url, trials: r.rollouts_per_example, metrics: { examples: r.num_examples, runTime: r.time_ms } });
    }
    return rows;
  },
} satisfies Leaderboard;
