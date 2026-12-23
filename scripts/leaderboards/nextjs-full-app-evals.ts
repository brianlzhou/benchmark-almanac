// Next.js publishes the complete table, including rows behind the page's
// "show more" control, at /evals.md. This suite uses private full applications.
import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://nextjs.org/evals.md';
const header = 'Model|Harness|Pass rate (pass@1)|Tokens (mean)|Cost (mean)|Time (mean)';

function triple(cell: string, pattern: RegExp, scale: number) {
  const match = cell.match(pattern);
  if (!match) throw new Error('Missing Next.js value or confidence interval');
  const [center, low, high] = match.slice(1).map(s => Number(s) * scale);
  if (![low, center, high].every(Number.isFinite) || low > center || center > high)
    throw new Error('Invalid Next.js confidence interval');
  return [center, low, high];
}

export function fullAppRows(source: string): LeaderboardRow[] {
  const heads = [...source.matchAll(/^## Models on (Next\.js [\w.-]+)\s*$/gm)];
  const modelTables = markdownTables(source).filter(t => t[0]?.join('|') === header);
  if (heads.length !== 1 || modelTables.length !== 1 || !source.includes('95% Wilson confidence intervals') ||
    !source.includes('Tokens include cached input')) throw new Error('Next.js full-app method or columns changed');
  const table = modelTables[0];
  const total = table.at(-1)?.[0].match(/^All (\d+) models$/);
  if (!total || Number(total[1]) !== table.length - 2 || table.length < 15)
    throw new Error('Incomplete Next.js full-app comparison');
  const seen = new Set<string>();
  return table.slice(1, -1).map(cells => {
    const [model, harness, pass, usage, price, elapsed] = cells;
    const id = JSON.stringify([model, harness]);
    if (cells.length !== 6 || !model || !harness || harness === '—' || /^All \d+ models$/.test(model) || seen.has(id))
      throw new Error('Invalid Next.js model or harness');
    seen.add(id);
    const [score, low, high, totalTokens, tokensLow, tokensHigh, cost, costLow, costHigh, latency, secondsLow, secondsHigh] =
      reported([pass, usage, price, elapsed], 1e6, 60);
    return { model, harness, score, low, high, cost, setting: heads[0][1],
      metrics: { totalTokens, tokensLow, tokensHigh, costLow, costHigh, latency, secondsLow, secondsHigh } };
  });
}

const systems = [
  ['Claude Fable 5.2', 'Claude Code'], ['Claude Opus 5.6', 'Claude Code'], ['Claude Sonnet 5.6', 'Claude Code'],
  ['GPT 6.3 Astra', 'Codex'], ['Gemini 4 Neon', 'Pi'], ['GPT 6.2 Sol', 'Codex'],
  ['DeepSeek V4.1 Flash', 'Pi'], ['GPT 6 Luna', 'Codex'], ['Claude Haiku 5.5', 'Claude Code'],
];
const releases = ['16.3.8', '16.4.6', '16.5.1', '16.5.3', '16.6.0-canary.28'];
const columns = [
  ['Pass rate', '%'], ['Mean tokens', 'million tokens'], ['Mean cost', 'USD'], ['Mean time', 'minutes'],
].flatMap(([name, unit]): MeasureColumn[] => [
  { name, definition: name + ' across the indicated runs.', unit, kind: 'stat', better: null },
  ...['Lower', 'Upper'].map((side): MeasureColumn => ({
    name: name + ' · ' + side.toLowerCase(), definition: side + ' bound of the 95% interval.', unit, kind: 'stat', better: null,
  })),
]);

// These tables retain the source units. The pooled rows cannot be derived by averaging rounded model rows.
function reported(cells: string[], tokenScale = 1, timeScale = 1): number[] {
  const [pass, usage, price, elapsed] = cells;
  const rate = triple(pass, /^(\d+)% \((\d+)%[–-](\d+)%\)$/, 1);
  const tokens = triple(usage, /^(\d+(?:\.\d+)?)M \((\d+(?:\.\d+)?)M[–-](\d+(?:\.\d+)?)M\)$/, tokenScale);
  const cost = triple(price, /^\$(\d+(?:\.\d+)?) \(\$(\d+(?:\.\d+)?)[–-]\$(\d+(?:\.\d+)?)\)$/, 1);
  const minutes = triple(elapsed, /^(\d+(?:\.\d+)?) min \((\d+(?:\.\d+)?) min[–-](\d+(?:\.\d+)?) min\)$/, timeScale);
  if (rate[2] > 100 || tokens[0] <= 0 || minutes[0] <= 0) throw new Error('Invalid Next.js full-app measurement');
  return [...rate, ...tokens, ...cost, ...minutes];
}

export function fullAppSnapshot(source: string) {
  const parts = source.replace(/\r\n/g, '\n').split(/^## /m);
  const [intro, modelSection, releaseSection, scoring] = parts;
  if (parts.length !== 4 || intro.match(/^.*Last updated:.*$/gm)?.join() !== '- **Last updated:** December 22, 2026' ||
      !modelSection.startsWith('Models on Next.js 16.5\n') || !releaseSection.startsWith('Progress across releases\n') ||
      !scoring.startsWith('How scoring works\n') ||
      !modelSection.includes('pass@1 (first-attempt pass rate) on Next.js 16.5 (16.5.1 and 16.5.3) across tasks run by all listed models, with 95% Wilson confidence intervals.') ||
      !modelSection.includes('per-trial means across all runs (passing and failing) with 95% confidence intervals.') ||
      !releaseSection.includes('Combined results across the 8 models evaluated on all releases using the same graders throughout') ||
      !releaseSection.includes('Each release uses the tasks that model ran across all stable releases.') ||
      !scoring.includes('one attempt and no retries') || !scoring.includes('every functional and browser UX check passes') ||
      !scoring.includes('Tokens include cached input, cost uses public list pricing, and time excludes setup and grading.')) {
    throw new Error('Review the Next.js publication date, population or scoring method');
  }
  const grids = markdownTables(source);
  const [models, releaseRows] = grids;
  const measures = 'pass@1|Tokens (mean)|Cost (mean)|Time (mean)';
  if (markdownTables(modelSection).length !== 1 || markdownTables(releaseSection).length !== 1 ||
      grids.length !== 2 || models[0]?.join('|') !== 'Model|Harness|' + measures ||
      releaseRows[0]?.join('|') !== 'Release|' + measures || models.length !== systems.length + 2 ||
      releaseRows.length !== releases.length + 1 || models.at(-1)?.[0] !== 'All 9 models' || models.at(-1)?.[1] !== '—' ||
      models.some((r) => r.length !== 6) || releaseRows.some((r) => r.length !== 5)) {
    throw new Error('Review the Next.js table columns or row counts');
  }
  const modelRows = models.slice(1, -1).map(([label, setting, ...cells], i) => {
    if (label !== systems[i][0] || setting !== systems[i][1]) throw new Error('Unexpected Next.js model or harness');
    return { label, setting, values: reported(cells) };
  });
  const pooled = [{ label: models.at(-1)![0], values: reported(models.at(-1)!.slice(2)) }];
  const progress = releaseRows.slice(1).map(([label, ...cells], i) => {
    if (label !== 'Next.js ' + releases[i]) throw new Error('Unexpected Next.js release');
    return { label, values: reported(cells) };
  });
  const table = (key: string, title: string, locator: string, condition: string, rows: MeasureRow[]): MeasureTable => ({
    descriptive: true, key: key + '-2026-12-22', title, source: feed, locator: locator + ' · 22 December 2026',
    retrieved: '2026-12-23', condition,
    note: 'Vercel reports 95% confidence intervals. Tokens include cached input. Cost and time include failed trials. Time excludes setup and grading.',
    columns, rows,
  });
  const tables = [
    table('release-comparison', 'Next.js releases · eight common models', 'Progress across releases',
      'Vercel compares the eight models that ran on all five releases. The task set includes tasks each model ran across the stable releases.', progress),
    table('all-models', 'Next.js 16.5 · all nine models', 'Models on Next.js 16.5 · summary',
      'Vercel combines the results of nine models across Next.js 16.5.1 and 16.5.3.', pooled),
    table('model-intervals', 'Next.js 16.5 · nine model and harness pairs', 'Models on Next.js 16.5',
      'Vercel combines 16.5.1 and 16.5.3. The comparison uses tasks that all nine models attempted. The earlier table covers 16.5.1 alone.', modelRows),
  ];
  // The headline uses the published model rows. The pooled result and release
  // comparison have different task populations and are only supporting tables.
  const rows: LeaderboardRow[] = modelRows.map(({ label, setting, values }) => {
    const [score, low, high, mean, min, max, cost, costLow, costHigh, time, first, last] = values;
    // The source gives decimal minutes and millions of tokens. Keep the exact
    // converted unit even where multiplication leaves a binary rounding tail.
    const seconds = (minutes: number) => Number((minutes * 60).toFixed(8));
    return {
      model: label, harness: setting, setting: 'Next.js 16.5.1 and 16.5.3',
      score, low, high, cost, preserveSourceNumbers: true, preserveCostPrecision: true,
      metrics: {
        totalTokens: mean * 1e6, tokensLow: min * 1e6, tokensHigh: max * 1e6,
        costLow, costHigh, latency: seconds(time), secondsLow: seconds(first), secondsHigh: seconds(last),
      },
    };
  });
  return { rows, tables: { 'nextjs-full-app-evals': tables } };
}

async function snapshot() {
  const source = await fetchText(feed, { redirect: 'error' });
  const result = fullAppSnapshot(source);
  // Retain this dated table if Vercel revises a result without changing its date.
  const values = result.tables['nextjs-full-app-evals'].map(t => t.rows);
  if (createHash('sha256').update(JSON.stringify(values)).digest('hex') !==
      '230eed19807d50e0f6b6eed94c199565c5d885de748bfa2bbce9c27c3679f6ff') throw new Error('Review revised Next.js measurements');
  return result;
}

const board: Leaderboard = {
  benchmark: 'nextjs-full-app-evals',
  url: 'https://nextjs.org/evals', feed, harnesses: 'system',
  terms: 'Vercel publishes the aggregate figures and their definitions at https://nextjs.org/evals.md. The full-application tasks are private.',
  headlineFromFeed: true,
  headline: 'Vercel uses these trials to improve Next.js. Nine systems attempted the common tasks on 16.5.1 and 16.5.3. Pass rates use 95% Wilson intervals. The earlier table covers 16.5.1 alone.',
  chart: {
    title: 'Pass rate vs. cost',
    x: { key: 'cost', label: 'Mean cost per trial', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
    note: 'Vercel uses public list prices for successful and failed trials.',
  },
  stats: {
    totalTokens: { name: 'Mean tokens per trial', unit: 'tokens' },
    latency: { name: 'Mean trial time', unit: 'seconds', better: 'lower' },
  },
  fetchWithTables: snapshot,
  async fetch() { return (await snapshot()).rows; },
};
export default board;
