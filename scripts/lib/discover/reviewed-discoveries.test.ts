import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataPath, readJson } from '../util.ts';
import { byKey, knownFind, knownOnRecheck, makeReader, touched, type Candidate } from './core.ts';
import { discoveryQueue } from '../../../src/lib/tasks.ts';
import type { Benchmark } from '../../../src/lib/types.ts';

const catalog = readJson<Benchmark[]>(dataPath('benchmarks.json'));
const image = catalog.find((b) => b.id === 'studyarena-image')!;
const url = 'https://studyarena.com/leaderboard/image';
const lead = { key: 'image', name: 'Image', title: 'Image leaderboard', org: 'StudyArena', url };
const source = { source: 'StudyArena site', url };
const saved: Candidate = {
  ...lead, first: '2026-12-01', last: '2026-12-19', score: 9, stageA: 5, general: false, niche: false,
  decision: 'catalog', feeds: [], curated: [source], registries: [],
};

test('a reviewed source resolves on ingestion and display without reserving its name', () => {
  assert.equal(knownFind(lead, { curated: source }), image.id);
  assert.equal(knownFind(saved), image.id);
  assert.equal(knownOnRecheck(saved), image.id);
  assert.equal(knownFind({ name: lead.name }), undefined);
  assert.equal(knownFind(lead, { curated: { ...source, source: 'Other' } }), undefined);
  const open = [
    { title: 'Image leaderboard 2.0' }, { org: 'Other' }, { url: url + '?edition=2' }, { name: 'Image v2' },
    { repo: 'https://example.org/code' }, { site: 'https://example.org' }, { arxiv: '2612.99999' },
    { dataset: 'more' }, { feeds: ['new'] }, { registries: [source] }, { curated: [source, source] },
    { key: 'image2' }, { sameNameAs: 'other' }, { evidence: ['https://example.org/paper'] },
  ].map((change) => ({ ...saved, ...change }));
  for (const f of open) assert.equal(knownFind(f), undefined);
  const watch = { ...saved, decision: 'watch' as const };
  assert.deepEqual(discoveryQueue([saved, ...open, watch], [image], []), { ready: open, watch: [watch] });
});

test('a missing, changed, disputed or shared catalog target reopens the finding', () => {
  const other = { id: 'other', name: 'Other', evidence: [url + '/'] };
  for (const records of [[], [{ ...image, version: '2' }], [{ ...image, successor: 'next' }],
    [{ ...image, links: {} }], [image, other], [image, { ...image, id: 'other' }]])
    assert.deepEqual(discoveryQueue([saved], records, []).ready, [saved]);
  assert.deepEqual(discoveryQueue([saved], [image], [{ name: 'Other', url }]).ready, [saved]);
});

test('a later edition with the same key retains its own title and source through the reader', (t) => {
  const previous = byKey.get(lead.key);
  const reader = makeReader('example', new AbortController().signal);
  t.after(() => {
    reader.close(false);
    const current = byKey.get(lead.key);
    if (current) touched.delete(current);
    if (previous) byKey.set(lead.key, previous);
    else byKey.delete(lead.key);
  });
  byKey.set(lead.key, structuredClone(saved));
  const next = { ...lead, title: 'Image leaderboard, March edition' };
  reader.add(next, { curated: source });
  const current = byKey.get(lead.key)!;
  assert.equal(current.title, next.title);
  assert.deepEqual(current.curated, [source]);
  assert.equal(knownOnRecheck({ ...current, decision: 'catalog' }), undefined);
  touched.delete(current);
  byKey.set(lead.key, structuredClone(saved));
  const other = { ...source, source: 'Another publisher' };
  reader.add(lead, { curated: other });
  assert.deepEqual(byKey.get(lead.key)?.curated, [other]);
});

test('a reviewed namesake needs every independent feed and the same repository', () => {
  const nest = {
    ...saved, key: 'nest', name: 'NEST', org: undefined, sameNameAs: 'nest', arxiv: '2612.18127',
    title: 'NEST: A Benchmark for Explicit Structural Parsing on Native Empty Templates',
    url: 'https://aclanthology.org/2026.emnlp-main.1010/', repo: 'https://github.com/cpeng-research/NEST-Benchmark',
    feeds: ['EMNLP 2026', 'arxiv'], curated: [],
  };
  assert.equal(knownFind(nest), 'nest-empty-templates');
  assert.equal(knownOnRecheck(nest), 'nest-empty-templates');
  assert.equal(knownOnRecheck({ ...nest, sameNameAs: 'other' }), undefined);
  assert.equal(knownOnRecheck({ ...nest, repo: undefined }), undefined);
  const open = [{ feeds: ['EMNLP 2026'] }, { feeds: [...nest.feeds, 'Other'] }, { repo: 'https://github.com/other/nest' }]
    .map((change) => ({ ...nest, ...change }));
  for (const f of open) assert.equal(knownOnRecheck(f), undefined);
  assert.deepEqual(discoveryQueue([nest, ...open], catalog, []).ready, open);
});

