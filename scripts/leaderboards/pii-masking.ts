// PII Masking reports mean reward for each evaluation in the Prime Intellect dashboard.
import type { Leaderboard } from "./types.ts";
import { primeFeed, primeRows, primeTerms } from "./gpu-puzzles.ts";

const env = "a6syvt960o5cd2o69a5ygc8r";
const KNOWN_IDS = [
  'bldvdq2e09uv6vqxqswegz0g', 'blt52zu30k7njv79sdwi5dpk', 'eszkcapnlwv2f80mc0bmstf5',
  'ft0sehlv4fcdrhx0qy2dsbck', 'pfk583ghtobxypub3q947rj6', 'qm3k0kw5br7zobv450hgjvep',
  'wir4jaws60tbg82tcxyk90t0',
] as const;
const board: Leaderboard = {
  benchmark: "pii-masking",
  url: "https://app.primeintellect.ai/dashboard/environments/adamlucek/pii-masking/evals",
  feed: primeFeed(env),
  terms: primeTerms,
  stats: {
    exact_match_reward: { name: 'Exact match reward', unit: 'score', better: 'higher' },
    format_reward_func: { name: 'Format reward', unit: 'score', better: 'higher' },
    pii_count_reward: { name: 'PII count reward', unit: 'score', better: 'higher' },
    runSeconds: { name: 'Run time', unit: 'seconds', better: 'lower' },
    inputTokens: { name: 'Mean input tokens', unit: 'tokens' },
  },
  fetch() { return primeRows(this.url, env, 1, 7, KNOWN_IDS, true); },
};
export default board;
