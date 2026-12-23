import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { tables, text, type Cell } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://robot-replica.org/vla-replica';
const tasks = {
  bread: 'Put bread on plate', coaster: 'Put bowl on coaster', stack: 'Stack block on block',
  collect: 'Put all blocks into box', towel: 'Fold towel', oven: 'Open oven', erase: 'Erase whiteboard',
  pepper: 'Shake pepper n times', lift: 'Lift bowl n times', button: 'Press button n times',
};
const zeroTasks = [tasks.coaster, tasks.towel, tasks.erase, tasks.button, tasks.collect];
const controls = ['ACT', 'DiT-D', 'DiT-F'];
const policies = [...controls, 'SmolVLA', 'X-VLA', 'π₀', 'π₀.₅', 'MolmoAct2-SO100_101', 'GR00T N1.7'];
const zeroModels = ['GPT-6.2 Astra', 'Gemini-4 Neon', 'Claude Fable 5.2'];

function section(html: string, id: string): string {
  const pieces = html.split('id="so101-' + id + '"');
  if (pieces.length !== 2 || !pieces[1].includes('</section>')) throw new Error('VLA-Replica section changed: ' + id);
  return pieces[1].split('</section>')[0];
}

function shape(grid: Cell[][], header: string[]) {
  if (!grid?.length || grid.some(row => row.length !== header.length) ||
      grid[0].some((cell, i) => cell.text !== header[i])) throw new Error('VLA-Replica columns changed');
}

// A two-decimal fraction gives an integer percentage, including 1.00.
function percent(raw: string): number {
  if (!/^(?:0\.\d\d|1\.00)$/.test(raw)) throw new Error('Invalid VLA-Replica fraction: ' + raw);
  return Number(raw.replace('.', ''));
}

function pair(cell: Cell): [number, number] {
  const values = cell.text.split(' ± ');
  if (values.length !== 2) throw new Error('Missing VLA-Replica deviation');
  const mean = percent(values[0]), sd = percent(values[1]);
  // Three success rates between 0 and 1 have sample SD at most 1 / sqrt(3).
  if (sd > 58 || ((mean === 0 || mean === 100) && sd !== 0)) throw new Error('Invalid VLA-Replica deviation');
  return [mean, sd];
}

function count(value: string): number {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error('Invalid VLA-Replica count');
  return Number(value);
}

// The parameter table lists methods across columns, in a different order from the ranking.
function training(grid: Cell[][]) {
  const fields = ['Parameter', 'Training type', 'Dataset size', 'Batch size', 'Training steps', 'GPUs',
    'GPU type', 'Action chunk size', 'Number of action steps', 'Vision encoder', 'Implementation', 'Learning rate'];
  if (grid.length !== fields.length || grid.some((row, i) => row[0]?.text !== fields[i] || row.length !== grid[0].length))
    throw new Error('VLA-Replica training fields changed');
  const models = grid[0].slice(1).map(c => c.text);
  if (new Set(models).size !== models.length || policies.some(name => !models.includes(name)))
    throw new Error('VLA-Replica policies changed');
  return new Map(models.map((model, i) => {
    const [, type, dataset, batch, steps, gpus, , chunk, actions] = grid.map(row => row[i + 1].text);
    const stepsK = /^([1-9]\d*)K$/.exec(steps);
    if (!model || type !== (controls.includes(model) ? 'From scratch' : 'Fine-tuning') ||
        dataset !== '500 demos' || !stepsK) throw new Error('VLA-Replica training protocol changed');
    return [model, { demonstrations: 500, batch: count(batch), steps: count(stepsK[1] + '000'),
      gpus: count(gpus), chunk: count(chunk), actions: count(actions) }];
  }));
}

function inDistribution(part: string): LeaderboardRow[] {
  const protocol = text(part.split('<table')[0]);
  const [grid, parameters, ...extra] = tables(part);
  const switches = [...part.matchAll(/<button class="active">([\s\S]*?)<\/button>/g)].map(m => text(m[1]));
  if (!protocol.includes('500 demonstrations, 50 per training task') ||
      !protocol.includes('10 in-distribution (ID) and 8 out-of-distribution (OOD) tasks') ||
      !protocol.includes('15 trials across three rounds of five predefined scenes') ||
      !protocol.includes('completes the instructed task and returns to its home pose') ||
      !protocol.includes('mean and standard deviation across rounds for each task’s success rate and for the overall average') ||
      switches.join('|') !== 'VLA-Replica- ID|Average' || !parameters || extra.length)
    throw new Error('VLA-Replica ID protocol changed');
  shape(grid, ['Rank', 'Method', 'Average', ...Object.values(tasks), 'Video']);
  const configs = training(parameters);
  let previous = 100;
  const rows = grid.slice(1).map((row, i) => {
    const method = /^<span>([^<>]+)<\/span><a href="#ref-(\d+)" aria-label="Reference \2">\2<\/a>$/.exec(row[1].html);
    const model = method && text(method[1]);
    const config = model && configs.get(model);
    if (!model || !config || row[0].text !== String(i + 1) || row.at(-1)?.text !== 'Run 1 Run 2 Run 3')
      throw new Error('Invalid VLA-Replica ID row');
    configs.delete(model);
    const [score, sd] = pair(row[2]);
    if (score > previous) throw new Error('VLA-Replica ID rank changed');
    previous = score;
    const metrics: Record<string, number> = { sd, ...config };
    let sum = 0;
    for (const [j, key] of Object.keys(tasks).entries()) {
      [metrics[key], metrics[key + 'Sd']] = pair(row[j + 3]);
      sum += metrics[key];
    }
    // Both the average and the individual tasks are rounded. Keep the reported average.
    if (Math.abs(sum / Object.keys(tasks).length - score) > 1) throw new Error('Inconsistent VLA-Replica ID average');
    // The project trains these policies locally. Its source names the starting models.
    const scratch = controls.includes(model);
    const label = model + (scratch ? ' (VLA-Replica from scratch)' : ' (VLA-Replica fine-tune)');
    const setting = (scratch ? 'From scratch' : 'Fine-tuning') + ', in-distribution, 500 demonstrations';
    return { model: label, setting, score, metrics };
  });
  if (configs.size) throw new Error('Missing VLA-Replica ID row');
  return rows;
}

