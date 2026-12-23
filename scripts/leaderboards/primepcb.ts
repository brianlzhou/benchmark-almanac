import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';

const url = 'https://primepcb.evolvent.co/';
const feed = url + 'assets/data/leaderboard.js?v=20261215';
const tasks = Array.from({ length: 50 }, (_, i) => String(i + 1).padStart(4, '0'));
const release = '2026-12-15';

// Most entries omit the harness. The site abbreviates DeepSeek's version.
// Tables 3 and 7 in the PrimePCB report (2612.31262, pages 8 and 21)
// identify the same systems. Verify the full round and repeatability totals
// before pairing their resource figures with the leaderboard.
type System = [model: string, harness: string, minutes: number, dollars: number,
  r1: number, r2: number, r3: number, zero: number, one: number, two: number, three: number];
const codex = 'Codex CLI';
const systems: Record<string, System> = {
  'gpt-6.2-astra': ['GPT-6.2 Astra', codex, 30, 4.79, 26, 29, 24, 12, 9, 17, 12],
  'gpt-6.3-astra': ['GPT-6.3 Astra', codex, 24, 8.81, 26, 19, 24, 16, 12, 9, 13],
  'gpt-6-astra': ['GPT-6 Astra', codex, 62, 17.60, 16, 24, 18, 19, 13, 9, 9],
  'gemini-4-neon': ['Gemini 4 Neon', 'Antigravity CLI', 41, 4.19, 15, 7, 9, 27, 15, 8, 0],
  'gpt-6.2-sol': ['GPT-6.2 Sol', codex, 33, 1.23, 13, 14, 5, 29, 13, 5, 3],
  'minimax-m4': ['MiniMax M4', codex, 208, 5.29, 10, 16, 9, 23, 20, 6, 1],
  'claude-fable-5-2': ['Claude Fable 5.2', 'Claude Code', 405, 117.91, 10, 10, 9, 33, 8, 6, 3],
  'claude-opus-5-5': ['Claude Opus 5.5', 'Claude Code', 471, 79.71, 6, 6, 10, 35, 9, 5, 1],
  'hy4': ['HY4', codex, 364, 3.86, 6, 6, 9, 36, 9, 3, 2],
  'deepseek-v4.1-flash': ['DeepSeek V4.1 Flash', codex, 99, 1.25, 6, 4, 2, 39, 10, 1, 0],
  'kimi-k3.1-pro': ['Kimi K3.1 Pro', codex, 260, 7.80, 2, 5, 5, 41, 6, 3, 0],
  'qwen4-max': ['Qwen4-Max', codex, 351, 8.81, 2, 5, 2, 42, 7, 1, 0],
  'doubao-seed-evolving': ['Doubao Seed Evolving', codex, 309, 10.14, 1, 1, 2, 47, 2, 1, 0],
  'deepseek-v4-pro': ['DeepSeek V4 Pro', codex, 357, 4.07, 0, 0, 0, 50, 0, 0, 0],
  'glm-5.4': ['GLM 5.4', codex, 183, 5.98, 0, 0, 0, 50, 0, 0, 0],
  'glm-5.3': ['GLM-5.3', codex, 75, 3.80, 0, 0, 0, 50, 0, 0, 0],
};
const dated = new Map([
  ['minimax-m4', ['2026-12-10', 'Codex 0.165.0']],
  ['deepseek-v4.1-flash', ['2026-12-12', 'Codex 0.177.1']],
  ['glm-5.4', ['2026-12-12', 'Codex 0.177.1']],
]);
type Sample = { round: number; accepted: number; passedTasks: string[] };

// The feed gives first-attempt outcomes by board for only three systems.
// An unaccepted design may include an unscored attempt. Never infer a failure cause.
export function primeRounds(samples: Sample[], counts: number[], totals: number[]) {
  if (!Array.isArray(samples) || samples.length !== 3) throw new Error('Missing PrimePCB rounds');
  const outcomes = samples.map((sample, i) => {
    if (!sample || sample.round !== i + 1 || sample.accepted !== totals[i] ||
        !Array.isArray(sample.passedTasks) || sample.passedTasks.length !== totals[i])
      throw new Error('Invalid PrimePCB round coverage');
    const passed = new Set(sample.passedTasks);
    if (passed.size !== totals[i] || [...passed].some(id => !tasks.includes(id)))
      throw new Error('Invalid PrimePCB round board identifiers');
    return tasks.map(t => passed.has(t) ? 1 : 0);
  });
  if (counts.length !== tasks.length || counts.some((v, i) => v !== outcomes.reduce((n, row) => n + row[i], 0)))
    throw new Error('PrimePCB round cells disagree');
  return outcomes;
}
type Resolve = (label: string) => string | undefined;

