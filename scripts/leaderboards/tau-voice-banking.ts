// Sierra publishes Banking as a separate voice-v2 package, outside the three-domain overall.
// See docs/leaderboard-submission.md and web/leaderboard/src/data/voiceV2Rows.js in tau2-bench.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { dataPath, fetchText, readJson } from '../lib/util.ts';
import { makeResolver } from '../lib/models.ts';
import { scoreValues } from '../lib/score-precision.ts';
import { shardOf } from '../lib/scores.ts';

const benchmark = 'tau-voice-banking';
const root = 'https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions';
const feed = root + '/manifest.json';
const version = 'voice-v2-banking';
const domain = 'banking_knowledge';
const revision = 'banking-release-v1';
const aliases = { 'grok-voice-think-fast-2.0': 'grok-voice-2' };
// The shared shrinkage check starts at 20 entries. Keep the four dated release packages
// and also check every later addition against the last successful sync.
const original = new Map([
  ['gpt-live-1_openai_2026-10-20_banking', {
    model: 'gpt-live-1', provider: 'openai_live', effort: 'medium', submitter: 'Sierra',
    condition: '8ada644f2f2bd3f9711b46a0d14d02e1304bf3dc83f513a4857a4ffcf7166c85',
  }],
  ['grok-voice-think-fast-2-0_xai_2026-10-20_banking', {
    model: 'grok-voice-think-fast-2.0', provider: 'xai', effort: 'high', submitter: 'Sierra',
    condition: '40e0b97859b88a20fc9bc69cf0e2db49cfc5cd77563cbd060caa0f4e06d131f9',
  }],
  ['gemini-3-8-live-extended-thinking_google_2026-10-07_banking', {
    model: 'gemini-3.8-live-extended-thinking', provider: 'gemini', effort: 'high', submitter: 'Sierra',
    condition: '7dfcad8d3e134d6f70324ad39b8b6d63ed7ae84fa2b82537febf981344bb6b46',
  }],
  ['gemini-live-1_google_2026-12-16_banking', {
    model: 'gemini-live-1', provider: 'gemini', effort: 'high', submitter: 'Google',
    condition: '80e83450f1934471355ad7e6b61cadaa6a320f008dd10d654f6b8440fde04878',
  }],
]);
// data/tau2/benchmarks/banking.json at 9daa383b. A changed binding needs a comparability review.
const languages: Record<string, [string, string]> = {
  en: ['English', '60c666367e4dac518f1267585a1d2630bf9658f055d035b70c38d82c8a957181'],
  es: ['Spanish', 'fb6fe63bc5e0c40ca4ea40af9b49840507cd78118e3265e873401781454a441c'],
  pt: ['Portuguese', 'c43b593f92739f6895fd7d0cae6ca58162b79ea001397b1c54468164f4cc5a46'],
  hi: ['Hindi', '2738ed649df360d4a7c2f7e224d23dc6674f5d9d7fde3844157ac5ad0d02f8f5'],
  zh: ['Mandarin', 'f03cab00d095c2cc297e25050c2a5ab80c58973dd039bf609cdc780d0f200e90'],
  ko: ['Korean', 'b5bd40d7f95c9ba02b0d9c4ba74b6a41bbe75f4408a702101a790663b123d887'],
};
const codes = Object.keys(languages);
const exactMetrics = codes.map(code => 'language_' + code);
const digest = (s: unknown) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
type Obj = Record<string, unknown>;

function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error(benchmark + ': review ' + detail);
}

function object(value: unknown, where: string) {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), where);
  return value as Obj;
}

function text(value: unknown, where: string) {
  check(typeof value === 'string' && value.trim() === value && value.length > 0 && value.length < 160, where);
  return value;
}

function indexCells(value: unknown, where: string) {
  check(Array.isArray(value) && value.length === codes.length, where);
  const result = new Map<string, Obj>();
  for (const item of value) {
    const cell = object(item, where);
    const code = text(cell.language, where);
    check(codes.includes(code) && !result.has(code) && cell.domain === domain, where);
    result.set(code, cell);
  }
  return result;
}

function coverage(value: Obj, expected: number, scored: number, score: number, where: string) {
  check(value.complete === true && value.expected_trials === expected && scored > 0 &&
    value.scored_trials === scored && value.error_trials === expected - scored &&
    value.unscored_trials === 0 && value.missing_trials === 0, where + ' coverage');
  check(typeof value.score === 'number' && value.score >= 0 && value.score <= 1 &&
    value.score === value.observed_score && Math.abs(value.score - score) <= 1e-12, where + ' score');
  return value.score;
}

