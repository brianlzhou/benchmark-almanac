import { test } from 'node:test';
import assert from 'node:assert/strict';
import archEval, { parseHarbor } from '../../leaderboards/archeval-bench.ts';
import { parseRuns, telemetrySnapshot } from '../../leaderboards/telemetry-decision-bench-2.ts';
import { parseTable } from '../../leaderboards/liveav-bench.ts';

/* ---------------------------------------------------------------- ArchEval-Bench */

const HASH = '59d820608bc1e538b288f187b898526359c4bbbbf23d02adb85d4b5d63993f4d';
const BOARD_ID = 'f0675aae-f672-4ddc-ac1f-e04ed870aca3';
const ENTRY = '/orgs/archeval/datasets/archeval-bench/4/leaderboards/paper/entries/';
const DETAILS = 'Details Tasks 15 Version 3.0.1 Revision 4 Published Dec 16, 2026 Visibility Public';
const NOTE =
  'ArchEval evaluation results from 270 runs. Ranked by Beat-Improved, the share of runs beating the human-improved baseline on 12 tasks. Head-to-head measures win rate against the other agents on all 15 tasks. ± indicates the 95% interval in percentage points.';

/** The six entries Harbor published on 2026-12-16, as model, harness, Beat-Improved, Head-to-head and their intervals. */
const ENTRIES = [
  { id: 'f2e9e043-0568-4878-b366-65709006cceb', model: 'Gemini 4 Neon', harness: 'Antigravity', imp: 47, imp_ci: 8, win: 69, win_ci: 6 },
  { id: 'effe59d9-58ef-40b9-9cb9-35b76353cfb3', model: 'Gemini 4 Carbon', harness: 'Antigravity', imp: 39, imp_ci: 8, win: 58, win_ci: 5 },
  { id: '5679c9d0-4a86-42b3-9fc3-23ba5c90e6b7', model: 'Opus 5.5', harness: 'Claude Code', imp: 31, imp_ci: 6, win: 66, win_ci: 4 },
  { id: 'f07e88a4-bd7e-44de-8012-14c1c5bd40e2', model: 'GPT-6.1 Sol', harness: 'Codex', imp: 28, imp_ci: 4, win: 56, win_ci: 5 },
  { id: '4c04f95e-602e-4ee6-9547-f5aa6624fd54', model: 'Gemini 4 Argon', harness: 'Antigravity', imp: 25, imp_ci: 7, win: 39, win_ci: 5 },
  { id: '696b7d9b-762b-4fc4-8b44-dbcee65621f1', model: 'Gemini 3.8 Flash', harness: 'Antigravity', imp: 3, imp_ci: 4, win: 12, win_ci: 4 },
];
type Entry = (typeof ENTRIES)[number];
interface PageEdits {
  datasetRef?: string;
  entries?: Entry[];
  board?: string;
  details?: string;
  note?: string;
  hash?: string;
  count?: number;
  impAccessor?: string;
  tableLabels?: (e: Entry) => [string, string];
}

