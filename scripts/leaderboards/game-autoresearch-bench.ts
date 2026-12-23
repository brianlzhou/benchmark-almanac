// Game Autoresearch Bench, Kevin Zhang and Max Bittker's benchmark of AI agents that train game-playing networks on a
// GPU budget. The headline is the page's "Overall Ranking" (Figure 1): five training tasks and forecasting, each standardized against a
// frozen reference scale (50 = the ten reference models' average, 10 points = their standard deviation), averaged
// over the tasks a model ran, with ±1 standard error across its tasks as the interval.
// The page computes Figure 1 in the browser from JSON files in its repository, so this importer repeats TopScore.tsx:
//   - Polytopia empty file, Pokémon 3v3 and forecasting come from top-scores.json, Generals from
//     generals-tournament.json and Hex 13×13 from hex13.json, as reported
//   - the Polytopia recipe task fits each model's log training-compute multiplier over the research-budget cells of
//     budget.json at 1 h and 8 h against the frozen cell offsets, then takes exp of the mean of the two effects; the 8 h
//     multiplier places each recipe's last curve point on the starter's monotone compute curve (CostMultiplier.tsx)
//   - a model needs the four required tasks to be ranked, and Generals and Hex join its average when it ran them
// The frozen constants (cell offsets, task norms, the starter curve's power-law fit) are read from the two source files,
// pinned to the final six-task edition. The current website ranks five tasks using compute multipliers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { literal, mean, recipeScores } from '../lib/boards/game-autoresearch.ts';

const PAGE = 'https://github.com/gameautoresearch/gameautoresearch.github.io/blob/94a4ffff5e77a95b6aa15d5da60c542150ee949a/external-website/src/posts/autoresearch/Post.tsx#L43-L72';
const SRC = 'https://raw.githubusercontent.com/gameautoresearch/gameautoresearch.github.io/94a4ffff5e77a95b6aa15d5da60c542150ee949a/external-website/src/posts/autoresearch/';

interface Task { id: string; scores: Record<string, number> }
const r2 = (x: number) => Math.round(x * 100) / 100;
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

const TASKS = {
  poly_empty: { part: 'polytopiaEmpty', raw: 'polytopiaEmptyGrade', name: 'Polytopia, empty file' },
  poke: { part: 'pokemon', raw: 'pokemonScore', name: 'Pokémon 3v3' },
  forecast: { part: 'forecasting', raw: 'forecastingSkill', name: 'Forecasting training runs' },
  recipe8: { part: 'polytopiaRecipes', raw: 'polytopiaRecipeMultiplier', name: 'Polytopia recipes' },
  generals_t: { part: 'generals', raw: 'generalsElo', name: 'Generals tournament' },
  hex: { part: 'hex', raw: 'hexElo', name: 'Hex 13×13' },
} as const;
type TaskId = keyof typeof TASKS;

