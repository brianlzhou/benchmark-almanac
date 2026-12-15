// Surge AI blind coding evaluation (1-5 human rating): published in Mistral Large 4's launch announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const PAGE = 'https://mistral.ai/news/mistral-large-4/';

const board: Leaderboard = {
  benchmark: 'surge-ai-blind-coding-evaluation',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (Surge AI blind coding evaluation section)`,
  terms: 'Public Mistral AI launch post reporting Surge AI blind human evaluation ratings. Benchmark Almanac credits Mistral AI and Surge AI and links the source.',
  aliases: {
    'ML4 Preview': 'mistral-large-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const body = text(await fetchText(PAGE));
    const m = body.match(/ML4 Preview ranked second of five models \(([\d.]+)\), ahead of Kimi K3 \(([\d.]+)\), GLM-5\.3 \(([\d.]+)\) and GLM-5\.2 \(([\d.]+)\), and behind only Claude Opus 5 \(([\d.]+)\)/);
    if (!m) throw new Error('Surge AI blind coding ratings missing');
    return [
      { model: 'Claude Opus 5', score: Number(m[5]) },
      { model: 'ML4 Preview', score: Number(m[1]) },
      { model: 'GLM-5.3', score: Number(m[3]) },
      { model: 'Kimi K3', score: Number(m[2]) },
      { model: 'GLM-5.2', score: Number(m[4]) },
    ];
  },
};

export default board;
