// Figure 1 switched from six standardized scores to five compute multipliers on December 21.
// The earlier edition keeps its own pinned source, model rows and scale.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText } from '../lib/util.ts';
import { literal, mean, recipeScores } from '../lib/boards/game-autoresearch.ts';

const base = 'https://raw.githubusercontent.com/gameautoresearch/gameautoresearch.github.io/main/external-website/src/posts/autoresearch/';
const tasks = {
  polytopiaEmpty: 'Polytopia, empty file', polytopiaRecipes: 'Polytopia, starter',
  pokemon: 'Pokémon 3v3', generals: 'Generals.io tournament', hex: 'Hex 13×13',
};
type Values = Record<string, number>;
export type Performance = {
  empty: Values; starter: Values; pokemon: Values; generals: Values; hex: Values;
  offset: number; reference: string[]; anchors: Values; slopes: Values;
};
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review Game Autoresearch compute advantage: ' + what);
}

function unique(rows: [string, number][], name: string) {
  check(rows.every(([model, n]) => typeof model === 'string' && model.trim() && Number.isFinite(n)) &&
    new Set(rows.map(([model]) => model)).size === rows.length, name);
  return Object.fromEntries(rows);
}

export function rankTraining(data: Performance): LeaderboardRow[] {
  const { empty, starter, pokemon, generals, hex, offset, reference, anchors, slopes } = data;
  const models = Object.keys(starter);
  const fields = [empty, starter, pokemon, generals, hex];
  // The December 23 refit keeps ten reference models and adds five complete entries after Astra.
  const reviewed = [...reference, 'GPT-6.3 Astra', 'Claude Opus 5.6', 'Gemini Helium',
    'DeepSeek V4.1 Flash 1214', 'Tencent Hy4', 'DeepSeek V4 Pro'];
  check(reference.length === 10 && new Set(reviewed).size === 16 &&
    reviewed.every(model => models.includes(model)), 'reviewed participants');
  check(models.length === 16 && fields.every(scores => models.every(model => Number.isFinite(scores[model]))),
    'every ranked model must have all five tasks');
  check(Number.isFinite(offset) && models.every(model => starter[model] > 0 && pokemon[model] > 0 &&
    pokemon[model] < 100 && empty[model] < 568.43 + offset), 'raw values');
  const emptyMult = (model: string) => ((568.43 + offset) / (568.43 + offset - empty[model])) ** (1 / 0.28036);
  const pokemonElo = (model: string) => {
    const p = Math.min(Math.max(pokemon[model] / 100, 1e-6), 1 - 1e-6);
    return 400 * Math.log10(p / (1 - p));
  };
  const geometric = (fn: (model: string) => number) => Math.exp(mean(reference.map(model => Math.log(fn(model)))));
  // The authors fix the reference population. A changed baseline must never silently rescale the ranking.
  const refit: Values = {
    poly_empty_starter_gmean: geometric(emptyMult),
    recipe8_starter_gmean: geometric(model => starter[model]),
    poke_mean_elo: mean(reference.map(pokemonElo)),
    generals_mean_elo: mean(reference.map(model => generals[model])),
    hex_mean_elo: mean(reference.map(model => hex[model])),
  };
  check(Object.keys(refit).every(k => Math.abs(refit[k] - anchors[k]) < 1e-4), 'reference means');
  check(slopes.poke === 25.37 && slopes.generals_t === 140 && slopes.hex === 164.4, 'Elo per doubling');

  return models.map(model => {
    const parts = {
      polytopiaEmpty: emptyMult(model) / anchors.poly_empty_starter_gmean,
      polytopiaRecipes: starter[model] / anchors.recipe8_starter_gmean,
      pokemon: 2 ** ((pokemonElo(model) - anchors.poke_mean_elo) / slopes.poke),
      generals: 2 ** ((generals[model] - anchors.generals_mean_elo) / slopes.generals_t),
      hex: 2 ** ((hex[model] - anchors.hex_mean_elo) / slopes.hex),
    };
    const logs = Object.values(parts).map(Math.log);
    const mu = mean(logs);
    const se = Math.sqrt(logs.reduce((sum, x) => sum + (x - mu) ** 2, 0) / (logs.length - 1) / logs.length);
    const score = Math.exp(mu), low = Math.exp(mu - se), high = Math.exp(mu + se);
    check(Object.values(parts).every(n => n > 0 && Number.isFinite(n)) && low > 0 && Number.isFinite(high), model);
    return {
      model, harness: 'Terminus-2', score, low, high, preserveSourceNumbers: true as const,
      metrics: {
        ...parts, emptyElo: empty[model], emptyStarter: emptyMult(model), recipeStarter: starter[model],
        pokemonScore: pokemon[model], pokemonElo: pokemonElo(model), generalsElo: generals[model], hexElo: hex[model],
      },
    };
  }).sort((a, b) => b.score - a.score);
}

