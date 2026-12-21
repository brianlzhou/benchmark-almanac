import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, {
  checkVoiceBankingHistory, loadVoiceBanking, parseBankingJson, projectVoiceBanking,
} from '../../leaderboards/tau-voice-banking.ts';

const domain = 'banking_knowledge';
const revision = 'banking-release-v1';
const version = 'voice-v2-banking';
const bindings = {
  en: '60c666367e4dac518f1267585a1d2630bf9658f055d035b70c38d82c8a957181',
  es: 'fb6fe63bc5e0c40ca4ea40af9b49840507cd78118e3265e873401781454a441c',
  pt: 'c43b593f92739f6895fd7d0cae6ca58162b79ea001397b1c54468164f4cc5a46',
  hi: '2738ed649df360d4a7c2f7e224d23dc6674f5d9d7fde3844157ac5ad0d02f8f5',
  zh: 'f03cab00d095c2cc297e25050c2a5ab80c58973dd039bf609cdc780d0f200e90',
  ko: 'b5bd40d7f95c9ba02b0d9c4ba74b6a41bbe75f4408a702101a790663b123d887',
};
const tasks = Array.from({ length: 102 }, (_, i) => i + 1)
  .filter(n => ![9, 11, 13, 30, 42].includes(n)).map(n => 'task_' + String(n).padStart(3, '0'));
const ids = [
  'gpt-live-1_openai_2026-10-20_banking',
  'grok-voice-think-fast-2-0_xai_2026-10-20_banking',
  'gemini-3-8-live-extended-thinking_google_2026-10-07_banking',
  'gemini-live-1_google_2026-12-16_banking',
];
const id = 'test-agent_team_2026-12-01_banking';
const metadata = {
  schema_version: 'benchmark-metadata-v1', submission_type: 'standard', evidence: 'matrix',
  model_name: 'test-agent', agent_model: 'test-agent', model_organization: 'Team',
  submission_date: '2026-12-01', submitting_organization: 'Submitter', agent_provider: 'Audio',
  notes: 'Agent at high thinking. Caller simulator at low reasoning.',
};

function tally(expected: number, errors: number, score: number) {
  return { expected_trials: expected, scored_trials: expected - errors, error_trials: errors,
    missing_trials: 0, unscored_trials: 0, complete: true, score, observed_score: score };
}

// Synthetic outcomes. English has one infrastructure error and 48 passes. Other cells score zero.
function fixture(zero = false) {
  const condition_fingerprint = 'a'.repeat(64);
  const cells = Object.entries(bindings).map(([language, binding_revision]) =>
    ({ language, domain, binding_revision, canonical_task_ids: tasks.slice() }));
  const trials = cells.flatMap(({ language, domain, binding_revision }) => tasks.map((canonical_task_id, i) => {
    const error = !zero && language === 'en' && i === 96;
    return { language, domain, binding_revision, condition_fingerprint, canonical_task_id, trial: 0,
      status: error ? 'error' : 'scored', reward: error ? null : Number(!zero && language === 'en' && i < 48) };
  }));
  const by_language = Object.fromEntries(cells.map(({ language }) =>
    [language, !zero && language === 'en' ? tally(97, 1, 0.5) : tally(97, 0, 0)]));
  const total = tally(582, zero ? 0 : 1, zero ? 0 : 0.5 / 6);
  return {
    schema_version: 'benchmark-submission-v1', selection: null, requested: null, trials,
    sources: Object.fromEntries(cells.map(c => [c.language + '/' + domain, 'b'.repeat(64)])),
    frame: { benchmark_version: version, revision, mode: 'voice', trials: [0], cells },
    summary: { ...total, benchmark_version: version, frame_revision: revision, condition_fingerprint,
      by_domain: { [domain]: { ...total } }, by_language,
      cells: cells.map(({ language }) => ({ domain, language, ...by_language[language] })) },
  };
}

test('Banking uses equal cell weights, excludes explicit errors and preserves zero', () => {
  const item = fixture();
  item.trials.reverse();
  item.frame.cells.reverse();
  item.summary.cells.reverse();
  const row = projectVoiceBanking(id, metadata, item);
  assert.equal(row.score, (0.5 / 6) * 100);
  assert.notEqual(row.score, (48 / 581) * 100);
  assert.equal(row.setting, 'high');
  assert.equal(row.trials, 1);
  assert.equal(row.submitter, 'Submitter');
  assert.equal(row.agentOrg, 'Team');
  assert.deepEqual(row.metrics, { language_en: 50, language_es: 0, language_pt: 0, language_hi: 0,
    language_zh: 0, language_ko: 0, scoredTrials: 581, errorTrials: 1 });
  assert.equal(projectVoiceBanking(id, metadata, fixture(true)).score, 0);
  assert.equal(projectVoiceBanking(id, { ...metadata, notes: 'Caller simulator at low thinking.' }, item).setting, undefined);
  assert.equal(Object.keys(board.parts!).length, 6);
});

test('Banking rejects identity mismatches, unsupported submissions and effort drift', () => {
  for (const delta of [{ model_name: 'another' }, { model_organization: 'Other' }, { agent_model: 'other' },
    { schema_version: 'new' }, { submission_type: 'custom' }, { agent_provider: '' }, { submitting_organization: '' },
    { submission_date: '2026-02-30' }, { evidence: 'draft' }, { notes: 4 }, { trajectories: 's3://other/bucket' }]) {
    assert.throws(() => projectVoiceBanking(id, { ...metadata, ...delta }, fixture()), /review/);
  }
  const item = fixture();
  const fingerprint = '8ada644f2f2bd3f9711b46a0d14d02e1304bf3dc83f513a4857a4ffcf7166c85';
  item.summary.condition_fingerprint = fingerprint;
  for (const trial of item.trials) trial.condition_fingerprint = fingerprint;
  const original = { ...metadata, agent_model: 'gpt-live-1', model_name: 'gpt-live-1', model_organization: 'OpenAI',
    submitting_organization: 'Sierra', agent_provider: 'openai_live', submission_date: '2026-10-20', notes: 'at medium reasoning' };
  assert.equal(projectVoiceBanking(ids[0], original, item).setting, 'medium');
  assert.throws(() => projectVoiceBanking(ids[0], { ...original, notes: '' }, item), /configuration/);
});

