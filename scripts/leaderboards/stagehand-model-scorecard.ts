import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { pausedURL } from '../../src/lib/source-pauses.ts';
import { tables, text } from '../lib/html.ts';
import { bodyHooks, today } from '../lib/util.ts';

const benchmark = 'stagehand-model-scorecard';
const url = 'https://tokenspend.dev/evals/stagehand';
const aliases: Record<string, string> = {
  'Opus 5.5': 'claude-opus-5-5', 'GPT-6 Astra': 'gpt-6-astra', 'DeepSeek V4.1 Flash': 'deepseek-v4-1-flash',
  'Fable 5.1': 'claude-fable-5-1', 'GPT-6 Sol': 'gpt-6-sol', 'Grok 4.7': 'grok-4-7', 'Kimi K3': 'kimi-k3', 'GLM 5.3': 'glm-5-3',
};
const ref = 'tokenspend-mini v1';
const harnesses = new Map([
  ['tokenspend-mini', [ref, 'tokenspend-mini']], ['mini-swe-agent', ['mini-swe-agent 2.4.6', 'mini-swe-agent']],
  ['Claude Code', ['Claude Code 2.1.286', 'claude-code']], ['Codex', ['Codex 0.159.3', 'codex']],
  ['Pi', ['Pi 0.99.2', 'pi']], ['Hermes', ['Hermes main-612d8e4', 'hermes-agent']],
  ['Cursor', ['Cursor 2026.09.28-64d2043', 'cursor-cli']],
]);
const ids = new Map([...harnesses.values()].map(([version, id]) => [version, id]));
const failures = ['Tests failed', 'Turn limit', 'Time limit', 'Broke the build'];
const check = (ok: unknown, what: string) => { if (!ok) throw new Error('Stagehand Model Scorecard: review ' + what); };

// Never send the task appendix, client-side copies or PR titles to the field watch.
export function reportOnly(html: string): string {
  const start = html.indexOf('<main');
  const end = html.search(/<section\b[^>]*\bid="tasks"/);
  check(start >= 0 && end > start, 'report boundaries');
  let index = 0, titles = 0;
  const report = html.slice(start, end).replace(/<table\b[\s\S]*?<\/table>/g, t => {
    if (++index !== 7) return t;
    check(t.includes('>Title<') && t.match(/<td\b/g)?.length === 36, 'task table');
    return t.replace(/(<\/th>\s*<td\b[^>]*>)[\s\S]*?(<\/td>)/g, (_, a, b) => { titles++; return a + b; });
  });
  check(!report.includes('<script') && index === 8 && titles === 12, 'aggregate scope');
  return report;
}

async function readReport() {
  check(!pausedURL(url), 'source pause');
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000),
    headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' } });
  if (response.status !== 200 || !response.body || !/^text\/html\b/i.test(response.headers.get('content-type') ?? '')) {
    await response.body?.cancel();
    throw new Error('Stagehand Model Scorecard: expected HTML report, received ' + response.status);
  }
  const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
  let html = '', bytes = 0;
  try {
    while (bytes < 1_000_000) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      check(bytes <= 1_000_000, 'report size');
      html += decoder.decode(value, { stream: true });
      if (/<section\b[^>]*\bid="tasks"/.test(html)) return reportOnly(html);
      check(!html.includes('</main>'), 'task boundary');
    }
    throw new Error('Stagehand Model Scorecard: incomplete report');
  } finally { await reader.cancel(); }
}

export function stagehandSetting(h: string, m: string): string {
  const id = ids.get(h);
  check(id, 'version ' + h);
  const common = 'First attempts, 30 min, ';
  if (id === 'cursor-cli') return common + 'no turn limit, estimated cost' +
    (m === 'Opus 5.5' ? ', medium effort, 300K context' : m === 'Kimi K3' ? ', max effort' : '');
  if (id === 'hermes-agent') return common + 'no turn limit, medium reasoning effort, no output limit';
  if (id === 'codex') return common + 'no turn limit, standard Responses profile';
  if (id === 'pi') return common + 'no turn limit';
  if (id === 'claude-code' && m !== 'Opus 5.5') return common + '60 turns, extended thinking off';
  return common + '60 turns' + (h === ref ? ', 12,000 tokens per reply, spend cap' : '');
}

