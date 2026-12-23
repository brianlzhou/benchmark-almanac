import type { CaisModel } from '../../leaderboards/cais-text-capabilities-index.ts';
import type { MeasureTable, MeasureTables } from '../../../src/lib/measure-tables.ts';

type Exam = 'hle' | 'hle_diamond';
type Resolve = (name: string) => string | undefined;
const accuracy = { name: 'Accuracy', kind: 'score', unit: '%', better: 'higher',
  definition: 'Percentage of questions answered correctly in this dashboard setting.' } as const;

function percent(x: unknown, id: string): number {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 100) throw new Error('Invalid CAIS percentage for ' + id);
  return x;
}

// Refusals can trigger a second model. Other settings have their own accuracy,
// but no corresponding calibration error or setting-specific fallback rate.
export function examNotes(m: CaisModel, key: Exam) {
  const note = m.scoreNotes?.[key] ?? '';
  if (m.scoreNotes != null && (typeof m.scoreNotes !== 'object' || Array.isArray(m.scoreNotes))) throw new Error('Invalid CAIS notes for ' + m.id);
  if (typeof note !== 'string') throw new Error('Invalid CAIS note for ' + m.id);
  if (key === 'hle_diamond' && m.id === 'claude-opus-5-6-high') {
    if (m.name !== 'Opus 5.6' ||
        note !== 'Claude Opus 5.6 refuses ~7% of HLE-Diamond. Refused questions fall back to Opus 5.5 or Opus 5.')
      throw new Error('Review CAIS note for ' + m.id);
    return { refusal: 7, alternatives: [], opusFallback: true };
  }
  const [description, other, ...rest] = note.split('<b>Other Configs:</b><br>');
  const text = description.replace(/(?:<br>)+$/, '').trim();
  const fallback = text.match(/^Claude (Fable [\d.]+) refuses ~([\d.]+)% of (the HLE dataset|HLE-Diamond)\. Refused questions fall back to Opus-5\.$/);
  if (rest.length || (text && (!fallback || fallback[1] !== m.name ||
      fallback[3] !== (key === 'hle' ? 'the HLE dataset' : 'HLE-Diamond')))) throw new Error('Review CAIS note for ' + m.id);
  // A disappeared note would give a combined result to a single model.
  // The first Fable 5 Diamond entry has no such note. Do not copy one from Original.
  const undocumented = key === 'hle_diamond' && m.id === 'claude-fable-5-high';
  if (!fallback && !undocumented && /^claude-fable-/.test(m.id)) throw new Error('Review missing CAIS fallback for ' + m.id);
  const base = m.id.replace(/-(low|medium|high|xhigh|max|minimal)$/, '');
  const alternatives = other === undefined ? [] : other.split('<br>').map((line) => {
    const hit = line.match(/^([a-z0-9.-]+)-(low|medium|high|xhigh|max|minimal): (\d+(?:\.\d+)?)%$/);
    if (!hit || hit[1] !== base || hit[1] + '-' + hit[2] === m.id) throw new Error('Review CAIS setting for ' + m.id);
    return { setting: hit[1] + '-' + hit[2], value: percent(Number(hit[3]), m.id) };
  });
  return { refusal: fallback ? percent(Number(fallback[2]), m.id) : undefined, alternatives, opusFallback: false };
}

