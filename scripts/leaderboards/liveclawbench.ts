// LiveClawBench on mosi-ai.github.io. The leaderboard page is static HTML whose first table lists Rank |
// Model | Overall Avg Score | Best Score | Runs. The overall average over runs (0 to 100) is the score. The
// model cell holds the model name over its maker, so only the first line is kept. The reader lives in
// visulogic.ts. Best Score, the best single run, is kept as `best`.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { readTable } from './visulogic.ts';

const URL = 'https://mosi-ai.github.io/LiveClawBench/leaderboard/';

const board: Leaderboard = {
  benchmark: 'liveclawbench',
  url: URL,
  feed: `${URL} (leaderboard table)`,
  terms: 'Static GitHub Pages site with no robots.txt and no terms; the scores are cited to the LiveClawBench authors.',
  stats:{best:{name:'Best score',unit:'%',better:'higher'}},
  aliases: {},
  parts: { deepResearch: { name: 'Deep Research & Report', unit: '%', better: 'higher' } },
  async fetch() {
    const html = await fetchText(URL);
    const category = 'Deep Research & Report';
    const table = tables(html).find(t => t[0]?.some(c => c.text === category));
    if (!table || table[0][0].text !== 'Model') throw new Error('Missing category scores');
    const index = table[0].findIndex(c => c.text === category);
    const scores = new Map<string, number>();
    for (const row of table.slice(1)) {
      if (scores.has(row[0].text)) throw new Error('Duplicate LiveClawBench model');
      if (/^\d+(?:\.\d+)?$/.test(row[index]?.text)) scores.set(row[0].text, Number(row[index].text));
    }
    return readTable(html, {
      model: /^Model$/i,
      score: /^Overall Avg Score/i,
      // Read Runs through the shared table helper, then promote it to row trials.
      metrics: { best: /^Best Score/i, runs: /^Runs/i },
      name: (c) => text(c.html.match(/<div[^>]*>([^<]+)<\/div>/)?.[1] ?? c.text),
    }).map((row) => ({
      ...row,
      trials: row.metrics?.runs,
      metrics: {
        ...Object.fromEntries(Object.entries(row.metrics ?? {}).filter(([key]) => key !== 'runs')),
        ...(scores.has(row.model) ? { deepResearch: scores.get(row.model)! } : {}),
      },
    }));
  },
};
export default board;
