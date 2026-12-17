import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import { bodyHooks, fetchText } from '../util.ts';

const url = 'https://tadamcz.com/oeis-open/';
const feed = url + 'results.json';
const editions = {
  full: { id: 'oeis-open', size: 492, budget: 50 },
  lite: { id: 'oeis-open-lite', size: 100, budget: 200 },
};
const agents = { base: 'Base agent', deep: 'DeepAgent', lit: 'Literature' };
type Edition = keyof typeof editions;
type Variant = keyof typeof agents;

interface Run {
  id: string; set: Edition; budget: number; variant: Variant; modelKey: string;
  model: string; label: string; attempts: number; accepted: number; cost: number;
}
interface Attempt {
  id: string; conjectureId: string; runId: string; accepted: boolean;
  settlement: 'proved' | 'disproved' | null; cost: number; tokens: number; stage: string;
}
interface Results {
  stats: { attempts: number; acceptedAttempts: number; uniqueConjectures: number; uniqueResolved: number; totalCost: number };
  runs: Run[]; attempts: Attempt[]; conjectures: Record<string, { id: string }>;
}

// Preserve the original cohorts even if a new model replaces a missing row.
const initial = new Map([
  ['ant', 'Claude Opus 4.8'], ['gdm', 'Gemini 3.5 Flash'], ['oai', 'GPT-5.5'],
  ['fable', 'Claude Fable 5'], ['grok46', 'Grok 4.6'], ['sol', 'GPT-5.6 Sol'],
  ['gemini31pro', 'Gemini 3.1 Pro'], ['fable51', 'Claude Fable 5.1'], ['gpt6astra', 'GPT-6 Astra'],
]);
const core = ['ant', 'gdm', 'oai'];
const comparator = new Set(['gemini31pro', 'fable51', 'gpt6astra']);
const required = {
  full: { base: [...core, 'gemini31pro'] },
  lite: { base: [...initial.keys()], deep: core, lit: core },
};
const name = (x: string) => typeof x === 'string' && x.length > 0 && x === x.trim();
const agrees = (value: number, sum: number) => Number.isFinite(value) && Math.abs(value - sum) < 1e-6;

// Omit the proofs and task text. Use the published run totals only after checking each
// conjecture occurs once in the right set and every accepted attempt has a verdict.
export function oeisRuns(data: Results) {
  const { runs, attempts, conjectures, stats } = data;
  const ids = Object.keys(conjectures);
  if (ids.length !== editions.full.size || ids.some(id => !name(id) || conjectures[id].id !== id) ||
      !Array.isArray(runs) || !Array.isArray(attempts)) throw new Error('Check OEIS Open inventory');

  const grouped = new Map<string, Attempt[]>();
  const models = new Map(initial);
  const keys = new Set<string>();
  for (const r of runs) {
    const key = [r.set, r.variant, r.modelKey].join('/');
    if (!name(r.id) || grouped.has(r.id) || keys.has(key) || !name(r.modelKey) || !/^[a-z0-9_-]+$/.test(r.modelKey) ||
        !name(r.model) || (models.has(r.modelKey) && models.get(r.modelKey) !== r.model) ||
        !Object.hasOwn(editions, r.set) || !Object.hasOwn(agents, r.variant) ||
        (r.set === 'full' && r.variant !== 'base') || r.label !== r.model + ' · ' + agents[r.variant] ||
        r.budget !== editions[r.set].budget || r.attempts !== editions[r.set].size) {
      throw new Error('Check OEIS Open run, agent or budget');
    }
    models.set(r.modelKey, r.model);
    keys.add(key);
    grouped.set(r.id, []);
  }
  if (new Set(models.values()).size !== models.size) throw new Error('Repeated OEIS Open model');
  for (const [set, variants] of Object.entries(required)) {
    for (const [variant, cohort] of Object.entries(variants)) {
      if (cohort.some(model => !keys.has([set, variant, model].join('/')))) throw new Error('Missing OEIS Open run');
    }
  }

  const seen = new Set<string>(), solved = new Set<string>(), lite = new Set<string>();
  let accepted = 0, total = 0;
  for (const a of attempts) {
    const entries = grouped.get(a.runId);
    if (!entries || !name(a.id) || seen.has(a.id) || !name(a.conjectureId) || !Object.hasOwn(conjectures, a.conjectureId) ||
        !name(a.stage) || typeof a.accepted !== 'boolean' ||
        (a.accepted ? a.settlement !== 'proved' && a.settlement !== 'disproved' : a.settlement !== null) ||
        !Number.isFinite(a.cost) || a.cost < 0 || !Number.isSafeInteger(a.tokens) || a.tokens < 0) {
      throw new Error('Check OEIS Open attempt');
    }
    entries.push(a);
    seen.add(a.id);
    total += a.cost;
    if (a.accepted) { solved.add(a.conjectureId); accepted++; }
  }
  if (stats.uniqueConjectures !== ids.length || stats.uniqueResolved !== solved.size ||
      stats.attempts !== seen.size || stats.acceptedAttempts !== accepted || !agrees(stats.totalCost, total)) {
    throw new Error('Check OEIS Open totals');
  }

  return runs.map(run => {
    const entries = grouped.get(run.id)!;
    const tasks = new Set(entries.map(x => x.conjectureId));
    if (run.set === 'lite') for (const task of tasks) lite.add(task);
    const proved = entries.filter(x => x.settlement === 'proved').length;
    const disproved = entries.filter(x => x.settlement === 'disproved').length;
    const unscored = entries.filter(x => x.stage === 'unscored').length;
    const totalTokens = entries.reduce((n, x) => n + x.tokens, 0);
    if (tasks.size !== run.attempts || entries.length !== run.attempts || lite.size > editions.lite.size ||
        run.accepted !== proved + disproved || !agrees(run.cost, entries.reduce((n, x) => n + x.cost, 0)) ||
        !Number.isSafeInteger(totalTokens)) throw new Error('Check OEIS Open tasks or run totals');

    const checkers = new Set<string>();
    for (const { stage, accepted } of entries) {
      const checker = stage.split('_')[0];
      if (/^(safeverify|comparator)(_(timeout|resource|output_limit))?$/.test(stage)) checkers.add(checker);
      else if (!/^(compile_submission(_[a-z]+)?|submission_oversize|unscored)$/.test(stage)) throw new Error('Unknown OEIS Open stage');
      if (accepted && stage !== 'safeverify' && stage !== 'comparator') throw new Error('Invalid OEIS Open acceptance');
    }
    if (checkers.size !== 1 || (initial.has(run.modelKey) && checkers.has('comparator') !== comparator.has(run.modelKey))) {
      throw new Error('Check OEIS Open verifier');
    }
    const checker = checkers.has('safeverify') ? 'SafeVerify' : 'Comparator';
    return { run, checker, proved, disproved, unscored, totalTokens };
  });
}