export function readPrimePCB(body: string, retrieved: string, resolve: Resolve = () => undefined) {
  const script = body.trim().match(/^window\.PRIMEPCB_LEADERBOARD\s*=\s*(\{[\s\S]*\})\s*;?$/);
  if (!script) throw new Error('Missing PrimePCB data assignment');
  // Read only the JSON literal. Never execute the site's JavaScript.
  const data = JSON.parse(script[1]);
  if (data.snapshot !== release || data.taskCount !== 50 || data.samplesPerTask !== 3 ||
      !Array.isArray(data.entries) || data.entries.length !== Object.keys(systems).length)
    throw new Error('PrimePCB snapshot or coverage changed');
  const rows: LeaderboardRow[] = [];
  const matrix: MeasureTable = {
    key: 'accepted-attempts', title: 'Accepted attempts per circuit board',
    source: feed, retrieved, locator: 'entries[].taskSuccesses, boards 0001 through 0050',
    condition: 'Each cell counts accepted designs out of three allocated attempts. The December 15 snapshot ranks the first attempt separately.',
    columns: tasks.map(id => ({ name: 'Board ' + id, definition: 'Accepted attempts for board ' + id + ' out of three.',
      unit: 'count', better: 'higher', kind: 'score' })), rows: [],
  };
  const rounds: MeasureTable = {
    key: 'accepted-by-round', title: 'Acceptance by board and round for three systems',
    source: feed, retrieved, locator: 'entries[].samples[].passedTasks, boards 0001 through 0050',
    condition: 'Only three systems have board identifiers for each round. One means accepted. Zero means no acceptance, including unscored attempts.',
    note: 'DeepSeek records three verifier errors across all 150 attempts. The source gives no board identifiers for the errors.',
    columns: tasks.map(id => ({ name: 'Board ' + id, definition: 'Acceptance on board ' + id + ' for this round.',
      unit: 'count', better: 'higher', kind: 'score' })), rows: [],
  };
  const seen = new Set<string>();
  const cells: string[] = [];
  const solved = new Set<string>();
  let accepted = 0;
  for (const entry of data.entries) {
    if (!entry || typeof entry.id !== 'string' || !Object.hasOwn(systems, entry.id) || seen.has(entry.id))
      throw new Error('PrimePCB system changed or repeated');
    seen.add(entry.id);
    const [label, baseHarness, activeMinutes, apiCost, round1, round2, round3, ...histogram] = systems[entry.id];
    if (entry.model !== label || !entry.taskSuccesses ||
        Object.keys(entry.taskSuccesses).sort().join('|') !== tasks.join('|')) throw new Error('PrimePCB system or task list changed');
    const values = tasks.map(task => {
      const count = entry.taskSuccesses[task];
      if (!Number.isInteger(count) || count < 0 || count > 3) throw new Error('Invalid PrimePCB acceptance count');
      if (count) solved.add(task);
      return count as number;
    });
    const total = values.reduce((n, v) => n + v, 0);
    if (histogram.some((n, i) => values.filter(v => v === i).length !== n) ||
        entry.repeatable !== histogram[3] || entry.accepted !== total || total !== round1 + round2 + round3 ||
        entry.pass1 !== round1 * 2 || entry.pass3 !== (50 - histogram[0]) * 2 ||
        entry.avg3 !== Number((100 * total / 150).toFixed(2))) throw new Error('PrimePCB score or attempt counts disagree');
    const previous = rows.at(-1);
    if (previous && (entry.pass1 > previous.score ||
        (entry.pass1 === previous.score && entry.avg3 > previous.metrics!.avg3))) throw new Error('PrimePCB ranking changed');
    accepted += total;
    const model = entry.id === 'deepseek-v4.1-flash' ? 'DeepSeek-V4.1-Flash-1017' : label;
    const id = resolve(model);
    const run = dated.get(entry.id);
    if (entry.resultDate !== run?.[0] || entry.harness !== run?.[1] || Boolean(run) !== ('samples' in entry))
      throw new Error('PrimePCB result date or harness changed');
    const harness = run?.[1] ?? baseHarness;
    const setting = 'First attempt, 50 boards' + (entry.id.startsWith('gpt-') ? ', maximum reasoning' : '');
    const identity = { label, ...(id ? { model: id } : {}) };
    if (run) {
      const attempts = primeRounds(entry.samples, values, [round1, round2, round3]);
      attempts.forEach((values, i) => rounds.rows.push({ ...identity, setting: harness + ', round ' + (i + 1), values }));
    }
    const status = entry.statusCounts;
    const deepseek = entry.id === 'deepseek-v4.1-flash';
    const reportsStatus = deepseek || entry.id === 'glm-5.4';
    if (reportsStatus ? !status || entry.unscoredAsZero !== true || status.fail !== (deepseek ? 135 : 150) ||
        (status.pass ?? 0) !== total || (status.verifier_error ?? 0) !== (deepseek ? 3 : 0) ||
        Object.keys(status).some(key => !['pass', 'fail', 'verifier_error'].includes(key)) :
        'statusCounts' in entry || 'unscoredAsZero' in entry) throw new Error('PrimePCB scoring status changed');
    cells.push(entry.id + ':' + values.join(''));
    matrix.rows.push({ ...identity, setting: harness, values });
    rows.push({ model, harness, setting, ...(run ? { date: run[0] } : {}), score: entry.pass1, preserveSourceNumbers: true,
      metrics: { avg3: entry.avg3, pass3: entry.pass3, accepted: total, repeatable: entry.repeatable * 2,
        round1, round2, round3, activeMinutes, apiCost, threePasses: entry.repeatable,
        ...(reportsStatus ? { failed: status.fail } : {}), ...(deepseek ? { verifierErrors: status.verifier_error } : {}) } });
  }
  if (accepted !== 413 || solved.size !== 47) throw new Error('PrimePCB aggregate coverage changed');
  // Totals alone cannot detect swapped task cells in the dated matrix.
  if (createHash('sha256').update(cells.join('|')).digest('hex') !== 'ee513fc31a806c1ef2642fc3532a0e77b7e0955e7712b2dd2b1a0ad0f1434fb1')
    throw new Error('PrimePCB board-level results changed');
  return { rows, tables: { primepcb: [matrix, rounds] } };
}

