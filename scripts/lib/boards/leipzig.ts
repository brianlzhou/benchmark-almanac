// Two dated Leipzig-100 tables. A repeated comparison must agree across the source pages
// before it can contribute the December breakdown to its original September setup.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { tables, text, type Cell } from '../html.ts';

type Metrics = Record<string, number>;
type Row = LeaderboardRow & { metrics: Metrics };
interface Setup {
  row: Row;
  effort: string;
  cap: string;
  usageNote: string;
}
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Leipzig-100 changed: ' + what);
}
const visible = (c: Cell) => text(c.html.replace(/<span\b[^>]*role="tooltip"[^>]*>[\s\S]*?<\/span>/g, ''));
const key = ({ row, effort, cap }: Setup) =>
  JSON.stringify([row.model, effort, row.metrics.webSearch, row.metrics.codeExecution, cap]);

// The visible counts use millions to one decimal place. Keep each count independently.
// A rounded input plus a rounded output need not equal the displayed total.
function usage(cell: Cell, previous: boolean, metrics: Metrics) {
  const total = visible(cell);
  if (previous && cell.text === '&mdash;' && cell.attrs['data-value'] === '') return { usageNote: '' };
  const m = cell.text.match(/^(\d+\.\d)M (\d+\.\d)M input · (\d+\.\d)M output (\d+) (solver attempts|requests)\.(.*)$/);
  check(m && total === m[1] + 'M' && m[5] === (previous ? 'solver attempts' : 'requests'), 'usage');
  const [sum, input, output] = m.slice(1, 4).map(v => Math.round(Number(v) * 10_000));
  check([sum, input, output, Number(m[4])].every(Number.isSafeInteger) && sum > 0 && output > 0 &&
    Math.abs(sum - input - output) <= 1000 && Number(m[4]) > 0, 'rounded totals');
  metrics.totalTokens = sum;
  metrics.inputTokens = input;
  metrics[previous ? 'attempts' : 'requests'] = Number(m[4]);
  const usageNote = m[6].trim();
  if (previous) {
    const raw = Number(cell.attrs['data-value']);
    check(Number.isSafeInteger(raw) && Math.abs(raw - sum * 100) <= 50_000, 'September token total');
    metrics.reportedTokens = raw;
    if (usageNote === 'Nine failed calls returned no usage counts.') metrics.missingUsage = 9;
    else if (usageNote === 'Two attempts have estimated usage.') metrics.estimatedUsage = 2;
    else if (usageNote === 'Three attempts have estimated usage.') metrics.estimatedUsage = 3;
    else if (usageNote === 'One failed attempt has estimated usage.') metrics.estimatedUsage = 1;
    else if (usageNote === 'The provider returned zero recorded tokens for 21 failed calls.') metrics.zeroUsage = 21;
    else if (usageNote === 'Twelve attempts have estimated usage and four failures have no usage counts. Two reused answers are counted under GPT-6 Astra.') {
      metrics.estimatedUsage = 12;
      metrics.missingUsage = 4;
      metrics.reused = 2;
    } else check(!usageNote || usageNote === 'Input was estimated from billing. Output is what the logger captured and may be incomplete.', 'September usage note');
  }
  return { tokens: output, usageNote };
}

