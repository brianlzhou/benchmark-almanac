// The submitter in #715 permits automated reading with attribution to CmdBench.
// robots.txt allows the public index, run JSON and benchmark page. Read the
// static run ledger for set membership and display names. Never open a build.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { text } from '../html.ts';

export const cmdId = 'cmdbench-lava-lamp-v1';
const root = 'https://cmdbench.com/';
const page = root + 'benchmarks/lava-lamp/v1/';
const promptHash = '41373a84940d431918ef0e93e9325d0d5f1e69b3300d30825166abeac9ff2a47';
const restrictedHash = '92bcb6a62616b2df5ba67c21334bc1958f99d2c16cf8dc3184a249039182c7f8';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const harnesses = new Map([
  ['claude-code', ['claude-code', 'Claude Code']], ['codex-cli', ['codex', 'Codex CLI']],
  ['opencode', ['opencode', 'OpenCode']], ['antigravity-cli', ['antigravity', 'Antigravity CLI']],
  ['cursor-cli', ['cursor-cli', 'Cursor CLI']], ['devin-cli', ['devin', 'Devin CLI']],
]);
const checks = [
  ['artifact-integrity', 'Single file', true], ['visible-render', 'Visible content', true],
  ['autonomous-motion', 'Animation', true], ['power-control', 'Switch', false],
  ['mobile-overflow', 'Mobile layout', false], ['frame-performance', 'Frame rate', false],
  ['browser-errors', 'No browser errors', true], ['external-requests', 'No external requests', true],
] as const;
const score = (name: string, definition: string, unit = '0 or 1'): MeasureColumn =>
  ({ name, definition, unit, better: 'higher', kind: 'score' });
const stat = (name: string, definition: string, unit = 'count'): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });
const columns = [
  score('Works', 'CmdBench’s verdict. A build works if it passes every required check.'),
  score('Checks passed', 'Number of required and advisory checks that passed.', 'out of 8'),
  stat('Build time', 'Generation time in the run record.', 'ms'),
  stat('API equivalent', 'Cost at API rates. This estimate does not show what the runner paid.', 'USD'),
  stat('Throughput', 'Recorded output tokens per second.', 'tokens/s'),
  stat('Output', 'Output tokens, including partial counts where marked.', 'tokens'),
  ...checks.map(([, name, required]) => score(name, (required ? 'Required' : 'Advisory') + ' browser check. One means it passed.')),
  stat('First content', 'Time to first content.', 'ms'),
  stat('Input', 'Total input tokens.', 'tokens'),
  stat('Uncached input', 'Input tokens outside the cache.', 'tokens'),
  stat('Cache reads', 'Input tokens read from cache.', 'tokens'),
  stat('Cache writes', 'Tokens written to cache.', 'tokens'),
  stat('Reasoning', 'Reasoning tokens.', 'tokens'),
  stat('Actual charge', 'The charge in the run record, when the harness supplied one.', 'USD'),
  stat('Requests', 'Model requests the harness detected.'),
  stat('Tool calls', 'Tool calls the harness logged.'),
  stat('Accepted', 'Tool calls the harness accepted.'),
  stat('Rejected', 'Tool calls the harness rejected.'),
  stat('Undecided', 'Tool calls without an acceptance decision.'),
  stat('Failed', 'Failed tool calls. An accepted call can fail.'),
];
type Indexed = { id: string; path: string; benchmark: string; version: string; agent: string; episode: null };
type Display = Record<string, string>;
type Run = {
  id: string; startedAt: string; endedAt: string; status: string; works: boolean; terminalReason: string;
  revision: number; revisions: { revision: number; works: boolean | null }[];
  agent: { slug: string; model: string; effort: string; harnessVersion: string; serviceTier: string | null; inputTransport: string };
  harnessMode: string; experiment: { kind: string; episode: string | null };
  benchmarkIdentity: { benchmark: string; version: string; contractVersion: number; deadlineMs: number; promptSha256: string };
  promptAddition?: { line: string; sentPromptSha256: string };
  checks: { id: string; passed: boolean; blocker: boolean }[];
  verification: { completed: boolean; benchmarkEligible: boolean };
  metrics: unknown[];
  telemetry: {
    actualChargeUsd: number | null; apiEquivalentUsd: number | null; costBasis?: string;
    detected: { requests: number | null }; generationMs: number | null; firstContentMs: number | null;
    outputTokensPerSecond: number | null; tokensComplete: boolean;
    tokens: Record<string, { kind: string; value: number | null }>;
    tools: Record<string, number> | null;
  };
};
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('CmdBench Lava lamp v1 changed ' + what);
}
function observed(n: number | null, count = false) {
  check(n === null || (Number.isFinite(n) && n >= 0 && (!count || Number.isSafeInteger(n))), 'measurement');
  return n;
}