async function load(resolve: Resolve, retrieved: string) {
  const page = await fetchText(url);
  if (!page.includes('assets/data/leaderboard.js?v=20261215') || !textSnapshot(page))
    throw new Error('Review the current PrimePCB release before importing it');
  return readPrimePCB(await fetchText(feed), retrieved, resolve);
}
function textSnapshot(page: string) {
  return /15 Dec 2026/.test(page) && /pass@1 uses the first attempt/i.test(page.replace(/<[^>]+>/g, ''));
}

const board: Leaderboard = {
  benchmark: 'primepcb', url: url + '#results', feed,
  terms: 'Evolvent AI publishes a public aggregate snapshot. The reader excludes task assets, drafts and paper files.',
  headline: 'PrimePCB ranks systems by first-attempt success on 50 boards. The December 15, 2026 snapshot also reports three attempts per board.',
  harnesses: 'system',
  stats: {
    avg3: { name: 'Average success', unit: '%', better: 'higher', note: 'Accepted attempts out of 150 allocated attempts.' },
    pass3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Boards accepted at least once in three attempts.' },
    accepted: { name: 'Accepted attempts', unit: 'count', better: 'higher' },
    repeatable: { name: 'Three out of three', unit: '%', better: 'higher', note: 'Boards accepted in all three attempts.' },
    threePasses: { name: 'Boards accepted three times', unit: 'count', better: 'higher' },
    failed: { name: 'Reported failures', unit: 'count', better: 'lower', note: 'Only two systems provide a status breakdown. This count excludes verifier errors.' },
    verifierErrors: { name: 'Verifier errors', unit: 'count', better: 'lower', note: 'The board scores these attempts as zero.' },
    round1: { name: 'First-round successes', unit: 'count', better: 'higher' },
    round2: { name: 'Second-round successes', unit: 'count', better: 'higher' },
    round3: { name: 'Third-round successes', unit: 'count', better: 'higher' },
    activeMinutes: { name: 'Active minutes per attempt', unit: 'minutes', better: 'lower', note: 'Table 3 averages attempts with available time records.' },
    apiCost: { name: 'API cost per attempt', unit: 'usd', better: 'lower', note: 'Table 3 averages estimated charges for attempts with available cost records.' },
  },
  fetchWithTables: load,
  async fetch() { return (await load(() => undefined, new Date().toISOString().slice(0, 10))).rows; },
};
export default board;
