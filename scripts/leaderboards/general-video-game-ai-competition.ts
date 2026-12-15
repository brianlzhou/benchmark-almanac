// Perez et al., IEEE TCIAIG, 2014 competition. Only Table IV reports the
// blind test. The organizers deliberately call the ten test games G-1 to G-10.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://repository.essex.ac.uk/14619/1/GVGAI2014Competition.pdf';
const prior = {
  training: ['Aliens', 'Boulderdash', 'Butterflies', 'Chase', 'Frogs', 'Missile Command',
    'Portals', 'Sokoban', 'Survive Zombies', 'Zelda'],
  validation: ['Camel Race', 'Digdug', 'Firestorms', 'Infection', 'Firecaster', 'Overload',
    'Pacman', 'Seaquest', 'Whackamole', 'Eggomania'],
};
const stats: Record<string, BoardStat> = {
  testRank: { name: 'Final position', unit: 'count', better: 'lower', note: 'Table IV ranks all 18 controllers, including reference bots.' },
  victories: { name: 'Victories in 500 test plays', unit: 'count', better: 'higher' },
};
for (const [key, names] of Object.entries(prior)) {
  const prefix = key === 'training' ? 'Training' : 'Validation';
  stats[key + 'Rank'] = { name: prefix + ' position', unit: 'count', better: 'lower' };
  stats[key + 'Points'] = { name: prefix + ' points', unit: 'score', better: 'higher' };
  stats[key + 'Wins'] = { name: prefix + ' victories in 50 plays', unit: 'count', better: 'higher' };
  names.forEach((name, j) => {
    stats[key + (j + 1)] = { name: prefix + ' points, ' + name, unit: 'score', better: 'higher' };
  });
}

// Controller descriptions in §V. A dagger marks a sample controller.
// The organizers' Random control, Tichau's fixed USE action and LCU 14's
// hand-coded rules are excluded. The three sample search algorithms remain.
const methods = new Map([
  ['adrienctx', 'Open Loop Expectimax Tree Search (OLETS)'],
  ['JinJerry', 'One-level tree and Monte Carlo rollouts'],
  ['SampleMCTS', 'Sample Monte Carlo Tree Search'],
  ['Shmokin', 'A* with Monte Carlo Tree Search fallback'],
  ['Normal MCTS', 'Modified UCB1 tree policy'],
  ['culim', 'Q-learning'],
  ['MMbot', 'Monte Carlo Tree Search with variable-length macro-actions'],
  ['TESTGAG', 'Genetic algorithm with distance-based state evaluation'],
  ['Yraid', 'Genetic algorithm with online learning'],
  ['T2Thompson', 'A* and steepest-ascent hill climbing'],
  ['MnMCTS', 'Monte Carlo Tree Search with a learned linear model'],
  ['SampleGA', 'Sample genetic algorithm'],
  ['IdealStandard', 'Tree search, online learning and A*'],
  ['OneStepLookAhead', 'Sample one-step lookahead'],
  ['levis501', 'Stochastic two-ply search'],
]);
const omit = new Set(['Random', 'Tichau', 'LCU 14']);
const samples = new Set(['SampleMCTS', 'SampleGA', 'Random', 'OneStepLookAhead']);
type Result = { rank: number, games: number[], points: number, wins: number };
function results(table: string, label: string, plays: number): Map<string, Result> {
  const [rows, caption] = table.split(/\bTABLE\s+/);
  const lines = rows.trim().split(/\n+/);
  if (!caption?.replace(/\s/g, '').startsWith(label) || lines.length !== 18) throw new Error('Changed GVGAI 2014 table ' + label);
  const output = new Map<string, Result>();
  let last = Infinity;
  for (const [j, line] of lines.entries()) {
    const values = line.trim().split(/\s+/);
    const rank = Number(values[0]);
    const username = values.slice(1, -12).join(' ');
    const name = username.replace(/†$/, '');
    const games = values.slice(-12, -2).map(Number);
    const points = Number(values.at(-2));
    const [wins, denominator] = values.at(-1)!.split('/').map(Number);
    if ((!methods.has(name) && !omit.has(name)) || output.has(name) ||
        samples.has(name) !== username.endsWith('†') || rank !== j + 1 ||
        denominator !== plays || !Number.isInteger(wins) || wins < 0 || wins > plays ||
        games.length !== 10 || games.some(v => ![25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0].includes(v)) ||
        games.reduce((a, b) => a + b, 0) !== points || points > last) throw new Error('Invalid GVGAI controller row ' + username);
    last = points;
    output.set(name, { rank, games, points, wins });
  }
  return output;
}

const board: Leaderboard = {
  benchmark: 'general-video-game-ai-competition', static: 'paper', url: feed + '#page=11', feed,
  terms: 'The University of Essex hosts the authors’ manuscript of the IEEE competition report. Repository and IEEE publication terms apply.',
  headline: 'Table IV reports total points on ten unseen games. The organizers ranked controllers within each game by victories, then score, then time.',
  parts: Object.fromEntries(Array.from({ length: 10 }, (_, i) =>
    ['game' + (i + 1), { name: 'G-' + (i + 1), group: 'Test game' }])),
  stats,
  async fetch() {
    const doc = await pdfText(feed);
    const page = doc.split('\f')[10];
    if (!doc.includes('The 2014 General Video Game Playing Competition') ||
        !doc.includes('summing up to 500 games played in total') ||
        !doc.includes('Formula-1 score system. 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1') ||
        !doc.includes('no more than 40 milliseconds') || !doc.includes('adrienctx (OLETS)') ||
        !page) throw new Error('Changed GVGAI 2014 scoring protocol');
    const blocks = page.split(/Rank\s+Username\s+G-1\s+G-2\s+G-3\s+G-4\s+G-5\s+G-6\s+G-7\s+G-8\s+G-9\s+G-10\s+Total Points\s+Victories/);
    if (blocks.length !== 4) throw new Error('Expected three 2014 GVGAI result tables');
    const training = results(blocks[1], 'IIFINALRANKINGSONTHETRAININGSET.', 50);
    const validation = results(blocks[2], 'IIIFINALRANKINGSONTHEVALIDATIONSET.', 50);
    const test = results(blocks[3], 'IVFINALRESULTSOFTHEGVGAICOMPETITION.', 500);
    const rows: LeaderboardRow[] = [];
    for (const [name, result] of test) {
      if (omit.has(name)) continue;
      const metrics: Record<string, number> = { testRank: result.rank, victories: result.wins };
      result.games.forEach((points, i) => { metrics['game' + (i + 1)] = points; });
      for (const [key, runs] of Object.entries({ training, validation })) {
        const run = runs.get(name)!;
        metrics[key + 'Rank'] = run.rank;
        metrics[key + 'Points'] = run.points;
        metrics[key + 'Wins'] = run.wins;
        run.games.forEach((points, i) => { metrics[key + (i + 1)] = points; });
      }
      rows.push({ model: name + ' (GVGAI 2014)', submitter: samples.has(name) ? 'GVGAI organizers' : name,
        setting: methods.get(name) + ', 40 ms per action, ten plays per level', score: result.points, metrics });
    }
    return checked(rows, 15);
  },
};
export default board;
