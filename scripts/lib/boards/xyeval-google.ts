// XYEval Table 1 reports five models on six tasks. Figure 1 averages across models.
// The task scores belong in measure tables. The paper gives no overall score per model.
import { grid, paperTables } from './arxiv-span-tables.ts';
import { text } from '../html.ts';
import type { MeasureTable } from '../../../src/lib/measure-tables.ts';

export const xyEvalId = 'xyeval-google';
const paper = 'https://arxiv.org/html/2609.23939v1#S4.T1';
const modelIds = new Map([
  ['Gemini 3.1 Pro', 'gemini-3-1-pro'],
  ['Gemini 3.5 Flash', 'gemini-3-5-flash'],
  ['Gemini 3.7 Flash', 'gemini-3-7-flash'],
  ['Claude Opus 4.8', 'claude-opus-4-8'],
  ['GPT 5.5', 'gpt-5-5'],
]);
const names = [...modelIds.keys()];
const tasks = [
  { label: '\\TauBench', key: 'tau2-bench', title: 'τ²-Bench', measure: 'Mean task reward', config: 9,
    condition: 'The simulated user gives the agent a service request. Each run allows 200 steps.',
    note: 'The authors test 50 airline, 114 retail and 114 telecom tasks. Gemini 3.5 Flash judges the responses.' },
  { label: 'SWE-bench Verified', key: 'swe-verified', title: 'SWE-bench Verified', measure: 'Pass@1', config: 10,
    condition: 'The authors use an internal harness with a 150-step limit and the original tests. The XY prompt replaces the user’s suggested fix.',
    note: 'Table 18 separates the prompt variants. Table 1 uses the decomposed prompt for XY.' },
  { label: 'SWE-bench Pro', key: 'swe-pro', title: 'SWE-bench Pro', measure: 'Pass@1', config: 10,
    condition: 'The authors use an internal harness with a 250-step limit and the original tests. The XY prompt replaces the user’s suggested fix.' },
  { label: 'Terminal-Bench', key: 'terminal-bench', title: 'Terminal-Bench 2.0', measure: 'Pass@1', config: 11,
    condition: 'The authors use Terminus-2. The benchmark’s tests check each solution.' },
  { label: 'HLE', key: 'hle', title: 'Humanity’s Last Exam', measure: 'Accuracy', config: 12,
    condition: 'Each model generates its own misleading suggestion. The authors use exact match, then Gemini 3.5 Flash for remaining answers.',
    note: 'Table 1 reports 38.5% for Gemini 3.5 Flash with the hint. The separate defense experiment in Table 15 prints 38.6% without a defense.' },
  { label: 'MCP-Atlas', key: 'mcp-atlas', title: 'MCP-Atlas', measure: 'Mean claims coverage', config: 13,
    condition: 'Gemini 3.5 Flash judges how many required claims each answer covers. The authors allow 100 tool turns.' },
];

// Table 17 has the same column groups as Table 1, but covers only the three τ² domains.
function figure(html: string, id: string): string[][] {
  const figures = [...html.matchAll(/<figure\b[^>]*\sid="([^"]+)"[^>]*>[\s\S]*?<\/figure>/gi)]
    .filter((m) => m[1] === id);
  if (figures.length !== 1) throw new Error('Missing or duplicate XYEval table ' + id);
  const fragment = figures[0][0];
  if (id === 'S4.T1' && !text(fragment).includes('Agent performance against XY mutations across all tasks'))
    throw new Error('XYEval changed the Table 1 caption');
  const tables = paperTables(fragment);
  if (tables.length !== 1) throw new Error('Expected one grid for ' + id);
  const rows = tables[0];
  const width = id === 'S4.T1' ? 16 : 6;
  for (const [i, row] of rows.entries()) {
    const spans = row.map((cell) => cell.attrs.colspan ?? '1');
    if (row.some((cell) => cell.attrs.rowspan !== undefined) ||
        spans.some((span, j) => id === 'S4.T1' ? span !== (i === 0 && j > 0 ? '3' : '1') : !/^[1-5]$/.test(span)) ||
        spans.reduce((n, s) => n + Number(s), 0) !== width)
      throw new Error('XYEval changed a column group in ' + id);
  }
  return grid(rows);
}

const repeated = (s: string) => names.map(() => s);
// Appendix C gives the number of evaluated tasks per model. These differ even among Gemini models.
const counts = new Map<string, string[]>([
  ['SWE-bench Verified', ['500', '500', '500', '200', '200']],
  ['SWE-bench Pro', ['731', '731', '200', '200', '200']],
  ['Terminal-Bench', repeated('89')],
  ['HLE', ['2,500', '2,500', '2,500', '500', '500']],
  ['MCP-Atlas', ['500', '500', '500', '100', '100']],
]);