export function cmdRun(raw: string, indexed: Indexed, display: Display, prompt: string, retrieved: string,
  resolve: (label: string) => string | undefined) {
  const run = JSON.parse(raw) as Run;
  const { agent, benchmarkIdentity: b, telemetry: t, promptAddition: extra } = run;
  const harness = harnesses.get(agent.slug);
  const effort = agent.effort === 'xhigh' ? 'extra high' : agent.effort;
  const set = Number(display.cohort);
  check(run.id === indexed.id && display.harness === indexed.agent && indexed.agent === agent.slug && harness &&
    display.name && display.search.startsWith(display.name.toLowerCase() + ' ') &&
    display.search.endsWith(' ' + agent.model.toLowerCase() + ' ' + effort) &&
    display.effort === agent.effort && /^(default|low|medium|high|xhigh|max)$/.test(agent.effort) &&
    agent.harnessVersion?.trim() && (agent.serviceTier === null || agent.serviceTier === 'default') &&
    Number.isSafeInteger(set) && set > 0, 'configuration for ' + run.id);
  check(b.benchmark === 'lava-lamp' && b.version === 'v1' && b.contractVersion === 1 && b.promptSha256 === promptHash &&
    agent.inputTransport === 'prompt-only' && run.harnessMode === 'runner' &&
    run.experiment.episode === null && ['single', 'effort-pair'].includes(run.experiment.kind) &&
    [600000, 1200000, 3600000, 10800000].includes(b.deadlineMs), 'protocol');
  if (extra !== undefined) check(extra.sentPromptSha256 === restrictedHash &&
    hash(prompt + '\n\n' + extra.line) === restrictedHash, 'prompt addition');
  const capped = run.status === 'capped_time';
  check(run.verification.completed === true && run.verification.benchmarkEligible === true &&
    (capped ? run.terminalReason === 'budget_exhausted' : run.status === 'completed' && run.terminalReason === 'completed') &&
    run.metrics.length === 0 && /^\d{4}-\d\d-\d\dT/.test(run.startedAt) && Date.parse(run.startedAt) <= Date.parse(run.endedAt) &&
    run.endedAt.slice(0, 10) <= retrieved, 'status or dates');
  check(run.revision === run.revisions.length && run.revisions.at(-1)?.revision === run.revision &&
    run.revisions.at(-1)?.works === run.works && run.checks.length === checks.length, 'revision');
  const passed = checks.map(([id, , blocker], i) => {
    const c = run.checks[i];
    check(c.id === id && c.blocker === blocker && typeof c.passed === 'boolean', 'check ' + id);
    return Number(c.passed);
  });
  check(run.works === run.checks.every(c => !c.blocker || c.passed) &&
    display.verdict === (run.works ? 'works' : 'fails'), 'verdict');

  // The public ledger omits partial counts from numeric sorting. The run
  // record still reports them, and the visible cards mark them as partial.
  check(typeof t.tokensComplete === 'boolean' &&
    (t.costBasis === undefined || t.costBasis === 'computed-list-price') &&
    (t.generationMs === null || t.generationMs <= b.deadlineMs), 'telemetry');
  const tokens = ['output', 'input', 'uncachedInput', 'cacheRead', 'cacheWrite', 'reasoning'].map(k => {
    const { kind, value } = t.tokens[k];
    check(kind === 'unavailable' ? value === null : (kind === 'reported' || kind === 'derived') && value !== null, k);
    return observed(value, true);
  });
  const ledger = (key: string, n: number | null) => check(n === null ? display[key] === undefined :
    !!display[key] && Number(display[key]) === n, 'ledger ' + key);
  ledger('time', t.generationMs);
  ledger('cost', t.tokensComplete ? t.apiEquivalentUsd : null);
  ledger('speed', t.tokensComplete ? t.outputTokensPerSecond : null);
  ledger('tokens', t.tokensComplete ? tokens[0] : null);
  const calls = ['calls', 'accepted', 'rejected', 'undecided', 'failed'].map(k =>
    t.tools === null ? null : observed(t.tools[k], true));
  if (t.tools) check(t.tools.accepted + t.tools.rejected + t.tools.undecided === t.tools.calls &&
    t.tools.failed <= t.tools.calls, 'tool calls');
  const values = [Number(run.works), passed.reduce<number>((a, b) => a + b, 0), observed(t.generationMs),
    observed(t.apiEquivalentUsd), observed(t.outputTokensPerSecond), tokens[0], ...passed, observed(t.firstContentMs),
    ...tokens.slice(1), observed(t.actualChargeUsd), observed(t.detected.requests, true), ...calls];
  const version = agent.harnessVersion.replace(/^(codex-cli |opencode |devin )| \(Claude Code\)$/g, '');
  const setting = [harness[1] + ' ' + version, effort + ' effort', agent.serviceTier && 'default tier',
    agent.model === 'qwen4-35b-a3b-mix31g' && 'Mix31G', run.experiment.kind === 'effort-pair' && 'effort pair', capped && 'time limit reached',
    !t.tokensComplete && (tokens[0] === null ? 'tokens unavailable' : 'partial tokens'),
    t.costBasis && 'list price', run.startedAt.slice(0, 16).replace('T', ' '),
    run.id.slice(0, 8) + ' r' + run.revision].filter(Boolean).join(' · ');
  // Keep separately named local and looped configurations out of the base model.
  const model = /^(Looped |Qwen4 .*(MTP|NVFP4))/.test(display.name) ? undefined : resolve(display.name);
  const row: MeasureRow = { label: display.name, ...(model && { model }), harnessId: harness[0], setting, values };
  const order = ['default', 'low', 'medium', 'high', 'xhigh', 'max'].indexOf(agent.effort);
  return { set, limit: b.deadlineMs / 60000, restricted: !!extra, order, row };
}

