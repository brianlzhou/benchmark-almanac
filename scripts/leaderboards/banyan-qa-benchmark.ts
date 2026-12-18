import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, count, markdownRows, numberIn, requireSummary } from '../lib/boards/public-result-tables.ts';

const feed = 'https://huggingface.co/datasets/rvguha/banyan-qa-benchmark/raw/main/README.md';
const setups = ['Baseline (HTTP only)', 'Web search', 'Local OKF (grep)', 'Banyan (ARD)'];

export function banyanRows(text: string) {
  requireSummary(text.includes('50 of 50') && text.includes('30 pilot questions') && text.includes('20 grep-hard'), 'Banyan scope');
  const table = markdownRows(text, ['Model', 'Tier', ...setups]);
  return checked(table.flatMap(([model, tier, ...v]) => {
    requireSummary(tier === 'tiny' || tier === 'medium', 'Banyan tier');
    return setups.map((setting, i) => {
      const correct = v[i].match(/^(\d+)\/50$/);
      requireSummary(correct, 'Banyan full-set denominator');
      return { model, setting, score: count(correct[1], 50), trials: 1 };
    });
  }), 24);
}

// The card reports prices per correct answer for groups and relative changes
// in work per run. Neither is an absolute price for a 50-question model run.
const rates: MeasureColumn[] = [
  { name: 'Correct', definition: 'Count of fully correct answers.', unit: 'answers', better: 'higher', kind: 'score' },
  { name: 'Cost per correct answer', definition: 'Total cost for all runs divided by correct answers.', unit: 'USD', better: 'lower', kind: 'stat' },
  { name: 'Time per correct answer', definition: 'Total time for all runs divided by correct answers.', unit: 'seconds', better: 'lower', kind: 'stat' },
];
const changes = ['Agent time', 'Tool calls', 'Total input tokens', 'Output tokens', 'Cost'];
const work: MeasureColumn[] = [
  { name: 'Runs per arm', definition: 'Runs per model and setup.', unit: 'count', better: null, kind: 'stat' },
  ...changes.map((name): MeasureColumn => ({
    name, definition: 'Percentage change in ' + name.toLowerCase() + ' per run.',
    unit: '% change', better: 'lower', kind: 'stat',
  })),
];

function rate(cell: string, denominator: number): number[] {
  const m = cell.match(/^(\d+)\/(\d+) · \$(\d+(?:\.\d+)?) · (\d+)s$/);
  requireSummary(m && Number(m[2]) === denominator, 'Banyan cost and time denominator');
  return [count(m[1], denominator), numberIn(m[3], 0, Infinity), count(m[4], Number.MAX_SAFE_INTEGER)];
}
function delta(cell: string): number {
  const pair = cell.match(/^([+−-])(\d+(?:\.\d+)?)%$/);
  requireSummary(pair, 'Banyan percentage change');
  return pair[1] === '+' ? numberIn(pair[2], 0, Infinity) : -numberIn(pair[2]);
}

