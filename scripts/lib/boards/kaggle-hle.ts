import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { kaggleFeed } from '../../leaderboards/kaggle-game-arena.ts';
import { configuredRows, numberAt, requireKaggle } from './kaggle-configurations.ts';

export const hleKaggleFeed = kaggleFeed('kaggle', 'hle-verified');
const digest = 'dd6c0c658a22a8fc1cffc66c26afa698a65b39fb77cf440f1a074a745cbd43df';
const subjects = ['Math', 'Biology/Medicine', 'CS', 'Chemistry', 'Physics', 'Humanities', 'Engineering', 'Other'];
const groups = ['(Overall)', 'Revised (573)', ...subjects];

const columns: MeasureColumn[] = [
  ...groups.map((name, i): MeasureColumn => ({
    name: i === 0 ? 'Overall' : name, kind: 'score', unit: '%', better: 'higher',
    definition: i === 0 ? 'Kaggle score across all 2,158 tasks.' : i === 1 ?
      'Kaggle score for the 573 revised questions.' : 'Kaggle score for the ' + name + ' group.',
  })),
  { name: 'ECE', definition: 'Expected calibration error reported by Kaggle.', unit: '%', kind: 'score', better: 'lower' },
  { name: 'Total cost', definition: 'Cost of the full run in US dollars.', unit: 'usd', kind: 'stat', better: 'lower' },
  { name: 'Average output length', definition: 'Kaggle reports a count without identifying the counting unit.', unit: 'count', kind: 'stat', better: null },
];

// The host gives partial runs an overall score too. Verify the item versions and
// coverage before allowing any configuration into the complete comparison.
export function kaggleHleTable(data: unknown, retrieved: string, resolve: (s: string) => string | undefined): MeasureTable {
  const rows: MeasureRow[] = [];
  for (const { model, setting, cells } of configuredRows(data, 6)) {
    requireKaggle(cells.size === 2171, 'HLE column count changed');
    const tasks: string[] = [];
    let total = 0, complete = true;
    for (const [key, c] of cells) {
      if (!/^hle-verified-(uncertain-)?\d{4}$/.test(key)) continue;
      requireKaggle(c.benchmarkTaskSlug === '' && c.resultType === 'task' && c.displayType === 'percentages' &&
        c.hasTaskVersion && c.taskVersion === c.taskVersionNullable, 'HLE task metadata changed');
      tasks.push(key + '@' + c.taskVersion);
      if (c.result.resultCase === 'none') {
        requireKaggle(!c.result.hasNumericResult && !c.result.hasBooleanResult &&
          c.result.numericResultNullable == null && c.result.numericResult == null, 'ambiguous HLE grade');
        complete = false;
        continue;
      }
      const { value } = numberAt(c, '', 'percentages');
      requireKaggle(value >= 0 && value <= 1 && Number.isInteger(5 * value), 'invalid HLE grade');
      total += value;
    }
    requireKaggle(tasks.length === 2158 && createHash('sha256').update(tasks.sort().join('\n')).digest('hex') === digest,
      'HLE task identities or versions changed');
    const scores = groups.map(key => {
      const c = cells.get(key);
      requireKaggle(c?.taskVersion === 1, 'HLE group changed');
      return numberAt(c, '', 'percentages').value;
    });
    const ece = numberAt(cells.get('ECE'), 'ece', 'percentages').value;
    const cost = numberAt(cells.get('Total Cost ($)'), 'total-cost', 'dollars').value;
    const length = numberAt(cells.get('Avg Output Length'), 'avg-output-length', 'floatCounts').value;
    requireKaggle([...scores, ece].every(n => n >= 0 && n <= 1) && cost >= 0 && length >= 0, 'invalid HLE summary');
    if (!complete) continue;
    requireKaggle(Math.abs(scores[0] - total / tasks.length) < 1e-10, 'HLE overall disagrees with task grades');
    rows.push({ label: model, model: resolve(model), setting, values: [...scores.map(n => 100 * n), ece * 100, cost, length] });
  }
  requireKaggle(new Set(rows.map(r => r.model ?? r.label)).size >= 6, 'fewer than six complete HLE models');
  return {
    key: 'kaggle-text-full', title: 'Kaggle results on the full text-only set',
    source: hleKaggleFeed, locator: 'Overall, Revised (573), eight subject groups, ECE, Total Cost and Avg Output Length',
    retrieved, condition: 'Each configuration has grades for 2,158 tasks, including 558 uncertain items. The same task versions apply to every row.',
    note: 'Kaggle reports fractional grades in steps of 0.2. The published overall score includes only graded tasks. This table excludes incomplete runs and stays separate from the original pass@1 chart.',
    columns, rows,
  };
}
