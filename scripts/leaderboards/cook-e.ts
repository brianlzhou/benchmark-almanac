import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const url = 'https://worv-ai.github.io/COOK-E/leaderboard.html';
const tasks = ['sandwich', 'canape', 'fruit-skewer', 'smores', 'cleanup'];
const taskNames = ['Sandwich', 'Canapé', 'Fruit skewer', "S’mores", 'Cleanup'];
const modes = ['free-off', 'free-on', 'aware-off', 'aware-on'];
const modeNames = ['Latency free, communication off', 'Latency free, communication on',
  'Latency aware, communication off', 'Latency aware, communication on'];
const original = ['GPT-6 Astra', 'Gemini 4 Argon', 'Claude Opus 5.5', 'Claude Fable 5.2', 'MolmoAct 2', 'π0.5',
  'MolmoAct 2 + GPT-6 Astra', 'π0.5 + GPT-6 Astra', 'MolmoAct 2 + Planner', 'π0.5 + Planner'];

export function kitchenFeed(page: string): string {
  const src = [...page.matchAll(/<script\b[^>]*\bsrc=["']([^"']*leaderboard-board\.js[^"']*)["']/gi)];
  if (src.length !== 1 || !/^leaderboard-board\.js(?:\?v=[\w-]+)?$/.test(src[0][1])) throw new Error('Unexpected COOK-E data file');
  return new URL(src[0][1], url).href;
}

interface Run { all: number[]; tasks: Record<string, number[]> }
interface Policy { name: string; org: string; open: boolean; pending: boolean; type: string; modes: Record<string, Run | null> }
interface Kitchen { tasks: { id: string }[]; pooled: string[]; modes: string[]; models: Policy[]; runs: number }

// Array order is S, B, W, number of runs, C, D, R. The board stores W, C and D as fractions.
function checked(values: number[], n: number) {
  if (!Array.isArray(values) || values.length !== 7 || !values.every(Number.isFinite) || values[3] !== n ||
      values[1] < 0 || values[2] < 0 || values[6] < 0 || [4, 5].some(i => values[i] < 0 || values[i] > 1))
    throw new Error('Invalid COOK-E measure or trial count');
  return values;
}

function parseKitchen(source: string) {
  const match = source.trim().match(/^window\.BOARD\s*=\s*(\{[\s\S]*\})\s*;?$/);
  if (!match) throw new Error('Missing COOK-E board data');
  const data: Kitchen = JSON.parse(match[1]);
  if (data.pooled.join() !== tasks.join() || data.tasks.map(t => t.id).join() !== tasks.join() ||
      data.modes.join() !== ['avg', ...modes].join()) throw new Error('COOK-E task or mode set changed');
  const seen = new Set<string>();
  let total = 0;
  const policies = data.models.filter(p => p.pending !== true);
  const rows: LeaderboardRow[] = policies.map(p => {
    if (typeof p.name !== 'string' || !p.name.trim() || seen.has(p.name) || p.pending !== false || Object.keys(p.modes).length !== 5)
      throw new Error('Invalid or repeated COOK-E policy');
    seen.add(p.name);
    if (!['VLA', 'Agent', 'VLA + agent', 'VLA + planner'].includes(p.type) ||
        typeof p.open !== 'boolean' || typeof p.org !== 'string' || !p.org.trim())
      throw new Error('COOK-E policy details changed');
    const standalone = p.type === 'VLA';
    const active = modes.filter(m => !standalone || m.endsWith('-off'));
    if (!p.modes.avg || modes.some(m => active.includes(m) ? !p.modes[m] : p.modes[m] !== null))
      throw new Error('COOK-E lost a mode');
    const count = 25 * active.length;
    const [score, burden, delay, trials, contribution, completion, response] = checked(p.modes.avg.all, count);
    total += trials;
    const metrics: Record<string, number> = { burden, delay, contribution, completion, response };
    for (const m of [...active, 'avg']) {
      const run = p.modes[m]!;
      const n = m === 'avg' ? count : 25;
      const s = checked(run.all, n)[0];
      if (m !== 'avg') metrics[m] = s;
      if (Object.keys(run.tasks).length !== tasks.length) throw new Error('COOK-E task count changed');
      for (const id of tasks) {
        const task = checked(run.tasks[id], n / 5);
        if (m === 'avg') metrics[id] = task[0];
      }
    }
    const models = p.name.endsWith(' + GPT-6 Astra') ? p.name.split(' + ') : undefined;
    return { model: p.name, models, open: p.open, agentOrg: p.org, score, trials, metrics, preserveScorePrecision: true as const,
      setting: standalone ? 'Both latency modes, no communication' : 'Both latency and communication modes' };
  });
  if (total !== data.runs || original.some(name => !seen.has(name))) throw new Error('COOK-E run or policy coverage changed');
  return { rows, policies };
}

export function kitchenResults(source: string): LeaderboardRow[] {
  return parseKitchen(source).rows;
}

const columns: MeasureColumn[] = [
  { name: 'Team efficiency', definition: 'Progress over time. One human scores 0 and two humans score 1.', unit: 'score', better: 'higher', kind: 'score' },
  { name: 'Human burden', definition: 'Work left to the human relative to working alone.', unit: 'ratio', better: 'lower', kind: 'stat' },
  { name: 'Human delay', definition: 'Time lost to the robot as a fraction of the time a human needs alone.', unit: 'fraction', better: 'lower', kind: 'stat' },
  { name: 'Runs', definition: 'Simulation episodes in this result.', unit: 'runs', better: null, kind: 'stat' },
  { name: 'Robot contribution', definition: 'Fraction of completed subtasks that the robot performed.', unit: 'fraction', better: 'higher', kind: 'stat' },
  { name: 'Completion', definition: 'Fraction of episodes that finished within the time limit.', unit: 'fraction', better: 'higher', kind: 'stat' },
  { name: 'Robot response', definition: 'Time per decision, using the median for each episode.', unit: 'seconds', better: 'lower', kind: 'stat' },
];

// The leaderboard row already holds the pooled average. The remaining cells
// describe one mode, one task or both. Keep the published arrays in source order.
export function kitchenSnapshot(source: string, resolve: (name: string) => string | undefined, retrieved: string) {
  const { rows, policies } = parseKitchen(source);
  const tables: MeasureTable[] = ['all', ...tasks].map((task, i) => ({
    key: 'board-' + task,
    title: i === 0 ? 'Simulation by mode across all five tasks' : taskNames[i - 1] + ' by mode',
    source: url, retrieved, columns,
    locator: 'leaderboard-board.js, models[].modes, ' + (i === 0 ? 'all' : 'tasks.' + task),
    condition: 'The authors ran five episodes per task in each available mode. Standalone robot policies run without communication only.',
    rows: policies.flatMap(p => {
      const model = p.name.includes(' + ') ? undefined : resolve(p.name);
      return (i === 0 ? modes : ['avg', ...modes]).flatMap(m => {
        const run = p.modes[m];
        if (!run) return [];
        const setting = m === 'avg' ? 'Available modes combined' : modeNames[modes.indexOf(m)];
        return [{ label: p.name, ...(model ? { model } : {}), setting, values: i === 0 ? run.all : run.tasks[task] }];
      });
    }),
  }));
  return { rows, tables: { 'cook-e': tables } };
}

async function load() {
  return fetchText(kitchenFeed(await fetchText(url)));
}

export default {
  benchmark: 'cook-e', url, feed: url,
  terms: 'The COOK-E authors publish aggregate results on GitHub Pages and license their code under MIT. The reader parses the data as JSON.',
  headline: 'Team efficiency S comes from the published simulation average. Standalone robot policies use the two modes without communication. The site also displays a separate collaboration score.',
  parts: {
    ...Object.fromEntries(tasks.map((id, i) => [id, { name: taskNames[i], group: 'Task' }])),
    ...Object.fromEntries(modes.map((id, i) => [id, { name: modeNames[i], group: 'Mode' }])),
  },
  stats: {
    burden: { name: 'Human burden', unit: 'score', better: 'lower', note: 'Ratio to the work of a human acting alone.' },
    delay: { name: 'Human delay', unit: 'score', better: 'lower', note: 'Fraction of the completion time of a human acting alone.' },
    contribution: { name: 'Robot contribution', unit: 'score', better: 'higher', note: 'Fraction of completed subtasks performed by the robot.' },
    completion: { name: 'Episode completion', unit: 'score', better: 'higher', note: 'Fraction of successful episodes.' },
    response: { name: 'Robot response time', unit: 'seconds', better: 'lower' },
  },
  exactMetrics: [...tasks, ...modes, 'burden', 'delay', 'contribution', 'completion', 'response'],
  async fetchWithTables(resolve, retrieved) { return kitchenSnapshot(await load(), resolve, retrieved); },
  async fetch() { return kitchenResults(await load()); },
} satisfies Leaderboard;
