import { createHash } from 'node:crypto';
import type { MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

// Kaggle's 100 CLI tasks differ from both the full v1.0 ranking and v1.1.
// The API leaves task slugs empty. Pin names and versions instead.
export const cliFeed = 'https://www.kaggle.com/api/v1/benchmarks/kaggle/agents-last-exam/leaderboard';
const taskDigest = '059a543e95177b838f09836f4add65be12971c9629ecf196cd8a43cc8efaf0e9';
const fields = ['(Overall)', 'Pass rate', 'Health & Medicine', 'Life Sciences', 'Computing & Math', 'Business & Finance',
  'Physical Sciences', 'Engineering', 'Education & Info', 'Transport & Safety', 'Legal', 'Other', 'Psychology & Neuro', 'Social Sciences'];
type Numeric = {
  value: number; hasConfidenceInterval: boolean; hasUnevenConfidenceInterval: boolean; hasStandardDeviation: boolean;
};
type Cell = {
  benchmarkTaskName: string; taskVersion: number; taskVersionNullable: number;
  hasTaskVersion: boolean; resultType: string; displayType: string;
  result: {
    resultCase: string; hasNumericResult: boolean; hasBooleanResult: boolean;
    hasNumericResultPrivate: boolean; hasNumericResultPublic: boolean;
    numericResult: Numeric; numericResultNullable: Numeric; evaluationDate: string; hasEvaluationDate: boolean;
  };
};
type Entry = {
  candidateClass: string; modelVersionName: string; agentName: string; agentSlug: string; harnessName: string; taskResults: Cell[];
};
function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('Kaggle ALE CLI changed ' + reason);
}

export function cliAggregates(cells: Cell[], retrieved: string) {
  check(cells.length === fields.length, 'aggregate count');
  const dates: string[] = [];
  const values = fields.map((field, i) => {
    const c = cells[i];
    const r = c.result;
    const n = r.numericResult;
    const pass = i === 1;
    check(c.benchmarkTaskName === field && c.taskVersion === 1 && c.displayType === (pass ? 'rawPercentages' : 'percentages'),
      'aggregate name, version or unit');
    check(r.resultCase === 'numericResult' && r.hasNumericResult && r.hasBooleanResult === false &&
      r.hasNumericResultPrivate === false && r.hasNumericResultPublic === false &&
      n && !n.hasConfidenceInterval && !n.hasUnevenConfidenceInterval && !n.hasStandardDeviation &&
      n.value === r.numericResultNullable?.value && Number.isFinite(n.value) && n.value >= 0 &&
      (pass ? Number.isInteger(n.value) && n.value <= 100 : n.value <= 1), 'aggregate score');
    const day = r.evaluationDate?.slice(0, 10);
    check(r.hasEvaluationDate && /^\d{4}-\d\d-\d\dT/.test(r.evaluationDate) && day <= retrieved &&
      Number.isFinite(Date.parse(r.evaluationDate)) && new Date(r.evaluationDate).toISOString().slice(0, 10) === day, 'evaluation date');
    dates.push(day);
    return n.value;
  });
  dates.sort();
  const when = dates[0] === dates.at(-1) ? dates[0] : dates[0] + ' to ' + dates.at(-1);
  return { values, when };
}

export function cliTable(body: string, retrieved: string, resolve: (label: string) => string | undefined): MeasureTable {
  const data = JSON.parse(body) as { rows: Entry[] };
  check(Array.isArray(data.rows) && data.rows.length >= 19, 'roster');
  const names = new Set<string>(), slugs = new Set<string>();
  const rows: MeasureRow[] = [];
  for (const e of data.rows) {
    check(e.candidateClass === 'agent' && e.modelVersionName?.trim() && e.agentName?.includes(e.modelVersionName) &&
      e.agentSlug && e.harnessName && !names.has(e.agentName) && !slugs.has(e.agentSlug), 'configuration');
    names.add(e.agentName);
    slugs.add(e.agentSlug);
    check(e.taskResults.length === 114 && e.taskResults.every(c => c.hasTaskVersion === true &&
      c.taskVersionNullable === c.taskVersion && c.resultType === 'task'), 'task versions');
    const tasks = e.taskResults.slice(fields.length);
    const keys = tasks.map(c => c.benchmarkTaskName + '@' + c.taskVersion).sort();
    check(tasks.every(c => c.displayType === 'percentages') &&
      createHash('sha256').update(keys.join('\n')).digest('hex') === taskDigest, '100-task roster');
    const { values, when } = cliAggregates(e.taskResults.slice(0, fields.length), retrieved);
    // The catalog resolver strips Preview. The source explicitly distinguishes it here.
    const model = e.modelVersionName === 'Gemini 3.1 Pro Preview' ? undefined : resolve(e.modelVersionName);
    rows.push({ label: e.agentName, values, ...(model ? { model } : {}), setting: 'Kaggle CLI · ' + when });
  }
  return {
    key: 'kaggle-cli-v1-0', title: 'Kaggle v1.0 CLI split', source: 'https://www.kaggle.com/benchmarks/kaggle/agents-last-exam',
    locator: 'Kaggle Benchmarks leaderboard API, first 14 published metrics per configuration, retrieved ' +
      new Date(retrieved).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) + '.',
    retrieved,
    condition: 'Kaggle scores 100 command-line tasks using the upstream scorer. Each cell shows the latest run. This split differs from the full v1.0 leaderboard and from v1.1.',
    note: 'The overall and field scores use a 0–1 scale. Kaggle supplies pass rate on a 0–100 scale. The dates cover the aggregate cells for each configuration.',
    columns: fields.map((field, i) => ({
      name: i === 0 ? 'Overall' : field,
      definition: i === 0 ? 'Kaggle overall partial-credit score as a fraction.' : i === 1 ?
        'Percentage of the 100 CLI tasks fully solved.' : 'Kaggle partial-credit score for this field as a fraction.',
      unit: i === 1 ? '%' : 'fraction', better: 'higher', kind: 'score',
    })),
    rows,
  };
}