export async function cmdTables(read: (url: string) => Promise<string>, resolve: (label: string) => string | undefined,
  retrieved: string, prior: MeasureTable[]) {
  const index = JSON.parse(await read(root + 'index.json')) as {
    publicDataVersion: number; contractVersion: number; benchmarks: { id: string; version: string; path: string; contractVersion: number; unscored?: boolean }[];
    runs: Indexed[];
  };
  const defs = index.benchmarks.filter(b => b.id === 'lava-lamp' && b.version === 'v1');
  check(index.publicDataVersion === 1 && index.contractVersion === 2 && defs.length === 1 && defs[0].contractVersion === 1 &&
    !defs[0].unscored && root + defs[0].path === page + 'benchmark.json', 'index');
  const spec = JSON.parse(await read(page + 'benchmark.json'));
  check(spec.id === 'lava-lamp' && spec.version === 'v1' && spec.contractVersion === 1 &&
    spec.promptSha256 === promptHash && hash(spec.composedPrompt) === promptHash, 'prompt');
  const records = index.runs.filter(r => r.benchmark === 'lava-lamp' && r.version === 'v1');
  const byId = new Map(records.map(r => [r.id, r]));
  check(records.length >= 140 && byId.size === records.length &&
    new Set(records.map(r => r.id.slice(0, 8))).size === records.length && records.every(r =>
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(r.id) &&
    r.path === 'runs/' + r.id + '/run.json' && r.episode === null), 'run roster or path');

  const html = await read(page);
  const ledger = new Map<string, Display>();
  for (const [, attrs, cells] of html.matchAll(/<tr\b([^>]*\bdata-wb-run="[^"]+"[^>]*)>([\s\S]*?)<\/tr>/g)) {
    const display = Object.fromEntries([...attrs.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(m => [m[1], text(m[2])]));
    const id = cells.match(/class="wb-ledger-build" href="\/runs\/([a-f0-9-]+)\/"/)?.[1];
    check(id && byId.has(id) && !ledger.has(id), 'ledger run ID');
    ledger.set(id, display);
  }
  check(ledger.size === records.length && new Set([...ledger.values()].map(v => v.name)).size >= 36, 'ledger coverage');

  const results = [];
  for (let i = 0; i < records.length; i += 3) {
    results.push(...await Promise.all(records.slice(i, i + 3).map(async record =>
      cmdRun(await read(root + record.path), record, ledger.get(record.id)!, spec.composedPrompt, retrieved, resolve))));
  }
  const tables = new Map<string, MeasureTable>();
  for (const { set, restricted, limit, row } of results.sort((a, b) => a.set - b.set || Number(a.restricted) - Number(b.restricted) ||
    a.row.label.localeCompare(b.row.label, 'en') || a.order - b.order || a.row.setting!.localeCompare(b.row.setting!, 'en'))) {
    const key = 'set-' + set + (restricted ? '-workspace' : '');
    const title = 'Set ' + set + ' · ' + limit + ' minutes' + (restricted ? ' · workspace restriction' : '');
    if (!tables.has(key)) tables.set(key, {
      key, title, source: page, retrieved, locator: 'CmdBench, Lava lamp v1, set ' + set + ' and linked run records',
      condition: 'Each row shows one attempt. The time limit was ' + limit + ' minutes.' +
        (restricted ? ' These runs added an instruction to stay inside the workspace.' : ''),
      note: 'One means the build passed. Five required checks decide the verdict. CmdBench also records three advisory checks. Each setting includes the local start time, run ID prefix and grading revision.',
      columns, rows: [],
    });
    const table = tables.get(key)!;
    check(table.title === title, 'deadline within set ' + set);
    table.rows.push(row);
  }
  // CmdBench can renumber sets or regrade published runs. Both need review.
  check(tables.size >= 14, 'comparison sets');
  for (const before of prior) {
    const after = tables.get(before.key);
    check(after && before.title === after.title, 'comparison set ' + before.key);
    // Preserve row numbers in links from the harness pages when new runs arrive.
    const additions = [...after.rows];
    for (const row of before.rows) {
      const i = additions.findIndex(next => isDeepStrictEqual(row, next));
      check(i >= 0, 'history in ' + before.key);
      additions.splice(i, 1);
    }
    after.rows = [...before.rows, ...additions];
  }
  return [...tables.values()];
}