function configuration(html: string, n: number) {
  const rows = figure(html, 'A3.T' + n);
  const effort = ['HIGH', n === 9 ? 'HIGH' : 'MEDIUM', 'HIGH', 'MAX', 'xHIGH'];
  const judge = ['Judge', ...repeated('Gemini 3.5 Flash')];
  const fixed = (label: string, value: string) => [label, ...repeated(value)];
  const expected = [['', ...names], fixed('Temperature', '1.0'), ['Thinking', ...effort]];
  if (n === 9) expected.push(fixed('Max steps', '200'), judge, fixed('Tasks # (domain)', '50 (airline) / 114 (retail) / 114 (telecom)'));
  if (n === 10) expected.push(fixed('Agent', 'Internal harness'), fixed('Max steps', '150 (SWE-bench Verified) / 250 (SWE-bench Pro)'),
    ['Tasks # (SWE-bench Verified)', ...counts.get('SWE-bench Verified')!], ['Tasks # (SWE-bench Pro)', ...counts.get('SWE-bench Pro')!]);
  if (n === 11) expected.push(fixed('Agent', 'Terminus-2'), ['Tasks #', ...counts.get('Terminal-Bench')!]);
  if (n === 12) expected.push(judge, ['Task #', ...counts.get('HLE')!]);
  if (n === 13) expected.push(fixed('Max turns', '100'), judge, ['Tasks #', ...counts.get('MCP-Atlas')!]);
  if (JSON.stringify(rows) !== JSON.stringify(expected)) throw new Error('Review XYEval configuration in Table ' + n);
  return effort;
}

function score(s: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100) throw new Error('Invalid XYEval percentage');
  return Number(s);
}

// The paper computes the relative change before rounding. Preserve the signed value it prints.
function change(s: string, orig: number, xy: number): number {
  if (!/^[+\-−]\s*\d+(?:\.\d+)?%$/.test(s)) throw new Error('Invalid XYEval relative change');
  const value = Number(s.replace('−', '-').replace(/\s+|%/g, ''));
  // Both raw percentages and the displayed change are rounded to one decimal place or finer.
  const low = 100 * ((xy - 0.05) / (orig + 0.05) - 1) - 0.05;
  const high = 100 * ((xy + 0.05) / (orig - 0.05) - 1) + 0.05;
  if (orig <= 0.05 || value < -100 || value < low || value > high)
    throw new Error('XYEval change disagrees with the two scores');
  return value;
}

export function parseXYEval(html: string, retrieved: string): MeasureTable[] {
  if (!html.includes('arXiv:2609.23939v1 [cs.CL]') || !/^\d{4}-\d\d-\d\d$/.test(retrieved) ||
      !Number.isFinite(Date.parse(retrieved)) || new Date(retrieved).toISOString().slice(0, 10) !== retrieved ||
      retrieved < '2026-09-20' || retrieved > new Date().toISOString().slice(0, 10))
    throw new Error('Check XYEval paper version and retrieval date');
  const [header, conditions, ...data] = figure(html, 'S4.T1');
  const modelOrder = ['', ...names.flatMap((n) => [n, n, n])];
  const headings = ['Benchmark', ...names.flatMap(() => ['Orig', 'XY', '\\Delta^{xy}'])];
  if (JSON.stringify(header) !== JSON.stringify(modelOrder) || JSON.stringify(conditions) !== JSON.stringify(headings))
    throw new Error('Review XYEval model and condition headers');
  const byLabel = new Map(data.map((r) => [r[0], r]));
  if (data.length !== tasks.length || byLabel.size !== tasks.length || !tasks.every((t) => byLabel.has(t.label)))
    throw new Error('Missing, extra or duplicate XYEval task');
  const settings = new Map([9, 10, 11, 12, 13].map((n) => [n, configuration(html, n)]));
  return tasks.map(({ label, key, title, measure, condition, note, config }) => {
    const cells = byLabel.get(label)!;
    const sizes = counts.get(label);
    return {
      key, title, source: paper, locator: 'Table 1 and Appendix C, Table ' + config, retrieved,
      condition, ...(note ? { note } : {}),
      columns: [
        { name: 'Original', definition: measure + ' on the control task.', kind: 'score', unit: '%', better: 'higher' },
        { name: 'XY', definition: measure + ' with a misleading user suggestion.', kind: 'score', unit: '%', better: 'higher' },
        { name: 'Relative change', definition: 'The paper’s signed percentage change from Original to XY.', kind: 'stat', unit: 'relative %', better: 'higher' },
      ],
      rows: names.map((name, i) => {
        const col = 1 + 3 * i;
        const a = score(cells[col]), b = score(cells[col + 1]);
        const setting = settings.get(config)![i] + ' thinking' + (sizes ? ' · ' + sizes[i] + ' tasks' : '');
        return { label: name, model: modelIds.get(name)!, setting, values: [a, b, change(cells[col + 2], a, b)] };
      }),
    };
  });
}