test('only the exact prior rejection removes a Vals Smith listing', () => {
  const project = 'JudgmentLabs/judgeval';
  const url = 'https://www.vals.ai/vals-smith/' + project;
  const name = project + ' Benchmark';
  const f = { ...saved, name, title: name, url, key: 'judgmentlabsjudgeval', org: 'Vals AI', curated: [{ source: 'Vals AI site', url }] };
  const review = readJson<{ rejected: { name: string; url?: string }[] }>(dataPath('reviewed.json')).rejected.find((r) => r.url === url)!;
  assert.equal(knownFind(f), 'left-out:' + url);
  assert.equal(knownFind({ ...f, title: 'A new evaluation' }), undefined);
  assert.deepEqual(discoveryQueue([f], [], [review]).ready, []);
  for (const rejected of [[], [{ ...review, name: 'Other' }], [review, review], [{ ...review, date: '2026-12-23' }]])
    assert.deepEqual(discoveryQueue([f], [], rejected).ready, [f]);
  assert.deepEqual(discoveryQueue([f], [{ ...image, links: { site: url } }], [review]).ready, [f]);
});

test('a reused PlotPoints path resolves only the dated Round 04 observation', () => {
  const url = 'https://plotlightstudios.com/plotpoints/leaderboard';
  const f = {
    ...saved, key: 'roleplayaiwillingness', name: 'Roleplay AI Willingness', title: 'Roleplay AI Willingness Leaderboard',
    url, org: 'Plotlight Studios', curated: [{ source: 'Plotlight Studios site', url }], first: '2026-12-22', last: '2026-12-22',
  };
  const later = { ...f, last: '2026-12-23' };
  assert.equal(knownOnRecheck(f), 'plotpoints-round-4');
  assert.equal(knownFind(later), undefined);
  assert.deepEqual(discoveryQueue([f, later], catalog, []).ready, [later]);
});

test('the Parallel composite requires the same overlapping records and separate WISER rejection', () => {
  const url = 'https://parallel.ai/leaderboard';
  const f = {
    ...saved, key: 'searchcapability', name: 'Search Capability', title: 'Search Capability Leaderboard',
    url, org: 'Parallel Web Systems', curated: [{ source: 'Parallel Web Systems site', url }],
  };
  const rejected = readJson<{ rejected: { name: string; url?: string }[] }>(dataPath('reviewed.json')).rejected;
  const conflicting = [...rejected, { name: 'Other', url }];
  assert.equal(knownFind(f), 'parallel-search-capability-leaderboard');
  assert.equal(knownFind({ ...f, title: 'WISER' }), undefined);
  assert.deepEqual(discoveryQueue([f], catalog, rejected).ready, []);
  assert.deepEqual(discoveryQueue([f], catalog, conflicting).ready, [f]);
  assert.deepEqual(discoveryQueue([f], catalog.filter((b) => b.id !== 'wiser-atomic'), rejected).ready, [f]);
});

test('the BBEH publication matches only with both distinct scoring records present', () => {
  const f = {
    ...saved, key: 'bigbench', name: 'BIG-Bench', title: 'BIG-Bench Extra Hard', sameNameAs: 'big-bench',
    org: undefined, url: 'https://aclanthology.org/2025.acl-long.1285/', repo: 'https://github.com/google-deepmind/bbeh',
    feeds: ['ACL 2025'], curated: [],
  };
  const rejected = readJson<{ rejected: { name: string; url?: string }[] }>(dataPath('reviewed.json')).rejected;
  assert.equal(knownOnRecheck(f), 'big-bench-extra-hard');
  assert.equal(knownOnRecheck({ ...f, title: 'BIG-Bench Extra Hard micro average' }), undefined);
  assert.deepEqual(discoveryQueue([f], catalog.filter((b) => b.id !== 'big-bench-extra-hard-micro'), rejected).ready, [f]);
});

