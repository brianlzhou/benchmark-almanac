import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { chessRows, chessSite, tactics } from '../lib/boards/chessbench-v2.ts';

const url = chessSite + '/leaderboard';
const board: Leaderboard = {
  benchmark: 'chessbench-v2-vora', url, feed: url,
  terms: 'The public standings include the run summaries. The site allows this page and excludes its API.',
  headline: 'Each run covers 150 puzzles, with 30 for each tactic. A puzzle counts only when the model finds every required move. The board shows the latest run for each setting.',
  retainDatedRuns: true,
  aliasesOnly: true,
  // Match the publisher’s model IDs. “Mistral Large 4” alone also names the earlier preview.
  aliases: {
    'anthropic/claude-fable-5': 'claude-fable-5',
    'anthropic/claude-haiku-5.5': 'claude-haiku-5-5',
    'anthropic/claude-opus-5.5': 'claude-opus-5-5',
    'anthropic/claude-opus-5.6': 'claude-opus-5-6',
    'anthropic/claude-sonnet-5.5': 'claude-sonnet-5-5',
    'anthropic/claude-sonnet-5.6': 'claude-sonnet-5-6',
    'google/gemini-3.8-flash': 'gemini-3-8-flash',
    'google/gemini-4-argon': 'gemini-4-argon',
    'google/gemini-4-carbon': 'gemini-4-carbon',
    'google/gemini-4-hydrogen': 'gemini-4-hydrogen',
    'google/gemini-4-neon': 'gemini-4-neon',
    'mistralai/mistral-5-nano': 'mistral-5-nano',
    'mistralai/mistral-large-4-1t-a52b': 'mistral-large-4-le-chonk',
    'moonshotai/kimi-k3.1-pro': 'kimi-k3-1-pro',
    'nvidia/nemotron-3-ultra-550b-a55b:free': 'nemotron-3-ultra',
    'openai/gpt-6-astra': 'gpt-6-astra',
    'openai/gpt-6-luna': 'gpt-6-luna',
    'openai/gpt-6.1-sol': 'gpt-6-1-sol',
    'openai/gpt-6.1-terra': 'gpt-6-1-terra',
    'openai/gpt-6.2-astra': 'gpt-6-2-astra',
    'openai/gpt-6.2-sol': 'gpt-6-2-sol',
    'openai/gpt-6.3-astra': 'gpt-6-3-astra',
    'x-ai/grok-4.3': 'grok-4-3',
    'x-ai/grok-4.6': 'grok-4-6',
  },
  costPer: 'run',
  parts: tactics,
  stats: {
    solved: { name: 'Puzzles solved', unit: 'count', better: 'higher' },
    totalCost: { name: 'Published run cost', unit: 'usd', note: 'The site uses saved list prices when available and billed costs otherwise. Some runs show zero.' },
    prompt: { name: 'Input tokens', unit: 'tokens' },
    completion: { name: 'Output tokens', unit: 'tokens' },
    reasoning: { name: 'Reasoning tokens', unit: 'tokens', note: 'The site reports reasoning separately. Do not add it to the output total.' },
    avgOutput: { name: 'Output tokens per puzzle', unit: 'tokens' },
    latency: { name: 'Mean time per timed puzzle', unit: 'ms', better: 'lower', note: 'The board averages attempts with positive timings. The run files include all 150 puzzles.' },
    limit: { name: 'Token limit per turn', unit: 'tokens' },
  },
  async fetch() {
    return chessRows(await fetchText(url));
  },
};
export default board;