const board: Leaderboard = {
  benchmark: 'game-autoresearch-bench',
  url: PAGE,
  static: 'paper',
  feed: `${SRC}top-scores.json`,
  terms: 'MIT-licensed public results. The December 20 archive retains the last six-task leaderboard before the scoring change.',
  reference: ['Terminus-2'],
  headline: "The December 20 ranking averages six standardized tasks. The ten reference models define a mean of 50 and a standard deviation of 10. The interval shows one standard error across tasks.",
  parts: {
    polytopiaEmpty: { name: 'Polytopia, empty file', group: 'Task', note: 'Train a Polytopia network from an empty training file, graded privately. Standardized score.' },
    polytopiaRecipes: { name: 'Polytopia recipes', group: 'Task', note: "Improve the Polytopia starter recipe on five research budgets, scored by the training compute it saves. Standardized score." },
    pokemon: { name: 'Pokémon 3v3', group: 'Task', note: 'Improve a working Pokémon Showdown starter, scored against the starter. Standardized score.' },
    generals: { name: 'Generals', group: 'Task', note: "The submitted networks' Elo in a 21-network Generals.io tournament. Standardized score." },
    hex: { name: 'Hex 13×13', group: 'Task', note: 'Improve a working AlphaZero-style Hex starter, graded against MoHex and other bots. Standardized score.' },
    forecasting: { name: 'Forecasting', group: 'Task', note: 'Predict how training recipes will do before they run, scored as skill over a blind guess. Standardized score.' },
  },
  stats: {
    polytopiaEmptyGrade: { name: 'Polytopia, empty file grade', unit: 'score', better: 'higher', note: 'Private grade from 0 to 100.' },
    polytopiaRecipeMultiplier: { name: 'Polytopia recipe compute multiplier', unit: 'speedup', better: 'higher', note: "Times the starter's training compute to reach the same strength on a typical budget cell. Research spend isn't counted." },
    pokemonScore: { name: 'Pokémon 3v3 score against the starter', unit: 'score', better: 'higher', note: 'From 0 to 100, where 50 is level with the starter.' },
    generalsElo: { name: 'Generals tournament Elo', unit: 'elo', better: 'higher', note: 'Tournament Elo with the field centered at 1000.' },
    hexElo: { name: 'Hex 13×13 panel Elo', unit: 'elo', better: 'higher', note: 'Elo against a fixed panel, where MoHex at 50,000 simulations per move is 0.' },
    forecastingSkill: { name: 'Forecasting skill', unit: 'score', better: 'higher', note: 'Skill relative to a blind guess.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [topSrc, costSrc, top, budget, generals, hex] = await Promise.all([
      fetchText(`${SRC}TopScore.tsx`), fetchText(`${SRC}CostMultiplier.tsx`),
      fetchText(`${SRC}top-scores.json`), fetchText(`${SRC}budget.json`),
      fetchText(`${SRC}generals-tournament.json`), fetchText(`${SRC}hex13.json`),
    ]);
    const REQUIRED = literal(topSrc, 'RECIPE_TASKS') as TaskId[];
    const OPTIONAL = literal(topSrc, 'OPTIONAL_TASKS') as TaskId[];
    const NORMS = literal(topSrc, 'NORMS') as Record<string, { mean: number; sd: number }>;
    const ALL = [...REQUIRED, ...OPTIONAL];
    if (ALL.some((id) => !(id in TASKS) || !NORMS[id]))
      throw new Error('Game Autoresearch Bench: the overall score changed shape');

    const scores: Partial<Record<TaskId, Record<string, number>>> = {};
    for (const t of (JSON.parse(top) as { tasks: Task[] }).tasks) if (t.id in TASKS) scores[t.id as TaskId] = t.scores;
    scores.generals_t = Object.fromEntries((JSON.parse(generals) as { rows: { model: string; elo: number }[] }).rows.map((r) => [r.model, r.elo]));
    scores.hex = Object.fromEntries((JSON.parse(hex) as { models: { model: string; elo: number }[] }).models.map((r) => [r.model, r.elo]));

    scores.recipe8 = recipeScores(topSrc, costSrc, budget).scores;

    const standardize = (id: TaskId, v: number) => 50 + (10 * ((id === 'recipe8' ? Math.log(v) : v) - NORMS[id].mean)) / NORMS[id].sd;
    const ranked = Object.keys(scores.poly_empty ?? {}).filter((m) => REQUIRED.every((id) => scores[id]?.[m] !== undefined));
    if (ranked.length !== 11 || ranked.some(m => ALL.some(id => scores[id]?.[m] === undefined))) throw new Error(`Game Autoresearch Bench: expected 11 archived models with six tasks, got ${ranked.length}`);
    return ranked.map((model) => {
      const metrics: Record<string, number> = {};
      const each: number[] = [];
      for (const id of ALL) {
        const v = scores[id]?.[model];
        if (v === undefined) continue;
        const z = standardize(id, v);
        each.push(z);
        metrics[TASKS[id].part] = r2(z);
        metrics[TASKS[id].raw] = r4(v);
      }
      const n = each.length, score = mean(each);
      const se = Math.sqrt(each.reduce((a, b) => a + (b - score) ** 2, 0) / (n - 1) / n);
      if (!Number.isFinite(score) || !Number.isFinite(se)) throw new Error(`Game Autoresearch Bench: bad result for ${model}`);
      return { model, harness: 'Terminus-2', score: r2(score), low: r2(score - se), high: r2(score + se), metrics };
    });
  },
};
export default board;