test('Banking rejects invalid frames, partial results, duplicate trials and inconsistent breakdowns', () => {
  const cases: ((v: ReturnType<typeof fixture>) => unknown)[] = [
    v => v.schema_version = 'v2', v => Object.assign(v, { selection: [] }), v => Object.assign(v, { requested: [] }),
    v => v.frame.mode = 'text', v => v.frame.revision = 'new', v => v.frame.benchmark_version = 'voice-v2-entity',
    v => v.frame.trials.push(1), v => v.frame.cells[0].binding_revision = 'a'.repeat(64),
    v => v.frame.cells[0].canonical_task_ids[0] = 'task_009', v => v.frame.cells.pop(),
    v => v.frame.cells[0].domain = 'intake', v => v.frame.cells[0].language = 'es',
    v => delete v.sources['en/' + domain], v => v.trials.pop(), v => v.trials[0] = v.trials[1],
    v => v.trials[0].trial = 1, v => v.trials[0].condition_fingerprint = '0'.repeat(64),
    v => v.trials[0].binding_revision = '0'.repeat(64), v => v.trials[0].status = 'error',
    v => v.trials[0].reward = 0.5, v => v.trials[0].reward = 0, v => v.trials[96].status = 'scored',
    v => v.summary.cells[0].language = 'es', v => v.summary.cells[0].missing_trials++,
    v => v.summary.complete = false, v => v.summary.scored_trials--, v => v.summary.score = NaN,
    v => v.summary.by_language.en.observed_score = 0, v => v.summary.by_language.en.score = 1.1,
    v => v.summary.by_domain[domain].score = Infinity, v => v.summary.error_trials++,
    v => Object.assign(v.summary, { score: 48 / 581, observed_score: 48 / 581 }),
  ];
  for (const mutate of cases) {
    const item = fixture();
    mutate(item);
    assert.throws(() => projectVoiceBanking(id, metadata, item), /review/, String(mutate));
  }
});

test('Banking rejects duplicate JSON keys, including escaped keys, and oversized packages', () => {
  assert.deepEqual(parseBankingJson('{"a":"hello: \\"test\\":", "b": [{"x":1},{"x":2}]}'),
    { a: 'hello: "test":', b: [{ x: 1 }, { x: 2 }] });
  assert.throws(() => parseBankingJson('{"k":{"x":1,"\\u0078":2}}'), /duplicate/);
  assert.throws(() => parseBankingJson(' '.repeat(1_000_001)), /size/);
  assert.throws(() => parseBankingJson('<html>'), SyntaxError);
});

test('Banking rejects manifest loss, duplicates and unsafe paths before requesting a package', async () => {
  for (const value of [null, [], ids.slice(1), [...ids, ids[0]], [...ids, '../x_banking'], [...ids, 'x_bank'],
    [...ids, 'a_b_2026-01-01_other'], [...ids, 1], [...ids, ...Array(500).fill(id)]]) {
    let reads = 0;
    await assert.rejects(loadVoiceBanking(async () => {
      reads++;
      return { voice_v2_domain_submissions: value };
    }), /domain manifest/);
    assert.equal(reads, 1);
  }
});

test('Banking accepts an addition, skips entity packages and aborts if a later read fails', async () => {
  const urls: string[] = [];
  await assert.rejects(loadVoiceBanking(async url => {
    urls.push(url);
    if (urls.length === 1) return { voice_v2_domain_submissions: ['x_y_2026-01-01_entity', id, ...ids] };
    if (urls.length === 2) return metadata;
    if (urls.length === 3) return fixture();
    throw Error('unavailable');
  }), /unavailable/);
  assert.equal(urls.length, 4);
  assert.ok(urls[1].includes('/' + id + '/benchmark-metadata.json'));
  assert.ok(urls[2].includes('/' + id + '/benchmark-submission.json'));
  assert.ok(urls[3].includes('/' + ids[0] + '/'));
});

test('Banking guards additions after their first sync, including unlisted models', () => {
  const row = projectVoiceBanking(id, metadata, fixture(true));
  const history: Parameters<typeof checkVoiceBankingHistory>[1] = {
    rows: [], others: [[board.benchmark, row.model, 'high', 'Audio', 0, row.date!, null, null, row.metrics,
      { submitter: 'Submitter', agentOrg: 'Team', trials: 1, link: row.link }]],
  };
  checkVoiceBankingHistory([row], history);
  assert.throws(() => checkVoiceBankingHistory([row, row], history), /duplicate/);
  assert.throws(() => checkVoiceBankingHistory([], history), /stored submission/);
  assert.throws(() => checkVoiceBankingHistory([{ ...row, link: undefined }], history), /stored submission/);
  assert.throws(() => checkVoiceBankingHistory([{ ...row, setting: 'low' }], history), /stored submission/);
  assert.throws(() => checkVoiceBankingHistory([{ ...row, score: 1 }], history), /stored measurements/);
  assert.throws(() => checkVoiceBankingHistory([{ ...row, metrics: {} }], history), /stored measurements/);
});
