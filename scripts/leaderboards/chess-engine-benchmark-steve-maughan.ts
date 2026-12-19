// Steve Maughan rates chess engines that models write in 24 hours by their tournament Elo. The README reports game counts, win scores and 95% intervals.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const FEED = "https://raw.githubusercontent.com/stevemaughan/chess-engine-benchmark/main/README.md";
const board: Leaderboard = {
  benchmark: "chess-engine-benchmark-steve-maughan",
  url: "https://github.com/stevemaughan/chess-engine-benchmark#results-so-far",
  feed: FEED,
  terms: "The repository lists no score reuse license. https://github.com/stevemaughan/chess-engine-benchmark The raw file host has no robots.txt.",
  stats: { gameScore: { name: 'Game score', unit: '%', better: 'higher' } },
  aliases: { 'Astra 6': 'gpt-6-astra' },
  async fetch() {
    const source = await fetchText(FEED);
    const results = markdownTables(source).filter(t => t[0].join('|') === 'Engine|Model|Elo|95% CI|Games|Score|Repository');
    if (results.length !== 1 || results[0].length < 10) throw new Error('Missing or duplicated chess engine Elo table');
    const seen = new Set<string>();
    const links = new Set<string>();
    // The shared Markdown helper drops link targets. Check the original cell in the same row.
    const original = source.split(/\r?\n/).filter(line => line.trim().startsWith('|'))
      .map(line => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    const rows = results[0].slice(1).map(cells => {
      const [engine, model, elo, ci, games, result, repository] = cells;
      const score = Number(elo);
      const margin = Number(ci?.slice(1));
      // The author published the rating before the Astra 6.3 engine repository.
      // Cite the results table only for this exact missing-link notice.
      const pending = engine === 'Astra 6.3 chess 24hrs' && model === 'Astra 6.3' && repository === 'not yet published';
      const link = pending ? board.url : 'https://github.com/stevemaughan/' + repository;
      const raw = original.filter(row => row[0] === engine && row[1] === model);
      const reference = pending ? repository : '[' + repository + '](' + link + ')';
      if (cells.length !== 7 || !engine || !model || seen.has(model) || !/^[1-9]\d*$/.test(elo) ||
          !/^±[1-9]\d*$/.test(ci) || !/^[1-9]\d*$/.test(games) || !/^\d+(?:\.\d+)?%$/.test(result) ||
          ![score, margin, Number(games)].every(Number.isSafeInteger) || parseFloat(result) > 100 ||
          raw.length !== 1 || raw[0].length !== 7 || raw[0][6] !== reference || links.has(link.toLowerCase()) ||
          (!pending && !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repository)))
        throw new Error('Invalid engine Elo for ' + model);
      seen.add(model);
      links.add(link.toLowerCase());
      return { model, score, low: score - margin, high: score + margin, trials: Number(games), link, metrics: { gameScore: parseFloat(result) } };
    });
    for (const name of ['Claude Fable 5', 'Claude Fable 5.1', 'Claude Fable 5.2', 'Claude Sonnet 5', 'Claude Sonnet 5.5',
      'Claude Opus 5', 'Claude Opus 5.5', 'Claude Haiku 5.5', 'Astra 6', 'Astra 6.3', 'Gemini 4 Neon']) {
      if (!seen.has(name)) throw new Error('Missing chess engine result for ' + name);
    }
    return rows;
  },
};
export default board;