type Checked = ReturnType<typeof oeisRuns>;
export function oeisRows(runs: Checked, set: Edition): LeaderboardRow[] {
  return runs.filter(({ run }) => run.set === set && run.variant === 'base').map(
    ({ run, checker, proved, disproved, unscored, totalTokens }) => ({
      model: run.model, score: run.accepted, cost: run.cost, preserveCostPrecision: true,
      setting: 'Base agent · ' + checker + ' · $' + run.budget + ' cap',
      metrics: { proved, disproved, attempts: run.attempts, unscored, budget: run.budget, totalTokens },
    }),
  );
}

// The explorer ranks only base agents. A higher score under a different agent
// must not become a model's best base score.
export function oeisVariants(runs: Checked, resolve: (name: string) => string | undefined, retrieved: string): MeasureTables {
  return {
    'oeis-open-lite': [{
      key: 'explorer-variants', title: 'Lite with DeepAgent and literature access',
      source: url, locator: 'Results explorer, Lite runs with the DeepAgent and Literature settings',
      retrieved, condition: 'Each run covers 100 conjectures with a $200 cap per attempt. The agent and proof checker appear beside each model.',
      note: 'The explorer reports total cost for each run. Token counts sum the reported counts across all attempts.',
      columns: [
        { name: 'Resolved', definition: 'Accepted proofs and disproofs.', unit: 'count', better: 'higher', kind: 'score' },
        { name: 'Proved', definition: 'Accepted proofs.', unit: 'count', better: null, kind: 'stat' },
        { name: 'Disproved', definition: 'Accepted disproofs.', unit: 'count', better: null, kind: 'stat' },
        { name: 'Unscored', definition: 'Attempts the explorer marks as unscored.', unit: 'count', better: null, kind: 'stat' },
        { name: 'Run cost', definition: 'Cost of the entire run in US dollars.', unit: 'usd', better: 'lower', kind: 'stat' },
        { name: 'Run tokens', definition: 'All tokens across the run.', unit: 'tokens', better: null, kind: 'stat' },
      ],
      rows: runs.filter(({ run }) => run.set === 'lite' && run.variant !== 'base').map(
        ({ run, checker, proved, disproved, unscored, totalTokens }) => {
          const model = resolve(run.model);
          return {
            label: run.model, ...(model && { model }), setting: agents[run.variant] + ' · ' + checker,
            values: [run.accepted, proved, disproved, unscored, run.cost, totalTokens],
          };
        },
      ),
    }],
  };
}

// Both readers use the same capture within one sync. Report its fields to the
// per-board field watch on both reads.
let capture: Promise<string> | undefined;
async function load() {
  const cached = capture;
  capture ??= fetchText(feed).catch(error => { capture = undefined; throw error; });
  const body = await capture;
  if (cached) for (const hook of bodyHooks) hook(feed, body);
  return oeisRuns(JSON.parse(body));
}

export function oeisOpen(set: Edition): Leaderboard {
  const { id, size, budget } = editions[set];
  const board: Leaderboard = {
    benchmark: id, url, feed, costPer: 'run', exactMetrics: ['totalTokens'],
    terms: 'The author publishes the run totals and verification outcomes in a public JSON file for the results explorer.',
    headline: 'The base agent gets one attempt per conjecture. The score counts accepted proofs and disproofs out of ' + size +
      ' with a $' + budget + ' cap per attempt. The proof checker varies by run.',
    stats: {
      proved: { name: 'Proved', unit: 'count', note: 'Accepted proofs.' },
      disproved: { name: 'Disproved', unit: 'count', note: 'Accepted disproofs.' },
      attempts: { name: 'Attempts', unit: 'count', note: 'One attempt per conjecture, including unscored attempts.' },
      unscored: { name: 'Unscored', unit: 'count', note: 'Attempts the explorer marks as unscored. They contribute no accepted solution.' },
      budget: { name: 'Spending cap', unit: 'usd', note: 'Budget per conjecture.' },
      totalTokens: { name: 'Run tokens', unit: 'tokens', note: 'Sum of the token counts across all attempts.' },
    },
    fetch: async () => oeisRows(await load(), set),
  };
  if (set === 'lite') board.fetchWithTables = async (resolve, retrieved) => {
    const runs = await load();
    return { rows: oeisRows(runs, set), tables: oeisVariants(runs, resolve, retrieved) };
  };
  return board;
}