/** Read the dashboard fields directly, before rounding or averaging its indexes. */
export function caisExamTables(models: CaisModel[], resolve: Resolve, retrieved: string): MeasureTables {
  const source = 'https://dashboard.safe.ai/';
  const tables: MeasureTables = {};
  for (const key of ['hle', 'hle_diamond'] as const) {
    const full = key === 'hle';
    const title = full ? 'HLE without tools' : 'HLE-Diamond';
    const name = full ? 'humanitys-last-exam' : 'hle-diamond';
    const primary: MeasureTable = {
      key: full ? 'cais-hle' : 'cais-hle-diamond', title: 'CAIS dashboard · ' + title,
      source, retrieved, locator: full ? 'CAIS dashboard, HLE accuracy and calibration' : 'CAIS dashboard, HLE-Diamond',
      condition: full
        ? 'CAIS reports accuracy without search or code execution. Its dashboard describes the 2,500-question exam. Scale publishes a separate ranking.'
        : 'The dashboard reports the HLE-Diamond field separately from the original exam. Its settings can differ from the launch report.',
      note: 'CAIS identifies each run by its configuration ID. It flags text-only models without stating a separate question count.',
      columns: [accuracy], rows: [],
    };
    if (full) primary.columns.push({ name: 'Calibration error', kind: 'score', unit: '%', better: 'lower',
      definition: 'CAIS reports root mean square calibration error for the same configuration. Smaller values indicate better calibration.' });
    const other: MeasureTable = { key: primary.key + '-settings', title: 'CAIS dashboard · additional settings for ' + title,
      source, retrieved, locator: 'CAIS dashboard, ' + title + ' score notes',
      condition: 'CAIS lists these settings in its score notes. It gives no separate fallback rate or calibration error for them.',
      columns: [accuracy], rows: [] };
    const seen = new Set<string>();
    const refusals: string[] = [];
    let opusNote = '';
    for (const m of models) {
      const score = m.scores[key];
      if (score == null) {
        if (m.scoreNotes?.[key] || (full && m.scores.hle_calibration_error != null)) throw new Error('Missing CAIS score for ' + m.id);
        continue;
      }
      if (!m.name?.trim() || !m.id?.trim() || seen.has(m.id) ||
          (m.isTextOnlyModel != null && typeof m.isTextOnlyModel !== 'boolean')) throw new Error('Check CAIS identity ' + m.id);
      seen.add(m.id);
      const { refusal, alternatives, opusFallback } = examNotes(m, key);
      const unknownFallback = key === 'hle_diamond' && m.id === 'claude-fable-5-high' && refusal === undefined;
      const model = refusal === undefined && !unknownFallback ? resolve(m.name) : undefined;
      const link = model ? { model } : {};
      const label = unknownFallback ? m.name + ' (fallback unspecified)' : refusal === undefined ? m.name :
        m.name + (opusFallback ? ' (fallback to Opus 5.5 or Opus 5)' : ' + Opus 5');
      if (opusFallback) opusNote = ' CAIS reports that Opus 5.6 refused about 7% of HLE-Diamond. Opus 5.5 or Opus 5 answered those questions.';
      else if (refusal !== undefined) refusals.push(m.name + ' (' + refusal + '%)');
      const text = m.isTextOnlyModel === true ? ' · text-only model' : m.isTextOnlyModel === false ? ' · CAIS text-only flag off' : '';
      const values: (number | null)[] = [percent(score, m.id)];
      const error = m.scores.hle_calibration_error;
      if (full) values.push(error == null ? null : percent(error, m.id));
      primary.rows.push({ label, ...link, setting: m.id + text, values });
      for (const { setting, value } of alternatives) {
        if (seen.has(setting)) throw new Error('Repeated CAIS setting ' + setting);
        seen.add(setting);
        other.rows.push({ label: m.name, ...link, setting: setting + text, values: [value] });
      }
    }
    if (primary.rows.length < (full ? 76 : 70) || (full && (other.rows.length < 4 ||
        primary.rows.filter((r) => r.values[1] !== null).length < 71))) throw new Error('Incomplete CAIS exam data for ' + key);
    if (refusals.length) primary.note += ' Opus 5 answered questions that Fable refused. CAIS gives approximate refusal rates for ' + refusals.sort().join(', ') + '.';
    if (opusNote) primary.note += opusNote;
    primary.rows.sort((a, b) => b.values[0]! - a.values[0]!);
    tables[name] = other.rows.length ? [primary, other] : [primary];
  }
  return tables;
}
