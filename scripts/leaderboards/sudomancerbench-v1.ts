// SudoDev reports model and client pairs. The aggregate file omits the two incomplete series.
// Pin the release whose card specifies the clients and isolated worlds on build ac661453.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const base = 'https://huggingface.co/datasets/playsudomancer/SudomancerBench-v1';
const feed = base + '/resolve/4be8c2e70305a850cb8decee7872d08f4e1bcbcd/leaderboard.jsonl';
// The aggregate file gives the model and date. The trial file identifies each client.
const clients = new Map<string, [string, string]>([
  ['GPT-6.3 Astra', ['2026-12-14', 'Codex']],
  ['GPT-6 Luna', ['2026-12-14', 'Codex']],
  ['Claude Sonnet 5.5', ['2026-12-14', 'Claude Code']],
  ['Claude Haiku 5.5', ['2026-12-14', 'Claude Code']],
  ['Gemini 4 Hydrogen', ['2026-12-14', 'Antigravity CLI']],
  ['Qwen3.8-27B', ['2026-12-14', 'Sudomancer LM Studio adapter']],
  ['Claude Opus 5.6', ['2026-12-22', 'Claude Code']],
  ['GPT-6.2 Astra', ['2026-12-22', 'Codex']],
  ['Gemini Carbon (requested)', ['2026-12-22', 'Antigravity CLI']],
]);

const stats: NonNullable<Leaderboard['stats']> = {
  median_level: { name: 'Median final level', unit: 'count', better: 'higher' },
  median_quests: { name: 'Median quests completed', unit: 'count', better: 'higher' },
  median_kills: { name: 'Median kills', unit: 'count' },
  median_deaths: { name: 'Median deaths', unit: 'count', better: 'lower' },
  median_calls: { name: 'Median tool calls', unit: 'count' },
  total_calls: { name: 'Tool calls across three trials', unit: 'count' },
  failed_calls: { name: 'Failed calls across three trials', unit: 'count' },
  pending_calls: { name: 'Calls pending at cutoff across three trials', unit: 'count' },
};

export function sudomancerRows(body: string): LeaderboardRow[] {
  const seen = new Set<string>();
  const rows = body.trim().split(/\r?\n/).map(line => {
    const row = JSON.parse(line);
    const client = clients.get(row.model);
    if (!client || seen.has(row.model) || row.date !== client[0]) throw new Error('Review Sudomancer participants or date');
    const harness = client[1];
    seen.add(row.model);
    const { model, date, median_xp: score, ...metrics } = row;
    const fields = ['xp_41', 'xp_42', 'xp_43', ...Object.keys(stats)];
    if (Object.keys(metrics).length !== fields.length || ![score, ...fields.map(k => metrics[k])].every(v => Number.isSafeInteger(v) && v >= 0) ||
        metrics.total_calls < metrics.failed_calls + metrics.pending_calls ||
        score !== [metrics.xp_41, metrics.xp_42, metrics.xp_43].sort((a, b) => a - b)[1]) {
      throw new Error('Review Sudomancer trial totals or median XP');
    }
    const setting = harness === 'Sudomancer LM Studio adapter' ? 'Local, 32,768-token context' : 'Low reasoning effort';
    return { model, date, harness, setting, score, trials: 3, metrics };
  });
  if (seen.size !== clients.size) throw new Error('Incomplete Sudomancer leaderboard');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'sudomancerbench-v1',
  url: base + '#december-leaderboard',
  feed,
  terms: 'SudoDev publishes this aggregate leaderboard on Hugging Face. The dataset card lists no reuse license. Robots.txt permits this path.',
  headline: 'SudoDev tested nine model and client pairs on December 14 and 22, 2026. Each score is the median lifetime XP from three 30-minute trials. Antigravity CLI did not confirm the requested Gemini models.',
  harnesses: 'system',
  parts: {
    xp_41: { name: 'Seed 41', group: 'Lifetime XP' },
    xp_42: { name: 'Seed 42', group: 'Lifetime XP' },
    xp_43: { name: 'Seed 43', group: 'Lifetime XP' },
  },
  stats,
  async fetch() {
    return sudomancerRows(await fetchText(feed));
  },
};
export default board;