function septemberRow(cells: Cell[]): Setup {
  check(cells.length === 7, 'September columns');
  const [name, thinking, web, code, fail, correct, tokens] = cells;
  const [label, effort, search, execution, failures, solved] = cells.map(c => c.attrs['data-value']);
  check(label && name.text.startsWith(label + ' effort ' + effort) && /^(default|max|xhigh|high)$/.test(effort), 'September name or effort');
  const model = label.replace(/\*$/, '');
  const capText = visible(thinking);
  check(capText.startsWith(effort + ' '), 'September effort');
  const cap = capText.slice(effort.length + 1).replace(' tokens', '');
  check((model === 'Grok-4.3') === (cap === 'no output cap') && (model === 'Gemini 3.8 Flash') === (cap === '65,536'), 'September cap unit');
  const metrics: Metrics = { failures: Number(failures), webSearch: Number(search), codeExecution: Number(execution) };
  if (thinking.text.includes('Highest effort this model supports')) metrics.levelsBelowMax = 0;
  metrics.maxOutputMarked = Number(thinking.text.includes("The model's maximum output allowance"));
  if (cap === '65,536') metrics.outputCapTokens = 65_536;
  else if (cap !== 'no output cap') {
    const limit = cap.match(/^(\d+)k(?:, (\d+)k thinking)?$/);
    check(limit && Number(limit[1]) > 0 && Number.isSafeInteger(Number(limit[1])), 'September output cap');
    metrics.outputCapK = Number(limit[1]);
    if (limit[2]) metrics.thinkingBudgetK = Number(limit[2]);
    if (effort === 'high' && model.startsWith('Claude ')) metrics.thinkingBudgetK = 100;
  }
  for (const [cell, flag] of [[web, search], [code, execution]] as const) {
    check((flag === '1' && visible(cell) === '✓') || (flag === '0' && visible(cell) === '&ndash;'), 'September tools');
  }
  check(web.text === (search === '1' ? '✓ Web search was enabled' : '&ndash; No web search') &&
    code.text === (execution === '1' ? '✓ A code interpreter was enabled' : '&ndash; No code interpreter'), 'September tool labels');
  check(/^\d+$/.test(failures) && visible(fail) === (failures === '0' ? '&ndash;' : failures) &&
    /^\d+$/.test(solved) && correct.text === solved + '%' && Number(solved) + metrics.failures <= 100, 'September counts');
  const { tokens: output, usageNote } = usage(tokens, true, metrics);
  const summary = ['effort ' + effort, search === '1' ? 'web search' : '', execution === '1' ? 'code' : '',
    failures === '0' ? '' : failures + (failures === '1' ? ' failure' : ' failures')].filter(Boolean).join(', ');
  check(name.text.replace(/ ,/g, ',') === label + ' ' + summary, 'September mobile setup');
  // Keep the existing September key, including the empty default and the asterisk-free model name.
  const setting = [effort === 'default' ? '' : effort, search === '1' ? 'web search' : '', execution === '1' ? 'code' : ''].filter(Boolean).join(', ');
  return { row: { model, score: Number(solved), setting: setting || undefined, tokens: output, metrics }, effort, cap, usageNote };
}

const outcomes = [
  ['Solved', 'solved'], ['Wrong answer', 'wrongAnswers'], ['Tool-call limit', 'toolCallLimit'],
  ['Token cap', 'tokenCap'], ['No answer', 'noAnswer'], ['Persistent failure', 'persistentFailures'],
] as const;