/** A Harbor dataset page: the server-rendered table, the flight payload behind it, and the surrounding text. */
function page(edits: PageEdits = {}): string {
  const entries = edits.entries ?? ENTRIES;
  const board = edits.board ?? 'paper';
  const label = edits.tableLabels ?? ((e: Entry): [string, string] => [`${e.imp}% ± ${e.imp_ci}`, `${e.win}% ± ${e.win_ci}`]);
  const view = {
    org: 'archeval',
    name: 'archeval-bench',
    datasetRef: edits.datasetRef ?? '4',
    boards: [{ name: 'paper', title: 'ArchEval v1 · Paper results' }],
    board,
    defaultBoard: 'paper',
    columns: [
      { id: 'model', header: 'Model', accessor: 'metadata.model', type: 'text' },
      { id: 'harness', header: 'Harness', accessor: 'metadata.harness', type: 'text' },
      { id: 'imp', header: 'Beat-Improved', accessor: edits.impAccessor ?? 'metrics.imp', description: '12 tasks with a human-improved baseline · 95% interval' },
      { id: 'win', header: 'Head-to-head', accessor: 'metrics.win', description: 'All 15 tasks · 95% interval' },
    ],
    canSeeHidden: false,
    isOwner: false,
    rankBy: [{ accessor: 'metrics.imp', direction: 'desc' }, { accessor: 'metrics.win', direction: 'desc' }],
    rows: entries.map((e, i) => ({
      id: e.id,
      leaderboard_id: BOARD_ID,
      metadata: { model: e.model, harness: e.harness },
      metrics: { imp: e.imp, win: e.win, imp_ci: e.imp_ci, win_ci: e.win_ci, imp_label: `${e.imp}% ± ${e.imp_ci}`, win_label: `${e.win}% ± ${e.win_ci}` },
      status: 'display',
      created_at: '$D2026-12-16T22:14:18.597Z',
      updated_at: '$D2026-12-16T22:14:18.597Z',
      rank: i + 1,
    })),
  };
  const flight = `77:["$","$L1eb",null,${JSON.stringify(view)}]\n`;
  const push = `<script>self.__next_f.push([1,${JSON.stringify(flight)}])</script>`;
  const body = entries
    .map((e, i) => {
      const [imp, win] = label(e);
      return `<tr><td>${i + 1}</td><td><a href="${ENTRY}${e.id}">${e.model}</a></td><td>${e.harness}</td><td>${imp}</td><td>${win}</td><td>Dec 16, 2026</td></tr>`;
    })
    .join('');
  const table = `<table><tr><th>#</th><th>Model</th><th>Harness</th><th>Beat-Improved</th><th>Head-to-head</th><th>Submitted</th></tr>${body}</table>`;
  return [
    '<html><body>',
    `<p>${edits.details ?? DETAILS}</p>`,
    `<span title="${edits.hash ?? HASH}">59d8206…3f4d</span>`,
    table,
    `<p>${edits.count ?? entries.length} entries · Updated Dec 16, 2026</p>`,
    `<p>${edits.note ?? NOTE}</p>`,
    push,
    '</body></html>',
  ].join('\n');
}

test('ArchEval requests the paper revision and refuses a moving target or duplicate board', async (t) => {
  const release = 'https://hub.harborframework.com/orgs/archeval/datasets/archeval-bench/4';
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return new Response(page());
  });
  assert.equal(archEval.url, release);
  assert.equal(archEval.feed, release);
  assert.deepEqual(await archEval.fetch(), parseHarbor(page()));
  assert.deepEqual(requests, [release]);
  assert.throws(() => parseHarbor(page({ datasetRef: 'latest' })), /missing or ambiguous leaderboard/);
  assert.throws(() => parseHarbor(page() + page()), /missing or ambiguous leaderboard/);
});

test('ArchEval ranks by Beat-Improved, keeps each agent and harness apart, and carries the 95% interval', () => {
  const rows = parseHarbor(page());
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map(r => r.model), ['Gemini 4 Neon', 'Gemini 4 Carbon', 'Opus 5.5', 'GPT-6.1 Sol', 'Gemini 4 Argon', 'Gemini 3.8 Flash']);
  assert.deepEqual(rows.map(r => r.harness), ['Antigravity', 'Antigravity', 'Claude Code', 'Codex', 'Antigravity', 'Antigravity']);
  assert.deepEqual(rows.map(r => r.score), [47, 39, 31, 28, 25, 3]);
  assert.deepEqual(rows.map(r => r.metrics?.win), [69, 58, 66, 56, 39, 12]);
  assert.deepEqual([rows[0].low, rows[0].high], [39, 55]);
  // The weakest agent's interval reaches below zero, and a share never does.
  assert.deepEqual([rows[5].low, rows[5].high], [0, 7]);
  assert.equal(rows[5].metrics?.beatMargin, 4);
  assert.equal(rows[0].metrics?.winMargin, ENTRIES[0].win_ci);
  assert.deepEqual(rows.map(r => r.cost), [27, 43, 35, 13, 18, 9]);
  assert.deepEqual(rows.map(r => r.metrics?.published), [64, 64, 67, 59, 49, 23]);
  assert.deepEqual(rows.map(r => r.metrics?.correct), [84, 87, 93, 98, 78, 82]);
  assert.deepEqual(rows.map(r => r.metrics?.hours), [5.6, 8, 6.1, 4.9, 6.8, 2.5]);
  assert.ok(rows.every(r => r.date === '2026-12-16' && r.trials === 3));
  assert.equal(rows[2].link, 'https://hub.harborframework.com' + ENTRY + ENTRIES[2].id);
  // Head-to-head stays a separate measure and never becomes a model's score.
  assert.ok(rows.every(r => r.score !== r.metrics?.win));
});