const count = (s: string) => s.split(' of ').map(Number);
const bounds = (s: string) => s.replaceAll('−', '-').split(' to ').map(Number);
const wall = (s: string) => s.endsWith('s') ? [Number.parseInt(s), null] : [null, Number.parseFloat(s)];
const price = (s: string) => Number.parseFloat(s.slice(1));
const stat = (name: string, definition: string, unit = 'count'): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better: null });
const score = (name: string, definition: string, unit = 'count'): MeasureColumn =>
  ({ name, definition, unit, kind: 'score', better: 'higher' });
const tasks = stat('Tasks', 'Number of tasks in the comparison.');
const attempts = stat('Attempts', 'Number of graded attempts.');
const solved = score('Resolved', 'Attempts that passed the test and regression checks.');
const reasons = failures.map(f => stat(f, 'Attempts with the reported failure reason “' + f + '”.'));
const time = [stat('Median time in seconds', 'Median attempt duration when the report uses seconds.', 'seconds'),
  stat('Median time in minutes', 'Median attempt duration when the report uses minutes.', 'minutes')];
const turns = stat('Median turns', 'Median number of model requests per attempt.', 'turns');
const cost = stat('Cost per resolved task', 'Total cost including unsuccessful attempts, divided by resolutions. Cursor uses estimates.', 'USD');
const range = ['Lower', 'Upper'].map(x => stat(x + ' endpoint', x + ' endpoint of the reported 90% range.', 'points'));

