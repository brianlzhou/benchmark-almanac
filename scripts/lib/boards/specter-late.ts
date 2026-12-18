import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { tables } from '../html.ts';

// C8 puts the frozen single-vector baselines beside the late-interaction
// systems. Only the latter supplement C1. Deltas are not scores.
const roster = [
  ['pplx-embed-v2-late-0.6B', 'pplx-late', '0.6B'], ['pplx-embed-v1-late-0.6B', 'pplx-v1-late', '0.6B'],
  ['LateOn', 'LateOn', '149M'], ['SPECTER3-late', 'SPECTER3-late', '0.6B'],
  ['late-24L', 'late-24L', '0.6B'], ['late-v1', 'late-v1', '0.6B'],
];
const setsDigest = '2a60fa2bc0d42f971f468f5cce87fb71673e443e3b1d75c6cb4e898e1bb7354b';

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('SPECTER-Bench C8 changed ' + reason);
}
function score(value: string) {
  const match = value.match(/^([01]?\.\d{3})(?: [−+-][01]?\.\d{3})?$/);
  check(match && +match[1] <= 1, 'score or delta');
  return +match[1];
}
function column(name: string, definition: string, unit = 'nDCG@10'): MeasureColumn {
  return { name, definition, unit, better: 'higher', kind: 'score' };
}

export function specterLate(html: string, source: string, retrieved: string,
  resolve: (name: string) => string | undefined): MeasureTable[] {
  const sections = html.split('<section id="late">');
  check(sections.length === 2, 'section');
  const grids = tables(sections[1].split('</section>')[0]).map(t => t.map(row => row.map(c => c.text)));
  check(grids.length === 2, 'tables');
  const [main, detail] = grids;
  check(main[0]?.join('|') === 'Model|Size|All (54)|Trained (17)|Held-out (9)|Test-only (28)|MRR all' &&
    main[1]?.join('|') === 'Late interaction' && main[8]?.join('|') === 'SPECTER3 (final, single vector)' &&
    detail[0]?.[0] === 'Set' && detail.length === 55, 'split or cohort');
  const sets = detail.slice(1);
  check(sets.every(r => r.length === detail[0].length) &&
    createHash('sha256').update(sets.map(r => r[0]).join('\n')).digest('hex') === setsDigest, '54 test sets');
  const totals: MeasureRow[] = [], scores: MeasureRow[] = [];
  for (const [i, [label, short, size]] of roster.entries()) {
    const row = main[2 + i];
    check(row?.length === 7 && row[0] === label && row[1] === size && detail[0][i + 1] === short, 'model or size');
    const values = row.slice(2).map(score);
    const cells = sets.map(r => score(r[i + 1]));
    check(Math.abs(cells.reduce((a, b) => a + b) / cells.length - values[0]) <= 0.001, 'per-set mean');
    const model = resolve(label);
    const who = { label, ...(model ? { model } : {}), setting: size + ' parameters' };
    totals.push({ ...who, values });
    scores.push({ ...who, values: cells });
  }
  const mean = 'Mean normalized discounted cumulative gain at rank ten across ';
  return [{
    key: 'late-interaction-c8', title: 'Late-interaction retrieval on 54 sets', source, retrieved,
    locator: 'Ai2 companion, section C8, Late interaction block, rows 1–6.',
    condition: 'Ai2 scores multi-vector retrieval with MaxSim. The table retains the published 0–1 scale. Signed changes from each starting model are separate from the scores.',
    columns: [
      column('All', mean + 'all 54 sets.'), column('Trained', mean + '17 trained sets.'),
      column('Held-out', mean + '9 held-out sets.'), column('Test-only', mean + '28 test-only sets.'),
      column('MRR', 'Mean reciprocal rank on all 54 test sets.', 'MRR'),
    ],
    rows: totals,
  }, {
    key: 'late-interaction-c8-sets', title: 'Late-interaction retrieval by test set', source, retrieved,
    locator: 'Ai2 companion, section C8, per-set table, first six model columns.',
    condition: 'The same six late-interaction systems run on the same 54 test sets. The scores exclude printed changes from the starting model.',
    columns: sets.map(r => column(r[0], 'Normalized discounted cumulative gain at rank ten on this set.')),
    rows: scores,
  }];
}