test('ArchEval refuses a page whose dataset, board, ranking or published numbers moved', () => {
  const cases: [string, PageEdits][] = [
    ['dataset changed', { details: 'Details Tasks 15 Version 3.1.0 Revision 5 Published Dec 18, 2026 Visibility Public' }],
    ['dataset changed', { hash: 'a'.repeat(64) }],
    ['method changed', { note: 'ArchEval evaluation results from 300 runs.' }],
    ['wrong view', { board: 'sweep' }],
    ['metric accessors changed', { impAccessor: 'metrics.score' }],
    ['incomplete result set', { count: 7 }],
    ['Beat-Improved label mismatch', { tableLabels: e => [`${e.imp + 1}% ± ${e.imp_ci}`, `${e.win}% ± ${e.win_ci}`] }],
    ['Head-to-head label mismatch', { tableLabels: e => [`${e.imp}% ± ${e.imp_ci}`, `${e.win}%`] }],
    ['repeated model and harness', { entries: [ENTRIES[0], { ...ENTRIES[1], model: 'Gemini 4 Neon', harness: 'Antigravity' }, ...ENTRIES.slice(2)] }],
    ['paper run identity changed', { entries: [{ ...ENTRIES[0], imp: 48 }, ...ENTRIES.slice(1)] }],
    ['missing paper entry', { entries: [{ ...ENTRIES[0], id: '00000000-0000-4000-8000-111111111111' }, ...ENTRIES.slice(1)] }],
    ['too few entries to publish', { entries: ENTRIES.slice(0, 4) }],
  ];
  for (const [why, edits] of cases) {
    assert.throws(() => parseHarbor(page(edits)), new RegExp(why.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), why);
  }
});

/* ------------------------------------------------- Telemetry Decision Benchmark 2.0 */

const AREAS = ['AI Agents', 'Alert Triage', 'Detection', 'Enrichment', 'Normalising', 'Observability', 'Onboarding', 'Pipeline Health', 'Routing', 'Sensitive data', 'Vulnerability'];
const slice = (n: number, accuracy: number) => ({ n, accuracy, accuracyCi95: [accuracy - 0.01, accuracy + 0.01] as [number, number], nll: 0.6, ece: 0.03 });