function leipzigCounts(score: Cell) {
  const label = score.html.match(/aria-label="([^"]+) of 100"/)?.[1];
  check(label && (score.html.match(/aria-label=/g) ?? []).length === 1, '100-problem denominator');
  const counts: Metrics = {};
  const fields: string[] = [];
  let total = 0;
  // An omitted category can only be zero if the printed categories exhaust all 100.
  for (const [name, key] of outcomes) {
    const n = Number(label.match(new RegExp('(?:^|, )' + name + ' (\\d+)(?=, |$)'))?.[1] ?? 0);
    if (n) fields.push(name + ' ' + n);
    total += n;
    counts[key] = n;
  }
  const widths = [...score.html.matchAll(/style="width: (\d+)%;/g)].map(m => Number(m[1]));
  check(total === 100 && fields.join(', ') === label && visible(score) === counts.solved + '%' &&
    widths.join() === Object.values(counts).filter(Boolean).join() &&
    score.text === counts.solved + '% ' + fields.map(s => s.replace(/ (\d+)$/, ': $1')).join(' '), 'outcome breakdown');
  const { solved, ...rest } = counts;
  return { solved, rest };
}

function toolFlags(tools: Cell) {
  const flags = tools.text.match(/^Web search (on|off), code execution (on|off)$/);
  check(flags && [...tools.html.matchAll(/<svg class="(on|off)"/g)].map(m => m[1]).join() === flags.slice(1).join(), 'tool flags');
  return flags;
}

// The Date column belongs to the separate stability table. Only its month is known.
// Check both the row spans and the mobile copy before accepting the report.
function checkStability(rows: Cell[][]) {
  const expected = new Set([
    'Gemini 4 Neon|on|on|Dec 2026', 'Gemini 4 Neon|off|off|Dec 2026',
    'Gemini 3.1 Pro|off|on|May 2026', 'Claude Opus 4.7|on|off|May 2026', 'GPT-5.5|on|on|May 2026',
  ]);
  let second = false;
  for (const cells of rows) {
    check(cells.length === (second ? 4 : 7), 'stability columns');
    const [run, ...values] = cells.slice(-4);
    check(run.text === (second ? 'Run 2' : 'Run 1') && values.every(c => /^\d+(?:\.\d)?%$/.test(c.text) &&
      Number(c.text.slice(0, -1)) <= 100), 'stability run or percentages');
    if (second) { second = false; continue; }
    const [name, tools, date] = cells;
    const [, search, code] = toolFlags(tools);
    const label = name.text.split(' Web search ')[0];
    second = date.text === 'May 2026';
    check(name.html.includes(tools.html) && name.text === [label, tools.text, date.text].join(' ') &&
      expected.delete([label, search, code, date.text].join('|')) &&
      [name, tools, date].every(c => c.attrs.rowspan === (second ? '2' : '1')), 'stability groups');
  }
  check(!second && expected.size === 0, 'stability row count');
}

function decemberRow(cells: Cell[]) {
  check(cells.length === 6, 'December columns');
  const [name, thinking, tools, limit, tokens, score] = cells;
  const model = name.text.split(' Thinking level ')[0].replace(/ Sep 2026$/, '');
  const previous = name.text.startsWith(model + ' Sep 2026 ');
  const effort = thinking.text.match(/^Thinking level (max|xhigh|high), the highest for this model(?: is (?:max|xhigh))?$/)?.[1];
  const flags = toolFlags(tools);
  const cap = limit.text;
  check(model && effort && thinking.html.includes('aria-label="' + effort + '"'), 'December setup');
  check(name.html.includes(thinking.html) && name.html.includes(tools.html) &&
    name.text === [model, ...(previous ? ['Sep 2026'] : []), thinking.text, tools.text, cap, visible(tokens)].join(' '), 'mobile setup');
  check(cap === (previous ? '128k' : model.startsWith('Gemini 4 ') ? '256k' : '64k'), 'December output cap');
  const levelsBelowMax = thinking.text.endsWith(' is max') ? 2 : thinking.text.endsWith(' is xhigh') ? 1 : 0;
  const dots = [...thinking.html.matchAll(/<i( class="on")?><\/i>/g)].map(m => m[1] ? '1' : '0');
  check(dots.join('') === ['111', '110', '100'][levelsBelowMax], 'December thinking levels');
  const { solved, rest } = leipzigCounts(score);
  const metrics: Metrics = { webSearch: Number(flags[1] === 'on'), codeExecution: Number(flags[2] === 'on'), outputCapK: Number(cap.slice(0, -1)), levelsBelowMax, ...rest };
  const { tokens: output, usageNote } = usage(tokens, false, metrics);
  check(metrics.requests >= 100, 'December requests');
  if (!previous) {
    // Check membership independently of rank. Only Neon and Hydrogen add a lower thinking level.
    const full = metrics.webSearch && metrics.codeExecution;
    const both = model === 'Gemini 4 Neon' || model === 'Gemini 4 Hydrogen';
    const one = model === 'Gemini 3 Flash' || model === 'Gemini 3.6 Flash';
    check(both ? effort === 'xhigh' || (effort === 'high' && full) : effort === 'high' && (!one || full), 'December setup grid');
  }
  if (!previous && usageNote) {
    const missing = usageNote.match(/^(\d+) failed requests? returned no usage counts\.$/);
    check(missing && Number(missing[1]) > 0 && Number(missing[1]) <= metrics.requests, 'December usage note');
    metrics.missingUsage = Number(missing[1]);
  }
  const setting = [effort, 'web search ' + flags[1], 'code ' + flags[2], cap + ' output cap'].join(', ');
  const row = { model, score: solved, setting, tokens: output, metrics, source: 'december', submitter: 'Christian Stump' };
  return { row, effort, cap, usageNote, previous, rest };
}

export function leipzigRows(september: string, december: string): LeaderboardRow[] {
  const rendered = (s: string) => s.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  september = rendered(september);
  december = rendered(december);
  const older = tables(september);
  const newer = tables(december);
  check(september.includes('<title>ScienceBench · Leipzig Benchmark results, September 28, 2026</title>') &&
    september.includes('Share of the 100 research-level problems that each model answered correctly.') &&
    september.includes('an advisory 100k budget under its 128k cap') &&
    september.includes('Gemini 3.8 Flash was run without the code interpreter, and was allowed a second attempt.') &&
    older.length === 1 && older[0].length === 21 &&
    older[0][0].map(visible).join('|') === 'Model Name|Effort|Web Search|Code Execution|Failures|Correct Answer|Tokens', 'September scope');
  check(december.includes('<title>ScienceBench · Gemini Models on the Leipzig-100</title>') && december.includes('>Dec 16, 2026</span>') &&
    december.includes('24 setups with and without web search and code execution, the top models of September 2026 for reference') &&
    december.includes("Gemini 4 answers that reached Google's 64k per request were continued up to this limit.") &&
    december.includes("Three filled dots: the model's highest thinking level; two: one level below; one: two levels below.") &&
    december.includes('All December runs were performed by Christian Stump') &&
    december.includes('Share of the 100 problems solved. Every run counts, failed ones included.') &&
    december.includes('Input plus output tokens of all requests for the 100 problems, reruns and continuations included.') &&
    december.includes('Each row: 10 runs of each of the same 100 problems. The 20 runs of May 2026 form two independent sets, Run 1 and Run 2.') &&
    newer.length === 2 && newer[0].length === 31 &&
    newer[1][0]?.map(visible).join('|') === 'Model|Tools|Date|Run|Solved per run|Two runs disagree|Same in all 10' &&
    newer[0][0].map(visible).join('|') === 'Model|Thinking|Tools|Output cap|Tokens|Solved', 'December scope');
  checkStability(newer[1].slice(1));
  const original = older[0].slice(1).map(septemberRow);
  const bySetup = new Map(original.map(s => [key(s), s]));
  const rows = original.map(s => s.row);
  const repeats = new Set<string>();
  check(bySetup.size === 20 && new Set(rows.map(r => r.model)).size === 19, 'September duplicates');
  for (const setup of newer[0].slice(1).map(decemberRow)) {
    const { row, previous, rest } = setup;
    const id = key(setup);
    if (previous) {
      const same = bySetup.get(id);
      const m = same?.row.metrics;
      check(same && !repeats.has(id) && !same.row.source && same.row.score === row.score &&
        same.row.tokens === row.tokens && same.usageNote === setup.usageNote &&
        m?.attempts === row.metrics.requests && m.totalTokens === row.metrics.totalTokens &&
        m.inputTokens === row.metrics.inputTokens && m.failures === rest.noAnswer &&
        rest.toolCallLimit + rest.tokenCap + rest.persistentFailures === 0, 'September comparison');
      check(m.levelsBelowMax == null || m.levelsBelowMax === row.metrics.levelsBelowMax, 'September thinking levels');
      Object.assign(same.row.metrics, rest, { levelsBelowMax: row.metrics.levelsBelowMax });
      repeats.add(id);
    } else {
      check(!bySetup.has(id) && /^Gemini (?:4 (?:Carbon|Hydrogen|Neon)|3\.[68] Flash|3 Flash|3\.1 Pro)$/.test(row.model), 'December duplicates or model');
      bySetup.set(id, setup);
      rows.push(row);
    }
  }
  check(repeats.size === 6 && rows.length === 44, 'setup count');
  const unique = new Set(rows.map(r => JSON.stringify([r.model, r.setting])));
  check(unique.size === rows.length, 'duplicate ranking key');
  return rows;
}