function parse(report: string, resolve: (label: string) => string | undefined, retrieved: string) {
  const cells = tables(report).map(table => table.map(row => row.map(c => c.text)));
  const tips = [...report.matchAll(/data-tip="([^"]+)"/g)].map(m => m[1]);
  const prose = text(report.slice(report.indexOf('<section')).replace(/<(?:table|svg)\b[^>]*>[\s\S]*?<\/(?:table|svg)>/g, ' '));
  // A fixed edition. Counts, versions, qualifications, figures and the December replacements must move together.
  const digest = createHash('sha256').update(JSON.stringify([cells, tips, prose])).digest('hex');
  check(digest === '9294ece822f2361cb91ba4a5b5a4be379de751b7d945e6a4e7b9488df2e766d8', 'changed report ' + digest);
  for (const [name, id] of Object.entries(aliases)) check(resolve(name) === id, 'model ' + name);
  const [all, perTask, matrix, detail, ability, effect, difficulty, arena] = cells;
  const rows: LeaderboardRow[] = [], studies: MeasureTable[] = [];
  const study = (key: string, title: string, locator: string, condition: string, note: string, columns: MeasureColumn[], data: MeasureRow[]) =>
    studies.push({ key, title, source: url, locator, retrieved, condition, note, columns, rows: data });
  const linked = (label: string, h: string, values: (number | null)[], setting = h): MeasureRow =>
    ({ label, model: aliases[label], harnessId: ids.get(h), setting, values });
  const reference = 'All graded attempts in tokenspend-mini v1. The reference agent had five tools, 60 turns and 30 minutes. Containers had four CPUs, 5 GB of memory and no network.';
  study('reference', 'Reference harness across all runs', 'Table 1', reference,
    'Opus 5.5, GPT-6 Astra and DeepSeek V4.1 Flash ran three times. Other models ran once. Costs include unsuccessful attempts and retries, except the three discarded stalls.',
    [solved, attempts, score('Pass rate', 'Published percentage across all runs.', '%'),
      stat('Standard error', 'Standard error across the three runs, where available.', 'percentage points'), cost, ...time, turns, ...reasons],
    all.slice(1).map(([m, n, rate, usd, t, requests, why]) => {
      const [pct, se] = rate.split(' ± ');
      const counts = failures.map(f => Number(why.split(', ').find(x => x.startsWith(f + ' '))?.slice(f.length) ?? 0));
      return linked(m, ref, [...count(n), Number.parseInt(pct), se ? Number(se) : null, price(usd), ...wall(t), Number(requests), ...counts]);
    }));
  study('reference-tasks', 'Reference results by pull request', 'Table 2, including cell details', reference,
    'The setting lists outcomes in the order shown by the report. GLM 5.3 reached the 12,000-token reply limit while reasoning on five of its six failures.',
    [solved, attempts, ...reasons], perTask.slice(1).flatMap(([m, ...results], i) => results.map((_, j) => {
      const pr = perTask[0][j + 1], [tag, status] = tips[8 + i * 12 + j].split('\n');
      check(tag === m + ', ' + pr, 'task identity');
      const events = status.split(', '), frequency = (s: string) => events.filter(x => x === s).length;
      return linked(m, ref, [frequency('Resolved'), events.length, ...failures.map(frequency)], pr + ' · ' + status);
    })));

  const first: MeasureRow[] = [];
  const add = (m: string, h: string, n: string, usd: string, requests: string, t: string, cache?: string) => {
    const [resolved, total] = count(n), [seconds, minutes] = wall(t);
    const metrics: Record<string, number> = { resolved, tasks: total, costPerResolvedTask: price(usd) };
    if (requests !== 'n/a') metrics.turns = Number(requests);
    if (seconds !== null) metrics.seconds = seconds;
    if (minutes !== null) metrics.minutes = minutes;
    if (cache) metrics.cached = Number.parseInt(cache);
    const profile = stagehandSetting(h, m);
    rows.push({ model: m, harness: h, setting: profile, score: 100 * resolved / total, metrics });
    first.push(linked(m, h, [resolved, total, metrics.costPerResolvedTask, metrics.turns ?? null, seconds, minutes, metrics.cached ?? null],
      h + ' · ' + profile));
  };
  let model = '';
  for (const line of detail.slice(1)) {
    if (line.length === 1) { model = line[0]; continue; }
    const [h, n, usd, requests, t, cache] = line;
    const row = matrix.find(([label]) => label.replace(' (reference)', '') === h);
    check(row?.[matrix[0].indexOf(model)] === n.replace(' of ', '/') + ' ' + usd, 'matrix and detail agreement');
    add(model, h, n, usd, requests, t, cache);
  }
  // The two reference-only models have one run each in Table 1. Table 8 includes both on first attempts.
  for (const [m, n, , usd, t, requests] of all.slice(1)) {
    if (m !== 'Fable 5.1' && m !== 'GPT-6 Sol') continue;
    check(count(n)[1] === 12 && arena.some(r => r[1] === m + ' in tokenspend-mini'), 'reference-only model');
    add(m, ref, n, usd, requests, t);
  }
  check(rows.length === 35 && new Set(rows.map(r => r.model + '/' + r.harness)).size === 35, 'setup coverage');
  study('first-attempts', 'Tasks resolved and cost by setup', 'Tables 3 and 4, plus the single runs in Tables 1 and 8',
    'First attempts on 12 tasks. Only the reference harness ran Fable 5.1 and GPT-6 Sol. Their cache shares are unavailable. The nine untested cells in Table 3 have no rows.',
    'Cursor reports estimated costs and no turns. Hermes ignored its turn limit. Four GLM 5.3 solves in Pi took 63, 78, 105 and 122 requests. Four solves in Hermes exceeded 60 requests across models. No Codex run exceeded 60.',
    [solved, tasks, cost, turns, ...time, stat('Prompt read from cache', 'Share of prompt tokens read from cache.', '%')], first);
  study('ability', 'Model ability across harnesses', 'Table 5', 'The item response model sets average task difficulty to 1,000 points.',
    'The authors resampled tasks for the ranges. GPT-6 Astra and Fable 5.1 never missed a task, so their estimates are lower bounds.',
    [stat('Ability', 'Point estimate of model ability.', 'points'), stat('Lower bound', 'Reported score with a plus sign.', 'points'), ...range],
    ability.slice(1).map(([label, s, r]) => ({ label, model: aliases[label], values:
      [...(s.endsWith('+') ? [null, Number.parseInt(s)] : [Number(s), null]), ...bounds(r)] })));
  study('harness-effects', 'Harness effects relative to tokenspend-mini', 'Table 6',
    'The item response model assumes the same harness effect for every model.',
    'Every Codex attempt passed. The authors could not estimate its effect. The authors give no range for the reference harness.',
    [stat('Effect', 'Change relative to tokenspend-mini.', 'points'), stat('Solve probability', 'Probability on a task that tokenspend-mini solves half the time.', '%'), ...range],
    effect.slice(1).filter(([h]) => h !== 'Codex').map(([h, p, prob, r]) => {
      const [label, harnessId] = harnesses.get(h.replace(' reference', ''))!;
      return { label, harnessId, values: [Number(p.replace('−', '-')), Number.parseInt(prob), ...(r ? bounds(r) : [null, null])] };
    }));
  study('difficulty', 'Task difficulty and resolved attempts', 'Table 7', 'All 492 graded attempts, including repeats.',
    'Each row identifies a merged pull request by number.',
    [stat('Difficulty', 'Task difficulty on the model ability scale.', 'points'), stat('Resolved', 'Attempts that passed.'), attempts],
    difficulty.slice(1).map(([label, , d, n]) => ({ label, values: [Number(d), ...count(n)] })));
  study('arena', 'Cost-aware Bradley–Terry ratings', 'Table 8', 'The authors compared setups on each task using first attempts only. The table covers 6,820 comparisons.',
    'Solving beats failing. When both solve a task, the cheaper setup wins. Costs within 5% draw. Two failures do not count. Cursor costs are estimates.',
    [stat('Rank', 'Published order.'), score('Rating', 'Cost-aware rating on a scale with mean 1,000.', 'points'), ...range,
      stat('Won', 'Comparisons won.'), stat('Lost', 'Comparisons lost.'), stat('Drawn', 'Comparisons tied.')],
    arena.slice(1).map(([rank, setup, rating, r, won, lost, drawn]) => {
      const [m, h] = setup.split(' in '), [version] = harnesses.get(h)!;
      return linked(m, version, [Number(rank), Number(rating), ...bounds(r), Number(won), Number(lost), Number(drawn)],
        version + ' · ' + stagehandSetting(version, m));
    }));
  return { rows, tables: { [benchmark]: studies } };
}