/** One run of the published feed, with the real shape and the real question counts. */
function run(over: Record<string, unknown> = {}) {
  const base = {
    schemaVersion: 1,
    id: 'mammoth-1-27b',
    publishedAt: '2026-12-08T01:15:17+00:00',
    model: { id: 'mammoth-1-27b', displayName: 'mammoth-1 27B', vendor: 'Baseten', openWeights: true, paramsB: 27, license: 'Apache-2.0', deployment: 'api' },
    dataset: { name: 'core_final_tdb', datasetId: '7ea96025559503eec84804ee5736fae2d958b3dd7845c06d5e99df92d116f8af' },
    metrics: { n: 6005, accuracy: 0.7724, accuracyCi95: [0.7614, 0.7832], nll: 0.554, ece: 0.0327, coverage: 1 },
    latencyMs: { p50: 256.6, p90: 649.6, p99: 1019.6, msPerQuestion: 355.3, nStates: 6005 },
    cost: { usd: 0.285457, usdPer1kQuestions: 0.047537, tokensIn: 2854575, tokensOut: 6005 },
    slices: {
      taskArea: Object.fromEntries(AREAS.map((a, i) => [a, slice([450, 450, 450, 493, 450, 450, 493, 486, 450, 518, 455][i], 0.6 + i / 100)])),
      options: { '2': slice(665, 0.5), '3-4': slice(1671, 0.6), '5-6': slice(3531, 0.7), '7+': slice(138, 0.3) },
      stateLength: { '<400': slice(1231, 0.5), '400-1200': slice(3491, 0.6), '1200+': slice(1283, 0.8) },
      source: { 'AWS CloudTrail': slice(37, 0.5), CMDB: slice(37, 0.6), 'Cribl Stream': slice(386, 0.7), 'CrowdStrike Falcon': slice(50, 0.6),
        Darktrace: slice(34, 0.7), 'Microsoft Defender for Endpoint': slice(53, 0.5), 'Okta System Log': slice(31, 0.8) },
      questionType: { boolean: slice(365, 0.3863), choice: slice(4687, 0.6104), score: slice(953, 0.1595) },
    },
  };
  return { ...base, ...over };
}
/** Twenty runs, since the reader refuses a board too short to publish. */
const feed = () =>
  Array.from({ length: 20 }, (_, i) =>
    run({ id: 'run-' + i, model: { ...run().model, id: 'm' + i, displayName: 'Model ' + i, deployment: i % 2 ? 'dgx' : 'api' } }),
  );

test('Telemetry Decision 2.0 reads accuracy as a percentage with its interval, both slice groups, and the per-question cost', () => {
  const rows = parseRuns([run(), ...feed()]);
  assert.equal(rows.length, 21);
  const [first] = rows;
  assert.equal(first.model, 'mammoth-1 27B');
  assert.equal(first.score, 77.24);
  assert.deepEqual([first.low, first.high], [76.14, 78.32]);
  assert.equal(first.setting, 'API');
  assert.equal(first.date, '2026-12-08');
  assert.equal(first.params, 27);
  assert.equal(first.open, true);
  assert.equal(first.license, 'Apache-2.0');
  assert.equal(first.cost, 0.047537 / 1000);
  assert.equal(first.metrics?.ece, 0.0327);
  assert.equal(first.metrics?.nll, 0.554);
  assert.equal(first.metrics?.coverage, 100);
  assert.equal(first.metrics?.latencyP90, 649.6);
  // Eleven task families and three answer formats arrive as parts, each in the benchmark's own unit.
  assert.equal(first.metrics?.areaAgents, 60);
  assert.equal(first.metrics?.areaVulnerability, 70);
  assert.equal(first.metrics?.formatChoice, 61.04);
  assert.equal(rows[2].setting, 'Self-hosted (DGX)');
});

test('Telemetry Decision 2.0 refuses a feed whose question set, slices, deployment or interval changed', () => {
  const cases: [string, unknown][] = [
    ['short or missing feed', [run()]],
    ['feed schema changed', [run({ schemaVersion: 2 }), ...feed()]],
    ['question set changed', [run({ dataset: { name: 'core_final_tdb_v3', datasetId: 'x' } }), ...feed()]],
    ['question count changed', [run({ metrics: { ...run().metrics, n: 5000 } }), ...feed()]],
    ['score outside its interval', [run({ metrics: { ...run().metrics, accuracyCi95: [0.8, 0.9] } }), ...feed()]],
    ['unknown deployment', [run({ model: { ...run().model, deployment: 'laptop' } }), ...feed()]],
    ['invalid latency range', [run({ latencyMs: { ...run().latencyMs, p90: 10 } }), ...feed()]],
    ['missing or repeated run id', [run(), run(), ...feed()]],
    ['repeated model name', [run(), run({ id: 'mammoth-1-27b-rerun' }), ...feed()]],
  ];
  for (const [why, bad] of cases) assert.throws(() => parseRuns(bad), new RegExp(why), why);
  const missing = run();
  delete (missing.slices.taskArea as Record<string, unknown>)['Routing'];
  assert.throws(() => parseRuns([missing, ...feed()]), /missing task family: Routing/);
  const extra = run();
  (extra.slices.questionType as Record<string, unknown>)['ranking'] = slice(1, 0.5);
  assert.throws(() => parseRuns([extra, ...feed()]), /answer formats changed/);
});

