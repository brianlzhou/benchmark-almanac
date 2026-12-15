// Normalize the publishers' different table layouts without inferring any scores.
// A horizontal score measures medication entries. A vertical score covers one field.
import type { BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import { fraction } from './pub-clinical-tables.ts';

export const attributes = ['Medication', 'Dosage', 'Mode', 'Frequency', 'Duration', 'Reason'];
export const parts = {
  narrative: 'Narrative entries', list: 'List entries',
  ...Object.fromEntries(attributes.map((name, i) => ['field' + i, { name, group: 'Medication field' }])),
};
export const stats: Record<string, BoardStat> = {};
const names = ['Precision', 'Recall', 'F1'];
const prefixes = [
  ['', ''], ['inexact', 'Token-level'], ['patient', 'Patient-level'], ['patientInexact', 'Patient-level token'],
];
const key = (prefix: string, suffix: string) => prefix ? prefix + suffix : suffix.toLowerCase();
function annotate(prefix: string, label: string, measures = names) {
  for (const suffix of measures) {
    const name = label + ' ' + (suffix === 'F1' ? suffix : suffix.toLowerCase());
    stats[key(prefix, suffix)] = { name: name.trim().replace(/^./, x => x.toUpperCase()), unit: 'score', better: 'higher' };
  }
}
annotate('narrative', 'Narrative', names.slice(0, 2));
annotate('list', 'List', names.slice(0, 2));
annotate('organizer', 'Organizer');
annotate('team', 'Team-reported', names.slice(0, 2));
stats.teamListF1 = { name: 'Team-reported list F1', unit: 'score', better: 'higher',
  note: 'Lancet reports 66.0% in the text. The organizers report 0.659 for this split.' };
annotate('allFields', 'Vertical, all fields');
for (const [prefix, label] of prefixes) {
  annotate(prefix, label, prefix ? names : names.slice(0, 2));
  for (const [i, field] of attributes.entries()) {
    annotate((prefix ? prefix + 'Field' : 'field') + i, (label + ' ' + field.toLowerCase()).trim(), prefix ? names : names.slice(0, 2));
  }
}
for (const [i, field] of attributes.entries()) {
  annotate('entity' + i, field + ' entity recognition', ['F1']);
  stats['threshold' + i] = { name: field + ' confidence threshold', unit: 'score' };
}
for (const [i, name] of ['Overall', ...attributes].entries()) {
  for (const metric of names) {
    stats['limsi' + i + metric] = { name: name + ' ' + metric + ' change from the original LIMSI system', unit: 'score', better: 'higher' };
  }
}
stats.secondsPerNote = { name: 'Mean time per discharge summary', unit: 'seconds', better: 'lower' };

export type Metrics = Record<string, number>;
export function percent(cell: string): number {
  if (!/^\d{1,2}(?:\.\d{1,2})?$/.test(cell)) throw new Error('Expected percentage in medication results');
  return Math.round(Number(cell) * 100) / 10000;
}

// Field = -1 selects the horizontal row. Numeric triplets are always P, R, F.
export function add(target: Metrics, field: number, values: number[], patient = false, inexact = false) {
  const scope = prefixes[Number(patient) * 2 + Number(inexact)][0];
  if (field < -1 || field >= attributes.length || ![1, 3].includes(values.length)) throw new Error('Invalid medication measures');
  const prefix = scope + (field === -1 ? '' : (scope ? 'Field' : 'field') + field);
  for (const [i, value] of values.entries()) {
    const measure = names[3 - values.length + i];
    const k = !scope && field !== -1 && measure === 'F1' ? 'field' + field : key(prefix, measure);
    if (k in target) throw new Error('Duplicate medication metric ' + k);
    target[k] = value;
  }
}

export function augment(row: LeaderboardRow, values: Metrics, link: string, method: string) {
  const { f1, precision, recall, ...other } = values;
  const original = row.metrics!;
  // Keep extra precision for the exact run identified in each team's paper.
  // Retain the original organizer cells as published, including small P/R discrepancies.
  if (Math.round(f1 * 1000) !== Math.round(row.score * 1000) ||
      (precision !== undefined && Math.abs(precision - original.precision) > 0.00101) ||
      (recall !== undefined && Math.abs(recall - original.recall) > 0.00101)) {
    throw new Error('Team and organizer disagree for ' + row.model);
  }
  row.metrics = { ...original, ...other, organizerF1: row.score, organizerPrecision: original.precision,
    organizerRecall: original.recall, precision: precision ?? original.precision, recall: recall ?? original.recall };
  row.score = f1;
  row.link = link;
  row.setting += ', ' + method;
}

export function alternative(row: LeaderboardRow, values: Metrics, link: string, setting: string): LeaderboardRow {
  const { f1, ...metrics } = values;
  return { model: row.model, submitter: row.submitter, score: f1, metrics, link, setting };
}

// Sydney, Vanderbilt and Open University all report exact and inexact results
// for system and patient, but each uses different headers and score ordering.
export function paired(t: string[][], source: 'Sydney' | 'Vanderbilt' | 'OpenU', second = false): Metrics {
  const out: Metrics = {};
  const v = source === 'Vanderbilt';
  const ou = source === 'OpenU';
  const labels = v ? ['System', 'Dosage', 'Frequency', 'Mode', 'Medication', 'Reason', 'Duration']
    : ou ? ['med-entry', 'med name', 'dosage', 'mode', 'frequency', 'duration', 'reason']
    : ['Med-entry', 'Drug', ...attributes.slice(1)];
  const fields = v ? [-1, 1, 3, 2, 0, 5, 4] : [-1, 0, 1, 2, 3, 4, 5];
  const header = v ? 'F-measure,Pre,Rec' : ou ? 'Exact,Inexact' : 'Precision,Recall,F-score';
  if (t[1].slice(3).join() !== header + ',' + header || t[0][3] !== (ou ? 'Run 1 (F-measure)' : 'Exact') ||
      t[0].at(-1) !== (ou ? 'Run 2 (F-measure)' : 'Inexact')) throw new Error('Changed medication columns for ' + source);
  t.slice(2).forEach((r, j) => {
    const i = Math.floor(j / 2);
    const patient = j % 2 === 1;
    if (r[0] !== (i ? 'Vertical' : 'Horizontal') || r[v ? 2 : 1] !== labels[i] ||
        r[v ? 1 : 2].replace(/^Ss/, 'S') !== (patient ? 'Patient-level' : 'System-level')) throw new Error('Changed rows for ' + source);
    const cells = r.slice(3).map(fraction);
    for (const inexact of [false, true]) {
      const j = inexact ? 3 : 0;
      const prf = ou ? [cells[Number(second) * 2 + Number(inexact)]]
        : v ? [cells[j + 1], cells[j + 2], cells[j]] : cells.slice(j, j + 3);
      add(out, fields[i], prf, patient, inexact);
    }
  });
  return out;
}