function zeroShot(part: string, resolve: (name: string) => string | undefined, retrieved: string): MeasureTable {
  const protocol = text(part.split('<table')[0]);
  const [grid, ...extra] = tables(part);
  if (!protocol.includes('high reasoning effort on five tasks from the SO-101 OOD set, with five predefined scenes per task') ||
      !protocol.includes('shared robot control interface') || !protocol.includes('average across the five tasks') || extra.length)
    throw new Error('VLA-Replica zero-shot protocol changed');
  shape(grid, ['Model', ...zeroTasks, 'Avg.', 'Avg. runtime', 'Video']);
  if (grid[0][7].attrs.title !== 'Average full episode runtime, including inference')
    throw new Error('VLA-Replica runtime definition changed');
  const labels = new Set<string>();
  const rows = grid.slice(1).map(row => {
    const reference = /^([^<]+)(?:<!-- -->)?\s*<sup><a [^>]*href="#zero-shot-ref-(\d+)"[^>]*>([\s\S]+)<\/a><\/sup>$/.exec(row[0].html);
    const label = reference && text(reference[1]);
    const minutes = /^(\d+) min$/.exec(row[7].text);
    if (!label || !reference || text(reference[3]).replace(/\s/g, '') !== '[' + reference[2] + ']' ||
        labels.has(label) || !minutes || !row[8].text.includes('Watch rollouts')) throw new Error('Invalid VLA-Replica zero-shot row');
    labels.add(label);
    const rates = row.slice(1, 6).map(cell => percent(cell.text));
    const average = percent(row[6].text);
    if (rates.some(v => v % 20) || rates.reduce((a, b) => a + b) !== 5 * average)
      throw new Error('Inconsistent VLA-Replica zero-shot rates');
    const model = resolve(label);
    return { label, ...(model && { model }), values: [average, ...rates, count(minutes[1])] };
  });
  if (zeroModels.some(name => !labels.has(name))) throw new Error('Missing VLA-Replica zero-shot model');
  return {
    key: 'so101-zero-shot', title: 'SO-101 zero-shot results', source: url, retrieved,
    locator: 'Leaderboard, Zero-shot, five task columns, Avg. and Avg. runtime',
    condition: 'Models use high reasoning effort and a shared control interface without task-specific training or access to demonstrations. An evaluator scores five scenes per task.',
    note: 'The board calls these five tasks out of distribution and includes Erase whiteboard. The paper omits that task from its eight-task transfer test.',
    columns: [
      { name: 'Average', definition: 'Mean success rate across five tasks with five scenes each.', unit: '%', kind: 'score', better: 'higher' },
      ...zeroTasks.map(name => ({ name, definition: 'Success rate across five scenes for this task.', unit: '%', kind: 'score' as const, better: 'higher' as const })),
      { name: 'Average episode runtime', definition: 'Mean duration of a full episode, including inference.', unit: 'minutes', kind: 'stat', better: 'lower' },
    ],
    rows,
  };
}

async function read(resolve: (name: string) => string | undefined, retrieved: string) {
  const html = await fetchText(url);
  if (!text(html).includes('without task-specific training or access to those demonstrations'))
    throw new Error('VLA-Replica demonstration access changed');
  const rows = inDistribution(section(html, 'fine-tuning'));
  const zero = zeroShot(section(html, 'zero-shot'), resolve, retrieved);
  return { rows, tables: { 'vla-replica': [zero] } };
}

const board: Leaderboard = {
  benchmark: 'vla-replica',
  url,
  feed: url + ' (SO-101 fine-tuning, default ID table and training parameters, plus the separate zero-shot table)',
  terms: 'Public HTML summary table. The host returns 404 for robots.txt. The project and board pages link no additional usage terms.',
  headline: 'The project averages ten tasks over three rounds of five scenes per task. It fine-tunes six policies and trains three controls from scratch. Each uses 500 demonstrations.',
  parts: tasks,
  stats: {
    sd: { name: 'Standard deviation across rounds', unit: '%' },
    ...Object.fromEntries(Object.entries(tasks).map(([key, name]) =>
      [key + 'Sd', { name: name + ' standard deviation across rounds', unit: '%' }])),
    demonstrations: { name: 'Training demonstrations', unit: 'count' },
    batch: { name: 'Training batch size', unit: 'count' },
    steps: { name: 'Training steps', unit: 'count' },
    gpus: { name: 'Training GPUs', unit: 'count' },
    chunk: { name: 'Action chunk size', unit: 'count' },
    actions: { name: 'Number of action steps', unit: 'count' },
  },
  fetchWithTables: read,
  async fetch() { return (await read(() => undefined, '')).rows; },
};
export default board;
