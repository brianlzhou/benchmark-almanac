import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// CharacterArena Figure 5d, closed-source matrix and Appendix A.2 model identities.
const rows: LeaderboardRow[] = [
  {
    model: 'Doubao-PRO-Character',
    score: 57.333333333333336,
    setting: 'Closed-model round robin · DeepSeek-R1 judge',
    metrics: { gpt4o: 84.0, minimax: 88.0, claude: 0.0 },
  },
  {
    model: 'GPT-4o (CharacterArena, unspecified date)',
    score: 30.666666666666668,
    setting: 'Closed-model round robin · DeepSeek-R1 judge',
    metrics: { doubao: 16.0, minimax: 72.0, claude: 4.0 },
  },
  {
    model: 'MiniMax-abab5.5s',
    score: 13.333333333333334,
    setting: 'Closed-model round robin · DeepSeek-R1 judge',
    metrics: { doubao: 12.0, gpt4o: 28.0, claude: 0.0 },
  },
  {
    model: 'Claude 3.7 Sonnet',
    score: 98.66666666666667,
    setting: 'Closed-model round robin · DeepSeek-R1 judge',
    metrics: { doubao: 100, gpt4o: 96.0, minimax: 100 },
  },
];

function roundRobin() {
  const opponents = ['doubao', 'gpt4o', 'minimax', 'claude'];
  if (rows.length !== opponents.length) throw new Error('Incomplete closed-model tournament');
  return rows.map((r, i) => {
    const games = r.metrics;
    if (!games || Object.keys(games).length !== 3 || Object.hasOwn(games, opponents[i]))
      throw new Error('Invalid opponent list');
    let wins = 0;
    for (const [j, key] of opponents.entries()) {
      if (j === i) continue;
      const pct = games[key];
      const reverse = rows[j].metrics?.[opponents[i]];
      if (reverse === undefined || pct + reverse !== 100 || pct < 0 || pct > 100 || !Number.isInteger(pct / 2))
        throw new Error('Expected a complete pair of 50-session results');
      wins += pct / 2;
    }
    const score = (100 * wins) / 150;
    if (Math.abs(score - r.score) > 1e-10) throw new Error('Inconsistent tournament result');
    return { ...r, score };
  });
}

const board: Leaderboard = {
  benchmark: 'characterarena',
  url: 'https://aclanthology.org/2025.findings-emnlp.18/',
  feed: 'https://aclanthology.org/2025.findings-emnlp.18.pdf',
  terms: 'The authors publish these results in the ACL Anthology.',
  static: 'paper',
  headline:
    'We calculate each win rate over 150 sessions against three opponents. Each pair plays 50 sessions. DeepSeek-R1 judges the closed-model tournament.',
  parts: {
    doubao: { name: 'Against Doubao-PRO-Character', unit: '%', better: 'higher', group: 'Opponent' },
    gpt4o: {
      name: 'Against GPT-4o (CharacterArena, unspecified date)',
      unit: '%',
      better: 'higher',
      group: 'Opponent',
    },
    minimax: { name: 'Against MiniMax-abab5.5s', unit: '%', better: 'higher', group: 'Opponent' },
    claude: { name: 'Against Claude 3.7 Sonnet', unit: '%', better: 'higher', group: 'Opponent' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '2463447ab96e2757fe2e22b0bad36500037b0a67fcf9064b09f02f6af2521845',
      roundRobin(),
    );
  },
};
export default board;