test('the two Vals registry pages resolve independently and only with the reviewed board', () => {
  const url = 'https://www.vals.ai/benchmarks/harness-benchmark';
  const lead = { key: 'harness', name: 'Harness Benchmark', title: 'Harness Benchmark', url, org: 'Vals AI' };
  const pages = ['hand-built-language-model', 'claude-opus-sonnet-5-6-evaluation']
    .map((slug) => ({ source: 'Vals AI', url: 'https://www.vals.ai/research/' + slug }));
  const [old, latest] = pages.map((registry) => ({ ...saved, ...lead, curated: [], registries: [registry] }));
  const id = 'vals-harness-benchmark';
  const target = catalog.find((b) => b.id === id)!;
  for (const registry of pages) assert.equal(knownFind(lead, { registry }), id);
  for (const f of [old, latest]) assert.equal(knownOnRecheck(f), id);
  const open = [{ ...latest, registries: pages }, { ...latest, title: 'Harness Benchmark 2.0' },
    { ...latest, registries: [{ ...pages[1], url: pages[1].url + '-update' }] }];
  assert.deepEqual(discoveryQueue([old, latest, ...open], [target], []).ready, open);
  assert.deepEqual(discoveryQueue([old, latest], [target], [{ name: 'Other', url: pages[1].url }]).ready, [latest]);
  assert.deepEqual(discoveryQueue([latest], [{ ...target, version: '2' }], []).ready, [latest]);
});

test('the Hugging Face TwinEnv paper requires the exact repository, attribution and reviewed owners', () => {
  const f = {
    ...saved, key: '2612.28863', name: 'TwinEnv-Bench', org: 'TraceLite AI', sameNameAs: 'twinenv-bench',
    title: 'TwinEnv-Bench: Beyond Greenhouse Sandboxes via Counterfactual Evaluation of Reactive and Proactive Environment Adaptation in Software Agents',
    url: 'https://huggingface.co/papers/2612.28863', repo: 'https://github.com/TraceLite-AI/TwinEnv-Bench',
    arxiv: '2612.28863', feeds: ['hf'], curated: [],
  };
  const target = catalog.find((b) => b.id === f.sameNameAs)!;
  assert.equal(knownOnRecheck(f), target.id);
  assert.equal(knownOnRecheck({ ...f, url: 'https://arxiv.org/abs/2612.28863', feeds: ['arxiv', 'hf'] }), target.id);
  // A changed namesake is a recheck case. The display independently matches the original name.
  assert.equal(knownOnRecheck({ ...f, sameNameAs: 'other' }), undefined);
  const open = [{ repo: undefined }, { org: 'Other' }, { feeds: ['hf', 'arxiv'] },
    { title: 'TwinEnv-Bench 2' }, { url: f.url + 'v2' }].map((change) => ({ ...f, ...change }));
  for (const lead of open) assert.equal(knownOnRecheck(lead), undefined);
  assert.deepEqual(discoveryQueue([f, ...open], [target], []).ready, open);
  assert.deepEqual(discoveryQueue([f], [target], [{ name: 'Other', url: f.repo }]).ready, [f]);
  assert.deepEqual(discoveryQueue([f], [target, { id: 'other', name: 'Other', links: { site: f.url } }], []).ready, [f]);
  assert.deepEqual(discoveryQueue([f], [{ ...target, version: '2' }], []).ready, [f]);
});

test('two editorial labels require the reviewed source, title and complete owners', () => {
  const article = 'https://deepgram.com/blog/humaneval-llm-benchmark';
  const post = 'https://mistral.ai/news/mistral-5/';
  const intro = { ...saved, key: 'humaneval', name: 'HumanEval', org: 'Deepgram', sameNameAs: 'humaneval',
    title: 'HumanEval: LLM benchmark for code generation', url: article, curated: [{ source: 'Deepgram site', url: article }] };
  const chart = { ...saved, key: 'svginternalspreadsheet', org: undefined, name: 'SVG Internal Spreadsheet Benchmark',
    title: 'SVG Internal Spreadsheet Benchmark', url: post, curated: [{ source: 'Mistral AI', url: post }] };
  assert.equal(knownOnRecheck(intro), 'humaneval');
  assert.equal(knownOnRecheck(chart), 'internal-spreadsheet-benchmark-mistral');
  assert.equal(knownOnRecheck({ ...intro, title: 'HumanEval for voice agents' }), undefined);
  assert.equal(knownOnRecheck({ ...chart, title: 'SVG Benchmark' }), undefined);
  assert.deepEqual(discoveryQueue([intro, chart], catalog, []).ready, []);
  assert.deepEqual(discoveryQueue([intro, chart], catalog, [{ name: 'Other', url: article }]).ready, [intro]);
  assert.deepEqual(discoveryQueue([chart], catalog.filter((b) => b.id !== 'internal-frontend-benchmark-mistral'), []).ready, [chart]);
});