export function projectVoiceBanking(id: string, metadata: unknown, submission: unknown): LeaderboardRow {
  const m = object(metadata, 'metadata');
  const model = text(m.model_name, 'model');
  const org = text(m.model_organization, 'organization');
  const date = text(m.submission_date, 'date');
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  check(m.schema_version === 'benchmark-metadata-v1' && m.submission_type === 'standard' &&
    m.agent_model === model && (m.evidence === 'matrix' || m.evidence === 'historical-voice-v2-2026-10-02') &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date) &&
    id === [slug(model), slug(org), date, 'banking'].join('_') &&
    (m.trajectories == null || m.trajectories === 's3://sierra-tau-bench-public/submissions/' + id), 'package identity');
  const data = object(submission, 'submission');
  const frame = object(data.frame, 'frame');
  const summary = object(data.summary, 'summary');
  check(data.schema_version === 'benchmark-submission-v1' && data.selection === null && data.requested === null &&
    frame.mode === 'voice' && frame.benchmark_version === version && frame.revision === revision &&
    isDeepStrictEqual(frame.trials, [0]) && summary.frame_revision === revision &&
    summary.benchmark_version === version && digest(summary.condition_fingerprint), 'release, selection or condition');
  const sources = object(data.sources, 'source fingerprints');
  check(Object.keys(sources).length === codes.length && codes.every(code => digest(sources[code + '/' + domain])),
    'source fingerprints');
  const frameCells = indexCells(frame.cells, 'frame cells');
  const summaries = indexCells(summary.cells, 'summary cells');
  const byLanguage = object(summary.by_language, 'by_language');
  const byDomain = object(summary.by_domain, 'by_domain');
  check(Object.keys(byLanguage).length === codes.length && Object.keys(byDomain).length === 1, 'breakdowns');

  const counts = new Map<string, { pending: Set<string>; scored: number; passed: number }>();
  for (const code of codes) {
    const cell = frameCells.get(code)!;
    const tasks = cell.canonical_task_ids;
    // SHA-256 of the sorted 97 canonical task IDs as compact JSON in the published release packages.
    check(cell.binding_revision === languages[code][1] && Array.isArray(tasks) && tasks.length === 97 &&
      tasks.every(task => typeof task === 'string') &&
      createHash('sha256').update(JSON.stringify([...tasks].sort())).digest('hex') ===
        'afe235e18567ece8076747fc1a44d10fc61ba7d07d8cfd93345fbee4710b0508', code + ' tasks or binding');
    counts.set(code, { pending: new Set(tasks), scored: 0, passed: 0 });
  }
  check(Array.isArray(data.trials) && data.trials.length === 582, 'trial count');
  for (const value of data.trials) {
    const trial = object(value, 'trial');
    const code = text(trial.language, 'trial language');
    const cell = counts.get(code);
    check(cell && trial.domain === domain && trial.trial === 0 &&
      trial.condition_fingerprint === summary.condition_fingerprint && trial.binding_revision === languages[code][1] &&
      cell.pending.delete(text(trial.canonical_task_id, 'task')), 'duplicate, missing or mismatched trial');
    if (trial.status === 'error' && trial.reward === null) continue;
    check(trial.status === 'scored' && (trial.reward === 0 || trial.reward === 1), 'trial outcome');
    cell.scored++;
    cell.passed += trial.reward;
  }

  // Validate Sierra's equal-cell rule independently. Use the published domain and cell
  // values directly for display, including a true zero. Infrastructure errors are excluded.
  const metrics: Record<string, number> = {};
  let scored = 0, sum = 0;
  for (const [code, cell] of counts) {
    const value = coverage(summaries.get(code)!, 97, cell.scored, cell.passed / cell.scored, code);
    check(coverage(object(byLanguage[code], code), 97, cell.scored, value, code) === value, code + ' language score');
    metrics['language_' + code] = value * 100;
    scored += cell.scored;
    sum += value;
  }
  const overall = coverage(summary, 582, scored, sum / codes.length, 'summary');
  const result = coverage(object(byDomain[domain], domain), 582, scored, overall, domain);
  check(result === overall, 'domain score');
  metrics.scoredTrials = scored;
  metrics.errorTrials = 582 - scored;
  check(m.notes == null || typeof m.notes === 'string', 'notes');
  const effort = m.notes?.split(/caller simulator/i)[0].match(/\bat (high|medium|low|minimal) (?:reasoning|thinking)\b/i)?.[1]?.toLowerCase();
  const known = original.get(id);
  check(!known || (known.model === model && known.submitter === m.submitting_organization &&
    known.provider === m.agent_provider && known.effort === effort && known.condition === summary.condition_fingerprint),
    'release configuration');
  return {
    model, date, score: 100 * result, preserveScorePrecision: true, metrics, trials: 1,
    submitter: text(m.submitting_organization, 'submitter'), agentOrg: org,
    harness: text(m.agent_provider, 'provider'), setting: effort,
    link: root + '/' + id + '/benchmark-submission.json',
  };
}

