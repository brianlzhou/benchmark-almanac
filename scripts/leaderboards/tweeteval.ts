// TweetEval evaluates Twitter-specific NLP across seven classification tasks: Emoji, Emotion,
// Hate, Irony, Offensive, Sentiment and Stance. Reads the official GitHub README leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://github.com/cardiffnlp/tweeteval';
const feed = 'https://raw.githubusercontent.com/cardiffnlp/tweeteval/main/README.md';

const cleanNum = (s: string) => Number(s.replace(/\*/g, '').trim());

const board: Leaderboard = {
  benchmark: 'tweeteval',
  url,
  feed,
  terms: 'Cardiff NLP publishes the TweetEval leaderboard table in its public GitHub repository README.',
  parts: {
    emoji: { name: 'Emoji', unit: '%' },
    emotion: { name: 'Emotion', unit: '%' },
    hate: { name: 'Hate', unit: '%' },
    irony: { name: 'Irony', unit: '%' },
    offensive: { name: 'Offensive', unit: '%' },
    sentiment: { name: 'Sentiment', unit: '%' },
    stance: { name: 'Stance', unit: '%' },
  },
  async fetch() {
    const md = await (await fetch(feed)).text();
    const section = md.split('# TweetEval: Leaderboard')[1]?.split('**Note***')[0];
    if (!section) throw new Error('Missing TweetEval leaderboard section');
    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 10 || cells[0] === 'Model' || /^-+$/.test(cells[0])) continue;
      const model = cells[0].replace(/\*/g, '').trim();
      const vals = cells.slice(1, 9).map(cleanNum);
      if (!model || vals.some((v) => !Number.isFinite(v))) continue;
      const link = cells[9]?.match(/\((https?:\/\/[^)]+)\)/)?.[1];
      rows.push({
        model,
        score: vals[7],
        ...(link ? { link } : {}),
        metrics: {
          emoji: vals[0],
          emotion: vals[1],
          hate: vals[2],
          irony: vals[3],
          offensive: vals[4],
          sentiment: vals[5],
          stance: vals[6],
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
