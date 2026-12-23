import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/homerquan/BoardGameBench/HEAD/README.md';
const games = {
  connectFour: 'Connect Four', gomoku: 'Gomoku', breakthrough: 'Breakthrough', dotsAndBoxes: 'Dots & Boxes',
  othello6: 'Othello 6×6', othello8: 'Othello 8×8', hex: 'Hex',
};

// The combined table omits the original date and the Spark serving stack. Carry those
// details only for the same measurements as the earlier README.
// https://github.com/homerquan/BoardGameBench/blob/2766f834c9cfc405dda22326d0e1ec1f28883945/README.md#benchmark-results
const historical = new Map([
  ['Spark|Muse Glimmer 30B NVFP4 + DFlash', '70|5|65|0|0|16.59/70|23.70|264.5'],
  ['OpenRouter|Inkling Small (Free)', '70|2|67|1|3|15.22/70|21.74|255.2'],
  ['OpenRouter|LFM 2.5 2.6B (Free)', '70|1|69|0|24|7.55/70|10.79|150.7'],
]);
const required = [...historical.keys(), 'Ollama|Nemotron 3 33B', 'Ollama|Nemotron 3 Super', 'Ollama|Gemma 4 8B',
  'Docker Model Runner|Inkling 2 Mini (Q4_K_M)', 'vLLM, Spark|NemoChonk Nano 95B', 'vLLM, Spark|Muse Glimmer 1.5 30B NVFP4'];

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review BoardGameBench ' + field);
}
const decimal = (s: string) => /^\d+\.\d{2}$/.test(s) && Number(s) <= 100;

export function readBoardGameBench(markdown: string): LeaderboardRow[] {
  const readme = markdown.replace(/\r\n/g, '\n');
  const sections = readme.split(/^## Results\n/m);
  const result = sections[1]?.split(/^## /m, 1)[0];
  check(sections.length === 2 && result && [
    '# BoardGameBench\n', 'BRI (BoardGameBench Reasoning Index)',
    '1000 × (0.70 × weighted arithmetic mean + 0.30 × weighted geometric mean + consistency bonus)',
    '10 rounds per game (70 games per model)',
  ].every(s => sections[0].includes(s)) && result.includes('10-round-per-game runs (70 games each) on the default curriculum') &&
    result.includes('Normalized per-game scores (0–100, 10 games each)'), 'scoring and scope');
  const tables = markdownTables(result);
  const [overall, breakdown] = tables;
  check(tables.length === 2 &&
    overall[0].join('|') === 'Model|Setup|Games|Wins|Losses|Draws|Forfeits|Raw Score|Normalized|BRI' &&
    breakdown[0].join('|') === ['Model', ...Object.values(games)].join('|'), 'table columns');

  const perGame = new Map<string, number[]>();
  for (const [name, ...cells] of breakdown.slice(1)) {
    check(name && !perGame.has(name) && cells.length === 7 && cells.every(decimal), 'game scores');
    perGame.set(name, cells.map(Number));
  }
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const cells of overall.slice(1)) {
    const [label, setup, count, wins, losses, draws, forfeits, raw, normalized, bri] = cells;
    const id = setup + '|' + label;
    const prior = historical.get(id);
    check(label && !seen.has(id) && (prior ? cells.slice(2).join('|') === prior :
      ['Ollama', 'Docker Model Runner', 'vLLM, Spark'].includes(setup)), 'model and setup');
    seen.add(id);
    check(cells.length === 10 && count === '70' && [wins, losses, draws, forfeits].every(n => /^\d+$/.test(n)) &&
      +wins + +losses + +draws === 70 && +forfeits <= +losses &&
      /^\d+\.\d{2}\/70$/.test(raw) && decimal(normalized) && /^\d+\.\d$/.test(bri) && +bri <= 1000, 'results');
    const metrics: Record<string, number> = { wins: +wins, losses: +losses, draws: +draws, forfeits: +forfeits,
      raw: Number(raw.split('/')[0]), normalized: +normalized };
    // Both columns are rounded independently to hundredths.
    check(Math.abs(metrics.raw - metrics.normalized * 0.7) <= 0.008501, 'normalization');
    if (setup === 'vLLM, Spark') {
      const name = label === 'Muse Glimmer 1.5 30B NVFP4' ? 'Muse Glimmer 1.5 30B' : label;
      const values = perGame.get(name);
      check(values && Math.abs(values.reduce((a, b) => a + b, 0) / 7 - metrics.normalized) <= 0.010001, 'game coverage');
      for (const [i, key] of Object.keys(games).entries()) metrics[key] = values[i];
      perGame.delete(name);
    }
    const model = setup === 'Ollama' ? label + ' (Ollama)' : setup === 'Spark' ? label + ' on Spark' : label;
    // A resolved model displays the catalog name. Keep each quantization visible on the board.
    const setting = label === 'Muse Glimmer 1.5 30B NVFP4' ? setup + ' · NVFP4' :
      label === 'Inkling 2 Mini (Q4_K_M)' ? setup + ' · Q4_K_M' :
      setup === 'Spark' ? 'Ollama' : setup === 'OpenRouter' ? 'OpenRouter free tier' : setup;
    rows.push({ model, setting, score: +bri, trials: 70, metrics, ...(setup === 'OpenRouter' && { date: '2026-10-16' }) });
  }
  check(!perGame.size && required.every(key => seen.has(key)), 'missing runs or extra game rows');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'boardgamebench-homer-quan',
  url: 'https://github.com/homerquan/BoardGameBench#results',
  feed,
  terms: 'The repository uses the MIT License. https://github.com/homerquan/BoardGameBench/blob/main/LICENSE The feed host returns no robots.txt.',
  headline: 'The BoardGameBench Reasoning Index combines weighted arithmetic and geometric means with a consistency bonus. Hardware and serving setups vary.',
  parts: Object.fromEntries(Object.entries(games).map(([key, name]) => [
    key, { name, unit: 'score', note: 'Normalized score out of 100 across ten games.' },
  ])),
  stats: {
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    draws: { name: 'Draws', unit: 'count' },
    forfeits: { name: 'Forfeits', unit: 'count', better: 'lower' },
    raw: { name: 'Raw score', unit: 'score', better: 'higher' },
    normalized: { name: 'Normalized score', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Muse Glimmer 1.5 30B NVFP4': 'muse-glimmer-1-5', 'Inkling 2 Mini (Q4_K_M)': 'inkling-2-mini',
    'Muse Glimmer 30B NVFP4 + DFlash on Spark': 'muse-glimmer', 'Inkling Small (Free)': 'inkling-small',
    'LFM 2.5 2.6B (Free)': 'lfm2-5-2-6b', 'Nemotron 3 Super (Ollama)': 'nemotron-3-super',
  },
  fetch: async () => readBoardGameBench(await fetchText(feed)),
};
export default board;
