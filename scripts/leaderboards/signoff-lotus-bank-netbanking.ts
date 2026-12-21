// Signoff's 50-task public release compares complete systems. No task files or traces are needed.
import { preservePublishedResults } from '../lib/boards/preserve-published-results.ts';
import { makeResolver } from '../lib/models.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { publishedJSON, readPublicFiles, requireField, requireText } from '../lib/boards/published-values.ts';

const dataset = 'https://huggingface.co/datasets/signoff-space/lotus-bank-netbanking-50';
const feed = dataset + '/raw/main/results/summary.json';
const readme = dataset + '/raw/main/README.md';
const models = ['Gemma 4 31B', 'Gemini 3.8 Flash'];
const harnesses = ['Sightline', 'Browser Use', 'Terminus-KIRA'];
const fields = ['cost_per_pass_usd', 'cost_per_task_usd', 'harness', 'mean_turns', 'median_runtime_sec', 'model', 'pass_rate', 'passed', 'tasks'];
const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

export function signoffRows(body: string, card: string): LeaderboardRow[] {
  requireText(card, [
    'Tasks, tests and results: **CC BY 4.0**', '**300 graded agent runs**',
    'One graded run per task and pairing, 1,800 s limit.',
    'Signoff keeps a separate private held-out set for official scores.',
    '([krafton-ai/KIRA](https://github.com/krafton-ai/KIRA), commit 652dacb)',
  ]);
  const results = card.split(/^## Results\s*$/m);
  requireField(results.length === 2, 'Signoff results section');
  const table = results[1].split(/^## /m)[0].split(/\r?\n/).filter(line => line.startsWith('|'));
  const header = '| Harness | Model | Passed (of 50) | Cost / task | Cost / pass | Median time |';
  const raw = publishedJSON(body);
  requireField(Array.isArray(raw) && raw.length === models.length * harnesses.length &&
    table.length === raw.length + 2 && table[0] === header, 'Signoff matrix');
  const seen = new Set<string>();
  return raw.map((item): LeaderboardRow => {
    requireField(item && Object.keys(item).sort().join() === fields.join(), 'Signoff summary fields');
    const { harness, model, passed, tasks, pass_rate: score, cost_per_task_usd: cost,
      cost_per_pass_usd: costPerPass, median_runtime_sec: medianSeconds, mean_turns: meanTurns } = item;
    const key = harness + '|' + model;
    requireField(models.includes(model) && harnesses.includes(harness) && !seen.has(key), 'Signoff system');
    seen.add(key);
    requireField(tasks === 50 && Number.isInteger(passed) && passed > 0 && passed <= tasks &&
      score === passed * 2, 'Signoff pass rate');
    requireField(positive(cost) && positive(costPerPass) && positive(meanTurns) &&
      Number.isInteger(medianSeconds) && medianSeconds > 0 && medianSeconds <= 1800, 'Signoff cost or runtime');
    // Both costs in the file are rounded to four decimal places. The README shows three.
    requireField(Math.abs(costPerPass * passed - cost * tasks) <= 0.00005 * (passed + tasks) + 1e-9, 'Signoff cost per pass');
    const match = table.slice(2).map(line => line.replaceAll('**', '').split('|').slice(1, -1).map(s => s.trim()))
      .find(([h, m]) => h === harness && m === model);
    const agrees = (price: string, value: number) => /^\$\d+\.\d{3}$/.test(price) && Math.abs(Number(price.slice(1)) - value) <= 0.00050001;
    requireField(match?.length === 6 && match[2] === String(passed) && agrees(match[3], cost) &&
      agrees(match[4], costPerPass) && match[5] === medianSeconds + ' s', 'Signoff README comparison');
    // The unqualified catalog alias for Terminus-KIRA currently belongs to Terminus 2.
    return {
      model, harness: harness === 'Terminus-KIRA' ? 'Terminus-KIRA (652dacb)' : harness,
      score, trials: 1, cost, metrics: { passed, tasks, costPerPass, medianSeconds, meanTurns },
      preserveSourceNumbers: true, preserveCostPrecision: true,
    };
  });
}

const board: Leaderboard = {
  benchmark: 'signoff-lotus-bank-netbanking', url: dataset + '#results', feed: feed + ' + ' + readme,
  terms: 'Signoff Research Lab releases the public results under CC BY 4.0. Hugging Face robots.txt allows both public files.',
  headline: 'Each system made one attempt on each of the 50 public tasks. Signoff keeps a separate private set for official scores.',
  harnesses: 'system',
  stats: {
    passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    tasks: { name: 'Tasks attempted', unit: 'count' },
    costPerPass: { name: 'Cost per pass', unit: 'usd', better: 'lower' },
    medianSeconds: { name: 'Median runtime', unit: 'seconds', better: 'lower' },
    meanTurns: { name: 'Mean turns per task', unit: 'count' },
  },
  async fetch() {
    const [body, card] = await readPublicFiles(feed, readme);
    const rows = signoffRows(body, card);
    const resolve = makeResolver(board.aliases);
    preservePublishedResults(board.benchmark, rows, model => resolve(model)?.id);
    return rows;
  },
};
export default board;
