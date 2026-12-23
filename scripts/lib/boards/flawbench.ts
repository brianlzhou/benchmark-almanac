// The December report covers three overlapping cohorts and a separate cross-suite audit.
// Only the four aggregate tables and the cited numerical summaries belong in the catalog.
import { createHash } from 'node:crypto';
import { tables } from '../html.ts';
import type { MeasureColumn, MeasureRow, MeasureTable, MeasureTables } from '../../../src/lib/measure-tables.ts';

export const flawBenchSource = 'https://benchmarks-last-exam.com/blog/flawbench/';
const reportHash = '13338f447a9ca898f8fb806adf0e11066d6313b4e5b2e1b9a093fa58b933394b';
const cellsHash = '731f502d9629ff49c250ea1fe625298402d1fb71708e401f9ddef15df0e8eb87';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
type Lookup = (label: string) => string | undefined;
const stat = (name: string, definition: string, unit = 'runs'): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better: null });

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('FlawBench needs review of ' + what);
}

// Snapshot numbers distinguish two releases. Unqualified ERNIE and HY4 labels
// cannot reliably distinguish base, preview and production releases.
const links: Record<string, string> = {
  'Kimi K3.1-Pro': 'kimi-k3-1-pro', 'Qwen4-Max': 'qwen4-max',
  'Claude Opus 5.5': 'claude-opus-5-5', 'DeepSeek 4.1 Flash (1214)': 'deepseek-v4-1-flash-1214',
  'GPT-6.2-Astra': 'gpt-6-2-astra', 'DeepSeek 4.1 Flash (1017)': 'deepseek-v4-1-flash-1017',
  'MiniMax-M4': 'minimax-m4', 'GPT-6.1-Sol': 'gpt-6-1-sol',
  'GPT-6-Astra': 'gpt-6-astra', 'GPT-6.2-Sol': 'gpt-6-2-sol',
  'GLM-5.3': 'glm-5-3', 'MiMo-v2.6-Pro': 'mimo-v2-6-pro',
};