export function banyanSnapshot(text: string, resolve: (name: string) => string | undefined, retrieved: string) {
  const rows = banyanRows(text);
  requireSummary(text.includes('cost and seconds per correct answer') && text.includes('12 hardest questions') &&
    text.includes('Negative means ARD used less') && text.includes('compared with the local OKF catalog'), 'Banyan reporting units');
  const full = markdownRows(text, ['Model', 'Tier', ...setups]);
  const byTier = markdownRows(text, ['Tier', ...setups]);
  requireSummary(byTier.length === 2 && full.length === 6, 'Banyan tiers');
  const tier: MeasureRow[] = byTier.flatMap(([label, ...cells]) => {
    requireSummary(/^(Tiny|Medium) \(3 models\)$/.test(label), 'Banyan tier label');
    const models = full.filter(r => r[1] === label.split(' ')[0].toLowerCase());
    requireSummary(models.length === 3, 'Banyan tier size');
    return cells.map((cell, i) => {
      const values = rate(cell, 150);
      requireSummary(values[0] === models.reduce((s, r) => s + Number(r[i + 2].split('/')[0]), 0), 'Banyan tier total');
      return { label, values, setting: setups[i] };
    });
  });
  const pilot: MeasureRow[] = [];
  const pilotSetups = setups.slice(1);
  const subset = markdownRows(text, ['Model', ...pilotSetups]);
  requireSummary(subset.length === 4 && subset.at(-1)?.[0] === 'All three', 'Banyan pilot scope');
  for (const [label, ...cells] of subset) {
    const aggregate = label === 'All three';
    const model = aggregate ? undefined : resolve(label);
    requireSummary(aggregate || model, 'Banyan pilot model');
    cells.forEach((cell, i) => {
      const setting = pilotSetups[i], values = rate(cell, aggregate ? 36 : 12);
      if (aggregate) {
        const total = pilot.filter(r => r.setting === setting).reduce((n, r) => n + r.values[0]!, 0);
        requireSummary(total === values[0], 'Banyan pilot total');
      }
      pilot.push({ label, values, setting, ...(model ? { model } : {}) });
    });
  }
  // The two work tables share a header but use different question sets.
  const sections = text.split(/^## Big models on the 12 hardest questions\s*$/m);
  requireSummary(sections.length === 2, 'Banyan pilot heading');
  function workRows(section: string, members: string[][], runs: number, total: number): MeasureRow[] {
    // Only the all-model row omits its tier.
    const normalized = section.replace(/^\| All models \| *\|/m, '| All models | combined |');
    const raw = markdownRows(normalized, ['Model', 'Tier', 'Runs per arm', ...changes]);
    requireSummary(raw.length === members.length + 1 && raw.at(-1)?.[0] === 'All models', 'Banyan work comparison');
    const seen = new Set<string>();
    return raw.map(([label, setting, n, ...cells]) => {
      const combined = label === 'All models';
      const model = combined ? undefined : resolve(label);
      requireSummary(combined ? setting === 'combined' && n === String(total) :
        model && n === String(runs) && members.some(r => resolve(r[0]) === model && setting === r[1]), 'Banyan work scope');
      const key = model ?? label;
      requireSummary(!seen.has(key), 'Duplicate Banyan work row');
      seen.add(key);
      return { label, values: [Number(n), ...cells.map(delta)], setting, ...(model ? { model } : {}) };
    });
  }
  const effort = workRows(sections[0], full, 50, 300);
  const pilotEffort = workRows(sections[1], subset.slice(0, 3).map(([m]) => [m, 'big']), 12, 36);
  const source = feed;
  const tables: MeasureTable[] = [
    { key: 'tier', title: 'Tier totals across all 50 questions', source, locator: 'Results, Tiny and medium models, four setups.',
      retrieved, condition: 'Each tier contains three models. Each setup has 150 runs per tier.', columns: rates, rows: tier },
    { key: 'pilot', title: 'Separate 12-question pilot subset', source, locator: 'Results, Big models on the 12 hardest questions.',
      retrieved, condition: 'The authors tested three other models on 12 difficult pilot questions. They omitted the HTTP baseline.',
      columns: rates, rows: pilot },
    { key: 'work', title: 'Change in mean work per run', source, locator: 'Results, Where does ARD save work over grepping a local catalog?',
      retrieved, condition: 'The authors compare Banyan with local OKF on 50 questions per model. Negative values indicate reductions.',
      columns: work, rows: effort },
    { key: 'pilot-work', title: 'Change in mean work per run on the pilot subset', source,
      locator: 'Big models on the 12 hardest questions, Work per run, ARD against the local catalog.', retrieved,
      condition: 'Each model ran 12 pilot questions per setup. Negative changes indicate that Banyan used less than local OKF.',
      columns: work, rows: pilotEffort },
  ];
  return { rows, tables: { 'banyan-qa-benchmark': tables } };
}

export default {
  benchmark: 'banyan-qa-benchmark', url: 'https://huggingface.co/datasets/rvguha/banyan-qa-benchmark', feed,
  terms: 'The authors publish a by-model table on their public dataset card.',
  headline: 'Each discovery setup covers all 50 questions. The authors give costs per correct answer by tier and report the 12-question pilot separately.',
  async fetchWithTables(resolve, retrieved) { return banyanSnapshot(await fetchText(feed), resolve, retrieved); },
  async fetch() { return banyanRows(await fetchText(feed)); },
} satisfies Leaderboard;