/* ------------------------------------------------------------------ LiveAV-Bench */

/** Table 4 as pdftotext -layout renders it, with the first model name wrapped across two lines. */
const TABLE4 = [
  'Table 4 | Main results on LiveAV-Bench (861 scored tapes, 1,944 moments; 0–100 with 95%',
  'source-recording percentile bootstrap CIs across 542 source videos). Both Gemini models use',
  'thinking_level=medium (Table D1); TTFA reports median / p90 time to first audio in seconds.',
  '',
  'Model                        Natural ↑                  Smart ↑                  Fast ↑                  Index ↑           TTFA (s)',
  'Gemini Live Du- 75.2 [72.8, 77.5]                  62.3 [59.1, 65.4] 93.2 [92.5, 93.8] 72.8 [71.0, 74.6] 0.6 / 1.0',
  'plex 1',
  'Gemini Live 1 (PV) 60.2 [57.6, 62.9]               63.7 [61.1, 66.3] 88.7 [87.9, 89.5]            66.6 [65.0, 68.1] 0.8 / 1.2',
  'Qwen3.8-Omni       44.9 [43.1, 46.7]               45.4 [42.9, 48.0] 58.4 [57.1, 59.7]            47.6 [46.2, 48.9] 1.6 / 2.4',
  'GPT-Realtime-2.1 48.7 [46.9, 50.5]                 51.0 [48.7, 53.1] 37.6 [35.4, 39.8]            47.1 [45.9, 48.3] 2.2 / 4.1',
  '',
  'Figure 3 | Main results on LiveAV-Bench (861 tapes).',
  'Table D1 | Model and API configuration. (image_detail=low, index 47.1)',
  'Gemini Live Gemini Live Duplex 1 stream 861/861 Duplex 1 (2026-12-11) thinking_level=medium',
  'Gemini Live 1 Gemini Live 1 861/861 (PV) (2026-12-13) thinking_level=medium, proactive video',
  'Qwen3.8-Omni qwen3.8-omni- representation_ 861/861 flash-realtime compact=normal (Singapore endpoint; 2026-12-09)',
  'GPT-Realtime-2.1 gpt-realtime-2.1 truncation_ 861/861 (2026-12-09) retention_ratio=0.8, image_detail=low',
  'Table E1 |',
].join('\n');

test('LiveAV keeps the published index as the score and the three pillars as separate measures', () => {
  const rows = parseTable(TABLE4);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map(r => r.model), ['Gemini Live Duplex 1', 'Gemini Live 1', 'Qwen3.8-Omni', 'GPT-Realtime-2.1']);
  assert.deepEqual(rows.map(r => r.score), [72.8, 66.6, 47.6, 47.1]);
  assert.deepEqual([rows[0].low, rows[0].high], [71, 74.6]);
  assert.deepEqual(rows[0].metrics, {
    natural: 75.2, naturalLow: 72.8, naturalHigh: 77.5,
    smart: 62.3, smartLow: 59.1, smartHigh: 65.4,
    fast: 93.2, fastLow: 92.5, fastHigh: 93.8,
    ttfa: 0.6, ttfaP90: 1,
  });
  // "(PV)" is a mode over the whole set, so it joins the Gemini settings instead of naming a second model.
  assert.deepEqual(rows.map(r => r.setting), [
    'thinking_level=medium', 'proactive video, thinking_level=medium',
    'Singapore, representation_compact=normal', 'image_detail=low, truncation_retention_ratio=0.8',
  ]);
  assert.deepEqual(rows.map(r => r.date), ['2026-12-11', '2026-12-13', '2026-12-09', '2026-12-09']);
});