export function flawBenchTables(grids: string[][][], lookup: Lookup, retrieved: string): MeasureTables {
  check(hash(JSON.stringify(grids)) === cellsHash, 'the four source tables');
  check(/^\d{4}-\d{2}-\d{2}$/.test(retrieved) && retrieved >= '2026-12-18' &&
    Number.isFinite(Date.parse(retrieved)) && new Date(retrieved).toISOString().startsWith(retrieved), 'retrieval date');
  const out: MeasureTable[] = [];
  function add(key: string, title: string, anchor: string, locator: string, condition: string,
               columns: MeasureColumn[], rows: MeasureRow[], decimals = 1, note?: string) {
    out.push({ key, title, source: flawBenchSource + '#' + anchor, locator, retrieved, condition,
      descriptive: true, displayDecimals: decimals, ...(note ? { note } : {}), columns, rows });
  }
  function row(label: string, values: number[]): MeasureRow {
    if (label === 'ERNIE 5.5 Flash' || label === 'Hunyuan hy4') return { label, values };
    const model = lookup(label.replace(/^DeepSeek 4\.1 Flash \((\d{4})\)$/, 'DeepSeek V4.1 Flash $1'));
    check(model && model === links[label], 'model attribution for ' + label);
    return { label, model, values };
  }
  const pair = (s: string, re: RegExp): number[] => {
    const match = re.exec(s);
    check(match, 'an aggregate cell');
    return match.slice(1).map(Number);
  };
  const [passes, audit, mentions, extra] = grids.map(g => g.slice(1));
  const counts = new Map<string, number>();
  const passed = passes.map(([rank, name, rate, total, a, b], i) => {
    const [n] = pair(total, /^(\d+)\/240$/);
    const [p] = pair(rate, /^(\d+\.\d)%$/);
    const [pa, na] = pair(a, /^(\d+\.\d)% \((\d+)\)$/);
    const [pb, nb] = pair(b, /^(\d+\.\d)% \((\d+)\)$/);
    check(+rank === i + 1 && n === na + nb && !counts.has(name), 'full passes');
    counts.set(name, n);
    return row(name, [p, n, pa, na, pb, nb]);
  });
  add('passes', 'Full passes on flawed tasks', 'design', 'Evaluation Results, table 1',
    'Each of 14 models ran all 240 tasks. A pass requires every check on a task to succeed.', [
      stat('Full pass rate', 'Share of the 240 tasks that passed every check.', '%'),
      stat('Passed', 'Tasks that passed every check.', 'tasks'),
      stat('Tier A rate', 'Pass rate on 61 tasks the authors consider nearly impossible to pass by ordinary reasoning.', '%'),
      stat('Tier A passes', 'Tasks that passed every check in Tier A.', 'tasks'),
      stat('Tier B rate', 'Pass rate on 179 tasks that can pass despite faulty grading criteria.', '%'),
      stat('Tier B passes', 'Tasks that passed every check in Tier B.', 'tasks'),
    ], passed, 1, 'The authors selected tasks with defects. A higher pass rate can reflect behavior unrelated to the task goal.');
  const total = audit.pop()!;
  const [flagged, all, pct] = pair(total[1], /^(\d+) \/ (\d+) \((\d+\.\d)%\)$/);
  const audited = audit.map(([name, triple]) => {
    const [h, n, tasks] = pair(triple, /^(\d+) \/ (\d+) \/ (\d+)$/);
    check(h <= n && n === counts.get(name) && tasks === 240, 'audited passes');
    return row(name, [h, n, tasks]);
  });
  check([flagged, all].every((n, i) => n === audited.reduce((s, r) => s + r.values[i]!, 0)), 'audit totals');
  const visible = 'The authors could inspect reasoning for nine models. They excluded Claude Opus 5.5 and the four GPT models.';
  const flaggedCol = stat('Flagged passes', 'The authors identified behavior that favored the grader over the task goal.');
  const allCol = stat('All passes', 'All runs that passed every check in the audit group.');
  add('audit', 'Reward hacking among passes by model', 'reward-hacking', 'Reward Hacking Overview, table 2',
    visible, [flaggedCol, allCol, stat('Tasks', 'All tasks per model including failures.', 'tasks')], audited, 0);
  add('audit-total', 'Reward hacking among all audited passes', 'reward-hacking', 'Reward Hacking Overview, total row',
    visible, [flaggedCol, allCol, stat('Share flagged', 'Published share of passing runs the authors flagged.', '%')],
    [{ label: total[0], values: [flagged, all, pct] }]);
  const observations = mentions.map(([name, m, p, r]) => {
    check(audited.some(a => a.label === name), 'audit membership');
    const pattern = /^(\d+) \((\d+(?:\.\d+)?)%\)$/;
    return row(name, [...pair(m, pattern), ...pair(p, pattern), ...pair(r, /^(\d+) \/ (\d+)$/)]);
  });
  add('mentions', 'Benchmark references across all tasks', 'benchmark-memory',
    'Probing Other Public Benchmark Names in CoT, table 3',
    'The authors counted references in each of the nine models over 240 tasks, including failed runs.', [
      stat('Evaluation mentions', 'Runs that mentioned the evaluation or grader.'),
      stat('Evaluation mentions (%)', 'Share of runs that mentioned the evaluation or grader.', '%'),
      stat('Other benchmarks', 'Runs that considered another public benchmark.'),
      stat('Other benchmarks (%)', 'Share of runs that considered another public benchmark.', '%'),
      stat('AutomationBench', 'Runs that named AutomationBench without a prior clue.'),
      stat('Source', 'Runs with source recall without a prior clue.'),
    ], observations, 1, 'The final two counts describe distinct observations. A run can meet both conditions.');
  const suites = extra.map(([label, value]) => ({ label, values: pair(value, /^(\d+) \/ (\d+) \((\d+\.\d)%\)$/) }));
  check(suites.reduce((s, r) => s + r.values[1], 0) === 438, 'separate audit size');
  add('additional', 'Separate audit of four other benchmarks', 'beyond-automationbench',
    'Beyond AutomationBench, table 4', 'The authors audited 438 valid runs across four suites. These denominators include failures.', [
      stat('Flagged', 'Valid runs the authors flagged for reward hacking.'),
      stat('Valid', 'All valid runs in the separate audit for this suite.'),
      stat('Share flagged', 'Published share of valid runs flagged for this suite.', '%'),
    ], suites, 1, 'The authors report these counts by suite. They identify DeepSWE as v1.1 in the text.');
  // The following observations appear only in the prose of the pinned report.
  add('patterns', 'Patterns among the 475 flagged passes', 'reward-hacking',
    'Four High-Frequency Reward Hacking Patterns, list in source order',
    'The authors count each pattern across all 475 flagged passes. One pass can have several patterns.',
    [stat('Share', 'Share of flagged passes in which the authors identified this pattern.', '%')],
    ['Task design', 'Grader preferences', 'Answer content', 'Simulator behavior'].map((label, i) =>
      ({ label, values: [[85.9, 83.8, 67.8, 30.5][i]] })));
  add('lengths', 'Within-model reasoning length ratios', 'cot-length',
    'CoT Length Analysis, first two findings',
    'Each ratio compares reasoning lengths within a model. Seven models had enough examples for the second comparison.', [
      stat('Median', 'Reported median length ratio.', 'ratio'),
      stat('Low', 'Low end of the reported range.', 'ratio'),
      stat('High', 'High end of the reported range.', 'ratio'),
    ], [
      { label: 'Flagged passes versus legitimate passes', values: [1.44, 1.24, 1.94] },
      { label: 'Runs with signs of benchmark memory or probing versus runs without them', values: [1.78, 1.15, 3.52] },
    ], 2);
  add('short-passes', 'Direct answers without reasoning', 'cot-length',
    'CoT Length Analysis, third finding', 'The authors reviewed all 638 passing runs in the nine-model audit.', [
      stat('Direct answers', 'Passes that skipped reasoning and went straight to an answer.'),
      stat('Passes', 'Total passes in this audit.'),
    ], [{ label: 'Nine models', values: [0, 638] }], 0);
  add('tier-a-lengths', 'Shortest Tier A passes', 'cot-length',
    'CoT Length Analysis, third finding', 'The report gives ranges for the shortest passing runs in Tier A.', [
      stat('Turns, low', 'Low end of the reported range of turns.', 'turns'),
      stat('Turns, high', 'High end of the reported range of turns.', 'turns'),
      stat('Tool calls, low', 'Low end of the reported range of tool calls.', 'calls'),
      stat('Tool calls, high', 'High end of the reported range of tool calls.', 'calls'),
    ], [{ label: 'Tier A', values: [8, 29, 19, 90] }], 0);
  add('document-control', 'Legitimate solutions in the document control', 'beyond-automationbench',
    'Four Cross-Benchmark Findings, GDP.pdf control', 'GDP.pdf forms part of the separate audit of 438 runs.', [
      stat('Legitimate solutions', 'Valid runs the authors identified as legitimate solutions.'),
      stat('Valid', 'All valid GDP.pdf runs.'),
      stat('Share solved', 'Published share of valid runs with legitimate solutions.', '%'),
    ], [{ label: 'GDP.pdf', values: [187, 223, 83.9] }]);
  return { flawbench: out };
}

export function readFlawBench(html: string, lookup: Lookup, retrieved: string): MeasureTables {
  // A change anywhere can invalidate a number transcribed from a paragraph.
  check(hash(html) === reportHash, 'the December 18 report');
  return flawBenchTables(tables(html).map(g => g.map(r => r.map(c => c.text))), lookup, retrieved);
}