interface Trial {
  model: string; cell: string; broken: boolean; budgetUsd: number; spentUsd: number; researchHours: number;
  seedMultipliers: number[]; finals1h: number[];
  multiplier1h: number | null; lo8?: number; hi8?: number; curve: { hours: number; elo: number }[];
}

// These are the costs of individual research recipes. No row gives the total cost of an agent.
export function recipeRow(r: Trial, starterHours: (elo: number) => number, resolve: (s: string) => string | undefined): MeasureRow {
  const label = r.model === 'Opus 5.5' ? 'Claude Opus 5.5' : r.model;
  const model = resolve(label);
  const values = [r.budgetUsd, r.spentUsd, r.researchHours];
  check(model && r.cell && values.every(n => Number.isFinite(n) && n >= 0) && Array.isArray(r.curve), 'recipe costs');
  const end = r.curve.at(-1);
  const count = r.broken ? 0 : 2;
  check([r.seedMultipliers, r.finals1h].every(ns => Array.isArray(ns) && ns.length === count && ns.every(Number.isFinite)) &&
    r.seedMultipliers.every(n => n > 0), 'one-hour training seeds');
  if (r.broken === true) {
    check(!r.curve.length && r.multiplier1h === null, 'failed recipe');
  } else {
    check(r.broken === false && end?.hours === 8 && Number.isFinite(end.elo) &&
      r.multiplier1h !== null && Number.isFinite(r.multiplier1h) && r.multiplier1h > 0 &&
      typeof r.lo8 === 'number' && Number.isFinite(r.lo8) && r.lo8 <= end.elo &&
      typeof r.hi8 === 'number' && Number.isFinite(r.hi8) && r.hi8 >= end.elo, 'training interval');
    const multiplier = starterHours(end.elo) / 8;
    check(Number.isFinite(multiplier) && multiplier > 0, 'starter comparison');
    // The authors round the seeds separately. Retain the reported multiplier as its own value.
    values.push(r.multiplier1h, end.elo, r.lo8, r.hi8, Number(multiplier.toPrecision(10)), ...r.seedMultipliers, ...r.finals1h);
  }
  return { label, model, setting: r.cell, values };
}

function budgetTables(cells: Trial[], starterHours: (elo: number) => number, resolve: (s: string) => string | undefined, retrieved: string): MeasureTable[] {
  const valid: MeasureRow[] = [], failed: MeasureRow[] = [];
  for (const r of cells) (r.broken ? failed : valid).push(recipeRow(r, starterHours, resolve));
  check(valid.length === 47 && failed.length === 4, 'completed and failed recipes');
  const source = base + 'budget.json';
  const costs: MeasureColumn[] = [
    { name: 'Budget', definition: 'Published research GPU budget.', kind: 'stat', unit: 'USD', better: null },
    { name: 'Spend', definition: 'Actual research GPU spend.', kind: 'stat', unit: 'USD', better: null },
    { name: 'Research time', definition: 'Research hours in the budget table.', kind: 'stat', unit: 'hours', better: null },
  ];
  return [{
    key: 'polytopia-budgets', title: 'Polytopia · training by research budget', source,
    locator: 'recipes and fill, one-hour multiplier and eight-hour final.', retrieved,
    condition: 'The authors record 47 completed recipes across the original budget experiment and nine additions. Training multipliers compare a recipe with the unmodified starter.',
    note: 'The original experiment includes recipes without a research phase. The headline excludes these zero-shot recipes.',
    columns: [...costs,
      { name: '1 h', definition: 'Starter training time divided by one hour.', kind: 'score', unit: '×', better: 'higher' },
      { name: '8 h', definition: 'Final rating.', kind: 'score', unit: 'Elo', better: 'higher' },
      { name: '8 h · lower', definition: 'The lower limit of the reported interval.', kind: 'stat', unit: 'Elo', better: null },
      { name: '8 h · upper', definition: 'The upper limit of the reported interval.', kind: 'stat', unit: 'Elo', better: null },
      { name: '8 h multiplier', definition: 'Starter training time divided by eight hours.', kind: 'score', unit: '×', better: 'higher' },
      { name: 'Seed 1 · 1 h', definition: 'First reported one-hour training multiplier.', kind: 'score', unit: '×', better: 'higher' },
      { name: 'Seed 2 · 1 h', definition: 'Second reported one-hour training multiplier.', kind: 'score', unit: '×', better: 'higher' },
      { name: 'Final 1 · 1 h', definition: 'First reported final rating at one hour.', kind: 'score', unit: 'Elo', better: 'higher' },
      { name: 'Final 2 · 1 h', definition: 'Second reported final rating at one hour.', kind: 'score', unit: 'Elo', better: 'higher' },
    ], rows: valid,
  }, {
    key: 'polytopia-crashes', title: 'Polytopia · research costs for failed recipes', source,
    locator: 'recipes, broken flag.', retrieved,
    condition: 'Four recipes failed during training. The headline assigns 0.5× to each failed researched recipe. This table reports costs only.',
    columns: costs, rows: failed,
  }];
}

