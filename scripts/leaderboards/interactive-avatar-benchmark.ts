import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://newmeasure.ai/interaction-arena';

// This study compares full products. Pair this reader with productScope: 'product-only'.
// The publication day is known, but the authors do not date individual runs.
const board: Leaderboard = {
  benchmark: 'interactive-avatar-benchmark',
  url,
  feed: url,
  static: 'paper',
  terms: 'New Measure publishes these aggregate comparisons in its December 10, 2026 study of five avatar products.',
  headline: 'Synthesia anchors the Elo scale at 1,000. Each other product faced only Synthesia in the study of 303 blind comparisons.',
  harnesses: 'system',
  stats: {
    wins: { name: 'Wins against Synthesia', unit: 'count', better: 'higher' },
    ties: { name: 'Ties against Synthesia', unit: 'count' },
    losses: { name: 'Losses against Synthesia', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const page = await fetchText(url);
    const articles = [...page.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)];
    const article = articles[0]?.[1] ?? '';
    const body = text(article);
    // The chart labels include both sides of the comparison. A changed study needs a new review.
    if (articles.length !== 1 || !text(page).includes('Published Dec 10, 2026') ||
        createHash('sha256').update(body).digest('hex') !== 'dfe262e92145a09c187b8f32f18b846c524e168e740c8f0c07717cc3d3e6f1d5') {
      throw new Error('New Measure changed the article, comparison or product configurations');
    }
    const stacks = tables(article)[0].map(row => row.map(cell => cell.text));
    if (stacks.length !== 6 || stacks[0].join('|') !== 'Provider|Avatar|Language model|Voice') {
      throw new Error('New Measure provider table changed');
    }
    const result: LeaderboardRow[] = [];
    let rounds = 0;
    for (const [i, [model, avatar, language, voice]] of stacks.slice(1).entries()) {
      const rating = body.match(new RegExp('(?:^| )' + (i + 1) + ' ' + model + ' (1,000|[0-9]{3}) '));
      if (!rating) throw new Error('Missing overall Elo for ' + model);
      const row: LeaderboardRow = {
        model,
        harness: 'Full avatar product',
        setting: 'Avatar ' + avatar + ' · Language model ' + language + ' · Voice ' + voice,
        score: Number(rating[1].replace(',', '')),
        link: url,
      };
      if (i > 0) {
        // The source lists Synthesia's wins first. Store each opponent's own result.
        const record = body.match(new RegExp(' ' + model + ' (\\d+)–(\\d+)–(\\d+) (\\d+)%'));
        if (!record) throw new Error('Missing head-to-head record for ' + model);
        const [, losses, ties, wins] = record.map(Number);
        row.metrics = { wins, ties, losses };
        rounds += wins + ties + losses;
      }
      result.push(row);
    }
    if (result[0].model !== 'Synthesia' || result[0].score !== 1000 || rounds !== 303) {
      throw new Error('Unexpected anchor or round count');
    }
    return result;
  },
};
export default board;