test('LiveAV refuses a table whose caption, headings, weights or wrapped row moved', () => {
  const cases: [string, string][] = [
    ['results table caption changed', TABLE4.replace('Table 4 | Main results on LiveAV-Bench (861 scored tapes', 'Table 4 | Main results (861 scored tapes')],
    ['results table end marker changed', TABLE4.replace('Figure 3 | Main results on LiveAV-Bench (861 tapes).', 'Figure 3 | Results.')],
    ['run settings changed', TABLE4.replace('thinking_level=medium (Table D1)', 'thinking_level=high (Table D1)')],
    ['Table D1 changed for Qwen', TABLE4.replace('flash-realtime', 'flash')],
    ['Table D1 changed for Gemini', TABLE4.replace('2026-12-13', '2026-12-10')],
    ['Table D1 configuration changed', TABLE4.replace('image_detail=low, index', 'image_detail=auto, index')],
    ['Table D1 changed for GPT', TABLE4.replace('retention_ratio=0.8', 'retention_ratio=0.7')],
    ['table headings changed', TABLE4.replace('Smart ↑', 'Clever ↑')],
    ['missing row for Qwen3.8-Omni', TABLE4.replace(/^Qwen3\.8-Omni.*$/m, '')],
    // A changed pillar that the published index no longer matches must fail rather than pass quietly.
    ['the index no longer matches its published weights', TABLE4.replace('75.2 [72.8, 77.5]', '85.2 [82.8, 87.5]')],
  ];
  for (const [why, text] of cases) assert.throws(() => parseTable(text), new RegExp(why), why);
});

test('Cribl preserves the denominators for all five sets of results, including partial groups', () => {
  const snapshot = (runs: unknown) => telemetrySnapshot(runs, () => undefined, '2026-12-17');
  const { rows, tables } = snapshot(feed());
  assert.equal(rows.length, 20);
  const slices = tables['telemetry-decision-bench-2'];
  assert.equal(slices.length, 28);
  assert.ok(slices.every(s => s.rows.length === rows.length));
  const source = slices.find(s => s.title.includes('Okta System Log'))!;
  assert.deepEqual(source.rows[0].values, [80, 79, 81, 0.6, 0.03, 31]);
  assert.ok(source.condition.includes('628'));
  const broken = feed();
  broken[1].slices.stateLength['<400'].n--;
  assert.throws(() => snapshot(broken), /slice count/);
  const invalid = feed();
  invalid[0].slices.options['2'].accuracyCi95 = [0.6, 0.8];
  assert.throws(() => snapshot(invalid), /slice interval/);
  assert.equal(parseRuns([run({ cost: { usd: 0, usdPer1kQuestions: 0, tokensIn: 0, tokensOut: 0 } }), ...feed()])[0].cost, undefined);
});

test('Cribl reports calibration only for the runs with a complete confidence breakdown', () => {
  const reliability = ['<50', '50–60', '60–70', '70–80', '80–90', '90–95', '95–99', '99–100']
    .map((bin, i) => ({ bin, n: i === 0 ? 755 : 750, confidence: [0.41, 0.55, 0.65, 0.75, 0.85, 0.92, 0.96, 1][i], accuracy: 0.7 }));
  const capture = () => telemetrySnapshot([run({ reliability }), ...feed()], () => undefined, '2026-12-17');
  const byConfidence = capture().tables['telemetry-decision-bench-2'].find(t => t.key === 'reliability')!;
  assert.equal(byConfidence.rows.length, 8);
  assert.deepEqual(byConfidence.rows[0].values, [41, 70, 755]);
  assert.ok(byConfidence.rows[7].setting?.endsWith('99–100%'));
  reliability[2].n++;
  assert.throws(capture, /invalid reliability bins/);
  reliability[2].n--;
  reliability[2].confidence = 1.1;
  assert.throws(capture, /invalid confidence/);
  reliability[2].confidence = 0.67;
  reliability[2].bin = '80–90';
  assert.throws(capture, /invalid reliability bins/);
});