export function readTraining(files: string[]) {
  const [figure, curve, raw, budget, poly, tournament, hex] = files;
  // These two files define the estimators and the required task set. Read literals only.
  const hash = (s: string) => createHash('sha256').update(s).digest('hex');
  check(hash(figure) === '6f51ea3b2d8fb2ff2dbf76faae1859d177716ed80f6a0fce657f0fe6fe8f0128' &&
    hash(curve) === 'b692246a190d171f7cf113c385d7e313f63efbdd1206ad5c169c5f46316f5ef0', 'scoring rules');
  const { models, refs } = JSON.parse(poly) as { models: { label: string; final: { elo: number } }[]; refs: Values };
  const tasks = (JSON.parse(raw) as { tasks: { id: string; scores: Values }[] }).tasks.filter(t => t.id === 'poke');
  const generals = (JSON.parse(tournament) as { rows: { model: string; elo: number }[] }).rows;
  const panel = (JSON.parse(hex) as { models: { model: string; elo: number }[] }).models;
  check(tasks.length === 1 && models.length === 24 && generals.length === 24 && panel.length === 16 &&
    Object.keys(tasks[0].scores).length === 23, 'task population');
  check(models.every(r => generals.some(g => g.model === r.label) &&
    (r.label === 'Meta Muse Wonder' || Number.isFinite(tasks[0].scores[r.label]))), 'tournament and task participants');
  const b = JSON.parse(budget) as { starter: unknown[]; recipes: Trial[]; fill: Trial[] };
  const cells = [...b.recipes, ...b.fill];
  check(b.starter.length === 59 && b.recipes.length === 42 && b.fill.length === 9 &&
    new Set(cells.map(r => JSON.stringify([r.model, r.cell]))).size === 51, 'research budgets');
  const { scores, starterHours } = recipeScores(figure, curve, budget);
  const rows = rankTraining({
    empty: unique(models.map(r => [r.label, r.final.elo]), 'Polytopia'),
    starter: scores, pokemon: tasks[0].scores,
    generals: unique(generals.map(r => [r.model, r.elo]), 'Generals'),
    hex: unique(panel.map(r => [r.model, r.elo]), 'Hex'),
    offset: (refs['starter-65m'] + 207.9 + refs['starter-200m']) / 2,
    reference: literal(figure, 'REFERENCE_MODELS') as string[],
    anchors: literal(figure, 'ANCHORS') as Values, slopes: literal(figure, 'ELO_PER_DOUBLING') as Values,
  });
  return { rows, cells, starterHours };
}

async function readBoard() {
  const files = ['TopScore.tsx', 'CostMultiplier.tsx', 'top-scores.json', 'budget.json', 'polytopia13.json', 'generals-tournament.json', 'hex13.json'];
  return readTraining(await Promise.all(files.map(file => fetchText(base + file))));
}

const board: Leaderboard = {
  benchmark: 'game-autoresearch-bench-compute',
  url: 'https://gameautoresearch.github.io/#results',
  feed: base + 'TopScore.tsx',
  terms: 'Game Autoresearch Bench publishes the scoring rules and aggregate chart data under the MIT license.',
  reference: ['Terminus-2'],
  headline: 'Geometric mean of five training-compute multipliers against ten reference models. Generals uses the 24-network tournament. Whiskers show one geometric standard error across tasks. Forecasting is separate.',
  parts: tasks,
  stats: {
    emptyElo: { name: 'Polytopia empty file, Elo', unit: 'elo', better: 'higher' },
    emptyStarter: { name: 'Polytopia empty file vs starter', unit: 'speedup', better: 'higher' },
    recipeStarter: { name: 'Polytopia recipe vs starter', unit: 'speedup', better: 'higher' },
    pokemonScore: { name: 'Pokémon score against starter', unit: '%', better: 'higher' },
    pokemonElo: { name: 'Pokémon vs starter, Elo', unit: 'elo', better: 'higher' },
    generalsElo: { name: 'Generals tournament Elo', unit: 'elo', better: 'higher' },
    hexElo: { name: 'Hex panel Elo', unit: 'elo', better: 'higher' },
  },
  async fetch() { return (await readBoard()).rows; },
  async fetchWithTables(resolve, retrieved) {
    const { rows, cells, starterHours } = await readBoard();
    return { rows, tables: { 'game-autoresearch-bench-compute': budgetTables(cells, starterHours, resolve, retrieved) } };
  },
};
export default board;
