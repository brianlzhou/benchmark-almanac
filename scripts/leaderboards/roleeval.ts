// RoleEval (KDD 2024): bilingual role knowledge benchmark across Celebrities, Anime and Comics, Movies and TV, Games, and Fiction.
// Reads the live 5-shot RoleEval-Global leaderboard Markdown table from github.com/Magnetic2014/RoleEval/README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://github.com/Magnetic2014/RoleEval#leaderboard-5-shot';
const FEED = 'https://raw.githubusercontent.com/Magnetic2014/RoleEval/main/README.md';

const clean = (s: string) => s.replace(/\*+/g, '').trim();

const board: Leaderboard = {
  benchmark: 'roleeval',
  url: URL,
  feed: FEED,
  terms: 'Public open-source leaderboard table published in github.com/Magnetic2014/RoleEval.',
  aliases: {
    'GPT-4-1106': 'gpt-4-turbo-nov-2023',
    'GPT-4-0613': 'gpt-4-jun-2023',
    'GPT-3.5-1106': 'gpt-3-5-turbo-nov-2023',
    'GPT-3.5-0613': 'gpt-3-5-turbo-jun-2023',
  },
  parts: {
    celebrities: { name: 'Celebrities', group: 'Domain' },
    animeComics: { name: 'Anime and Comics', group: 'Domain' },
    moviesTv: { name: 'Movies and TV Series', group: 'Domain' },
    games: { name: 'Games', group: 'Domain' },
    fiction: { name: 'Fiction', group: 'Domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split(/\r?\n/);
    const startIdx = lines.findIndex((l) => /\|\s*\*\*Model\*\*/i.test(l) && /Celebrities/i.test(l) && /Avg\./i.test(l));
    if (startIdx < 0) throw new Error('RoleEval leaderboard table not found in README');
    const rows: LeaderboardRow[] = [];
    for (let i = startIdx + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map(clean);
      if (cells.length < 7) continue;
      const rawModel = cells[0];
      const nums = cells.slice(1, 7).map(Number);
      if (!rawModel || nums.some((n) => !Number.isFinite(n))) continue;
      rows.push({
        model: guardUndated(rawModel),
        setting: '5-shot, RoleEval-Global',
        score: nums[5],
        metrics: {
          celebrities: nums[0],
          animeComics: nums[1],
          moviesTv: nums[2],
          games: nums[3],
          fiction: nums[4],
        },
      });
    }
    if (rows.length < 15) throw new Error(`RoleEval returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
