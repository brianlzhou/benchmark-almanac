// The authors' May 6 release chart reports the same 14 model and agent pairs
// on both versions. Keep the two accuracy columns separate. Its difference
// column uses unrounded scores and is not a score for either version.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';

const url = 'https://www.tbench.ai/news/terminal-bench-2-1';
const pairs: [string, string, number, number][] = [
  // Model, agent, Terminal-Bench 2.0, Terminal-Bench 2.1
  ['GPT-5.3-Codex', 'Codex CLI', 73.3, 79.1],
  ['GPT-5.4', 'Codex CLI', 76.0, 77.3],
  ['Gemini 3.1 Pro', 'Terminus 2', 63.0, 70.7],
  ['Opus 4.6', 'Claude Code', 58.0, 70.1],
  ['GPT-5.3-Codex', 'Terminus 2', 64.7, 68.5],
  ['Gemini 3.1 Pro', 'Gemini CLI', 61.3, 67.1],
  ['GPT-5.4 mini', 'Codex CLI', 57.8, 66.1],
  ['Opus 4.6', 'Terminus 2', 62.9, 63.8],
  ['Sonnet 4.6', 'Claude Code', 51.9, 58.5],
  ['Gemini 3 Flash', 'Gemini CLI', 47.4, 56.9],
  ['GPT-5.4', 'Terminus 2', 55.1, 54.8],
  ['Gemini 3 Flash', 'Terminus 2', 51.7, 54.2],
  ['Sonnet 4.6', 'Terminus 2', 48.0, 51.5],
  ['GPT-5.4 mini', 'Terminus 2', 37.8, 36.9],
];

function modelKey(name: string) {
  return name.toLowerCase().replace(/^claude\s+/, '').replace(/[^a-z0-9]/g, '');
}
function agentKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^codexcli$/, 'codex');
}

export function withTerminalComparison(board: Leaderboard): Leaderboard {
  const version = board.benchmark;
  if (!['terminal-bench-2-0', 'terminal-bench-2-1'].includes(version) ||
      board.harnesses !== 'system' || !board.reference?.includes('Terminus 2')) {
    throw new Error('Unexpected Terminal-Bench comparison board');
  }
  return {
    ...board,
    sources: {
      ...board.sources,
      comparison: {
        name: 'Terminal-Bench 2.1 release comparison',
        published: '2026-05-06',
        feed: url,
        url,
        terms: 'The Terminal-Bench authors report these fixed results in their May 6, 2026 announcement.',
      },
    },
    async fetch(): Promise<LeaderboardRow[]> {
      const live = await board.fetch();
      if (!live.length || live.some(r => !Number.isFinite(r.score))) throw new Error('Invalid Terminal-Bench leaderboard');
      const extra: LeaderboardRow[] = [];
      for (const [model, harness, oldScore, newScore] of pairs) {
        const score = version === 'terminal-bench-2-0' ? oldScore : newScore;
        // Keep a more precise live entry when the chart only rounds it.
        const alreadyListed = live.some(r => !r.models?.length && modelKey(r.model) === modelKey(model) &&
          agentKey(r.harness ?? '') === agentKey(harness) && Math.abs(r.score - score) <= 0.0500001);
        if (!alreadyListed) extra.push({
          model, harness, score, source: 'comparison', link: url, setting: 'May 2026 comparison',
        });
      }
      return [...live, ...extra];
    },
  };
}
