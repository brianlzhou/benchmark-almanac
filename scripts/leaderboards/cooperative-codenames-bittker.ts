// Two agents cooperate as Codenames cluegiver and guesser. The board reports mean combined reward.
// The public evaluation list records self-play and names both models in the two mixed-model runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { primeFeed } from './gpu-puzzles.ts';
import { fetchPrimeEvaluations } from '../lib/boards/prime-intellect.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const env = 'hbz0902b7pg8se354w0rl2g5';
const KNOWN_IDS = [
  'aydyjaj7o6si3ez5rqzzbk4s', 'czvuew84rlydg6upbu8mw78b', 'imhgwv5lwn9nz93qc8nl3l42', 'j6fxcr43e9tsko395heijjno',
  'jcyno7j9y2puo5i907ztz1s0', 'mdko6a24vjmjxetl11zjbxnc', 'r6lohnolafobrf9f81xko21z', 'rainkgkikifeq7cfei36ol9e',
  'tc6gtzmhvuepwmwfcdsbijhx', 'to07czss5va889ulkga8w97z', 'xoc6yomiyb56n8wb6elppsm3', 'y6vihqhc4f7x9jt5rno6x4kl',
] as const;
const url = 'https://app.primeintellect.ai/dashboard/environments/maxbittker/codenames/evals';
interface Evaluation {
  _id: string, framework?: string, status: string, model_name: string, createdAt: string, total_samples: number, semanticVersion: string,
  user?: { name: string }, statistics: { avgReward: number },
  metadata: { env_args: { self_play?: boolean, guesser_model?: string }, rollouts_per_example: number,
    num_examples: number, time_ms?: number, usage?: { input_tokens: number, output_tokens: number } },
  detailedMetrics?: { metricsStats?: Record<string, {mean?: number}> },
}
const board: Leaderboard = {
  benchmark: 'cooperative-codenames-bittker', url, feed: primeFeed(env),
  terms: 'Prime Intellect hosts these public runs under its terms. https://www.primeintellect.ai/terms-of-service',
  stats: {
    runSeconds: { name: 'Run time', unit: 'seconds' },
    samples: { name: 'Scored samples', unit: 'count' }, inputTokens: { name: 'Mean input tokens', unit: 'tokens' },
    game_reward: { name: 'Game reward', unit: 'score', better: 'higher' },
    cluegiver_format_reward: { name: 'Cluegiver format reward', unit: 'score', better: 'higher' },
    guesser_format_reward: { name: 'Guesser format reward', unit: 'score', better: 'higher' },
    format_reward_func: { name: 'Format reward', unit: 'score', better: 'higher' },
    shot_calling_reward: { name: 'Shot calling reward', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    const evaluations = await fetchPrimeEvaluations<Evaluation>(env, KNOWN_IDS, { fillMetrics: true });
    for (const e of evaluations) {
      if (e.status !== 'COMPLETED') continue;
      const m = e.metadata;
      const args = m.env_args;
      if (!e.model_name || !Number.isFinite(e.statistics.avgReward) || (args.self_play === false && !args.guesser_model))
        throw new Error('Missing Codenames result or partner');
      const mode = args.self_play ? 'Self-play' : args.guesser_model ? 'Paired play' : 'Default setup';
      const metrics: Record<string, number> = { samples: e.total_samples };
      for (const [key, value] of Object.entries(e.detailedMetrics?.metricsStats ?? {})) {
        if (typeof value.mean === 'number' && Number.isFinite(value.mean)) metrics[key] = value.mean;
      }
      if (m.time_ms !== undefined) metrics.runSeconds = m.time_ms / 1000;
      if (m.usage) metrics.inputTokens = m.usage.input_tokens;
      rows.push({ model: e.model_name, models: args.guesser_model ? [e.model_name, args.guesser_model] : undefined,
        score: e.statistics.avgReward, harness: e.framework, setting: mode + ', ' + m.num_examples + ' boards, v' + e.semanticVersion,
        tokens: m.usage && Number.isFinite(m.usage.output_tokens) && m.usage.output_tokens > 0 ? m.usage.output_tokens : undefined,
        link: url + '/' + e._id, trials: m.rollouts_per_example, date: e.createdAt.slice(0,10), submitter: e.user?.name, metrics });
    }
    return checked(rows, 12);
  },
};
export default board;