type Stored = [string, string, string | null, string | null, number, string | null, unknown, unknown, Obj?, Obj?];
type History = { rows: Stored[]; others?: Stored[] };

export function checkVoiceBankingHistory(rows: LeaderboardRow[], history: History) {
  const resolve = makeResolver(aliases);
  const seen = new Set<string>();
  for (const row of rows) {
    const key = JSON.stringify([resolve(row.model, row.date)?.id ?? row.model, row.setting, row.harness]);
    check(!seen.has(key), 'duplicate model configuration');
    seen.add(key);
  }
  for (const [kind, stored] of [['rows', history.rows], ['others', history.others ?? []]] as const) {
    for (const [board, model, setting, harness, score, date, , , metrics, info] of stored) {
      if (board !== benchmark) continue;
      const entry = rows.find(r => r.link === info?.link);
      check(entry && (kind === 'rows' ? resolve(entry.model, entry.date)?.id : entry.model) === model &&
        (entry.setting ?? null) === setting && entry.harness === harness &&
        entry.date === (kind === 'rows' ? info?.run : date) && entry.submitter === info?.submitter &&
        entry.agentOrg === info?.agentOrg && entry.trials === info?.trials, 'missing or changed stored submission');
      const next = scoreValues(entry, false, exactMetrics);
      check(next.score === score && isDeepStrictEqual(next.metrics, metrics), 'changed stored measurements');
    }
  }
}

export function parseBankingJson(body: string) {
  check(body.length <= 1_000_000, 'unexpected package size');
  let keys = 0;
  const parsed: unknown = JSON.parse(body, (_, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) keys += Object.keys(value).length;
    return value;
  });
  check((body.match(/"(?:[^"\\]|\\.)*"\s*:?/g) ?? []).filter(k => k.endsWith(':')).length === keys, 'duplicate JSON keys');
  return parsed;
}

export async function loadVoiceBanking(get: (url: string) => Promise<unknown>) {
  const manifest = object(await get(feed), 'manifest').voice_v2_domain_submissions;
  check(Array.isArray(manifest) && manifest.length <= 500 &&
    manifest.every(id => typeof id === 'string' && /^[a-z0-9-]+_[a-z0-9-]+_\d{4}-\d{2}-\d{2}_(banking|entity)$/.test(id)) &&
    new Set(manifest).size === manifest.length && [...original.keys()].every(id => manifest.includes(id)), 'domain manifest');
  const rows: LeaderboardRow[] = [];
  for (const id of manifest.filter(id => id.endsWith('_banking'))) {
    const meta = await get(root + '/' + id + '/benchmark-metadata.json');
    const sub = await get(root + '/' + id + '/benchmark-submission.json');
    rows.push(projectVoiceBanking(id, meta, sub));
  }
  return rows;
}

const board: Leaderboard = {
  benchmark, feed, aliases, exactMetrics,
  url: 'https://taubench.com/leaderboard?benchmark=voice&domain=banking_knowledge',
  terms: 'Sierra publishes these leaderboard packages in a public S3 bucket. The repository uses the MIT license.',
  stats: {
    scoredTrials: { name: 'Scored trials', unit: 'count' },
    errorTrials: { name: 'Infrastructure errors', unit: 'count', better: 'lower' },
  },
  parts: Object.fromEntries(codes.map(code => ['language_' + code, { name: languages[code][0], group: 'Language' }])),
  async fetch() {
    const rows = await loadVoiceBanking(async url =>
      parseBankingJson(await fetchText(url, { redirect: 'error', cache: 'no-cache' }, 1, 20_000)));
    const path = dataPath('scores', 'rows', shardOf(benchmark) + '.json');
    checkVoiceBankingHistory(rows, existsSync(path) ? readJson<History>(path) : { rows: [] });
    return rows;
  },
};
export default board;