async function fetchWithTables(resolve: (label: string) => string | undefined, retrieved: string) {
  const report = await readReport();
  const snapshot = parse(report, resolve, retrieved);
  for (const hook of bodyHooks) hook(url, report);
  return snapshot;
}

const board: Leaderboard = {
  benchmark, url, feed: url, static: 'paper', aliases, aliasesOnly: true, reference: [ref], harnesses: 'system',
  terms: 'TokenSpend publishes the aggregate report openly and licenses the results under MIT in its dataset card.',
  headline: 'We express the published first-attempt counts as percentages of 12 tasks, including the authors’ replacements for three stalled reference attempts.',
  stats: {
    resolved: { name: 'Tasks resolved', unit: 'count', better: 'higher' },
    tasks: { name: 'Tasks attempted', unit: 'count' },
    costPerResolvedTask: { name: 'Cost per resolved task', unit: 'usd', better: 'lower', note: 'The denominator counts only resolved tasks. Cursor costs are estimates.' },
    turns: { name: 'Median turns', unit: 'count', note: 'Cursor does not report turns.' },
    seconds: { name: 'Median time in seconds', unit: 'seconds', better: 'lower', note: 'Includes only times the report gives in seconds.' },
    minutes: { name: 'Median time in minutes', unit: 'minutes', better: 'lower', note: 'Includes only times the report gives in minutes.' },
    cached: { name: 'Prompt read from cache', unit: '%' },
  },
  fetchWithTables,
  async fetch() { return (await fetchWithTables(name => aliases[name], today())).rows; },
};
export default board;
