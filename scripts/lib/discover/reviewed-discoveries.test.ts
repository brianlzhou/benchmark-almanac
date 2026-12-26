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

test('the Spring Prompt overall finding belongs to the mixed index alone', () => {
  const url = 'https://springprompt.com/leaderboard';
  const f = {
    ...saved, key: 'llmleaderboard2026', name: 'LLM Leaderboard 2026',
    title: 'LLM Leaderboard 2026: Best AI Models for Agents, Chatbots and Writing',
    org: 'Spring Prompt', url, curated: [{ source: 'Spring Prompt site', url }],
    first: '2026-12-22', last: '2026-12-22', score: 11, general: true,
  };
  const overall = catalog.find((b) => b.id === 'springprompt-overall')!;
  const score = catalog.find((b) => b.id === 'springprompt-score')!;
  assert.equal(knownOnRecheck(f), overall.id);
  assert.deepEqual(discoveryQueue([f], [overall, score], []).ready, []);
  for (const records of [[score], [{ ...overall, metric: 'New method' }], [overall, { ...score, links: { site: url } }]])
    assert.deepEqual(discoveryQueue([f], records, []).ready, [f]);
  const changed = [{ ...f, title: f.title + ' 2' }, { ...f, org: 'Other' }, { ...f, url: url + '?edition=2' }];
  assert.deepEqual(discoveryQueue(changed, [overall, score], []).ready, changed);
  assert.deepEqual(discoveryQueue([f], [overall, score], [{ name: 'Spring Prompt', url }]).ready, [f]);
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

const decemberReviews = readJson<{ rejected: { name: string; url?: string }[] }>(dataPath('reviewed.json')).rejected;

test('an article resolves only the reviewed watch entry, with the original publisher, name and sources', () => {
  const articles = [
    ['automationbench', 'AutomationBench', 'AutomationBench: why Zapier and Artificial Analysis pick different winners',
      'https://adam.holter.com/automationbench-zapier-vs-artificial-analysis/'],
    ['clockbench', 'ClockBench', 'ClockBench: can AI read an analog clock yet?',
      'https://adam.holter.com/clockbench-can-ai-read-a-clock-yet/'],
    ['kradlebench', 'KradleBench', 'KradleBench: which AI is best at Minecraft',
      'https://adam.holter.com/kradlebench-which-ai-is-best-at-minecraft/'],
    ['websitebench', 'WebsiteBench',
      '**Developing: WebsiteBench: Can AI Agents Rebuild Websites Through Browser Exploration?** arXiv:2612.39766v1 Announce Type: new Abstract: Can AI agents rebuild websites?'.slice(0, 160),
      'https://bsky.app/profile/ai.eventmonitor.social.ap.brid.gy/post/3n5g3vdqad4r2'],
  ];
  for (const [id, name, title, url] of articles) {
    const [org, feed] = id === 'websitebench' ? ['Event Monitor AI', 'bluesky'] : ['Adam Holter', 'Adam Holter site'];
    const lead = { key: id, name, title, url, org, introduced: true };
    assert.equal(knownFind(lead, { feed }), id);
    assert.equal(knownFind(lead, { feed: 'Other' }), undefined);
    assert.equal(knownFind({ ...lead, title: title + ' 2.0' }, { feed }), undefined);
    const f: Candidate = { ...saved, key: id, name, title, url, org, feeds: [feed], curated: [], decision: 'watch', sameNameAs: id };
    assert.equal(knownOnRecheck(f), id);
    assert.equal(knownOnRecheck({ ...f, sameNameAs: 'another' }), undefined);
    const open = [{ url: url + '?edition=2' }, { title: title + ' update' }, { org: 'Other' }, { feeds: [feed, 'second'] },
      { repo: 'https://example.org/repo' }].map((change) => ({ ...f, ...change }));
    for (const item of open) assert.equal(knownOnRecheck(item), undefined);
    const promoted = { ...f, decision: 'catalog' as const };
    assert.equal(knownOnRecheck(promoted), undefined);
    assert.deepEqual(discoveryQueue([f, ...open, promoted], catalog, decemberReviews), { ready: [promoted], watch: open });
    assert.deepEqual(discoveryQueue([f], catalog.filter((b) => b.id !== id), decemberReviews).watch, [f]);
    const moved = catalog.map((b) => b.id === id ? { ...b, successor: 'new-edition' } : b);
    assert.deepEqual(discoveryQueue([f], moved, decemberReviews).watch, [f]);
    const extra = { name: 'Different work', url: id === 'websitebench' ? 'https://arxiv.org/pdf/2612.39766v2' : url };
    assert.deepEqual(discoveryQueue([f], catalog, [...decemberReviews, extra]).watch, [f]);
  }
});

test('a chess mirror and a shortened Space title match just their own settings', () => {
  const name = 'AI Chess Leaderboard (Continuation)';
  const org = 'Mikhail Doroshenko (The Aggregate)';
  const chess = { key: 'aichessleaderboardcontinuation', name, title: name + ' Leaderboard', org,
    url: 'https://theaggregate.ai/benchmark?slug=ai-chess-leaderboard-continuation' };
  const curated = { source: org + ' site', url: chess.url };
  const space = { key: 'physicalaiood', name: 'PhysicalAI-OOD', title: 'PhysicalAI-OOD (Hugging Face Space, 8 likes)',
    url: 'https://huggingface.co/spaces/nvidia/PhysicalAI-OOD-Leaderboard', org: 'nvidia' };
  const feed = 'Hugging Face Spaces';
  assert.equal(knownFind(chess, { curated }), 'dubesor-ai-chess');
  assert.equal(knownFind(space, { feed }), 'physicalai-ood');
  const mirror = { ...saved, ...chess, curated: [curated] };
  const listing = { ...saved, ...space, curated: [], feeds: [feed] };
  assert.equal(knownOnRecheck(mirror), 'dubesor-ai-chess');
  assert.equal(knownOnRecheck(listing), 'physicalai-ood');
  const other = chess.url.replace('continuation', 'blitz');
  const open = [{ ...mirror, url: other, curated: [{ ...curated, url: other }] }, { ...listing, org: 'Other' },
    { ...listing, feeds: ['Other'] }, { ...listing, title: space.title + ' 2' }];
  for (const item of open) assert.equal(knownOnRecheck(item), undefined);
  assert.deepEqual(discoveryQueue([mirror, listing, ...open], catalog, decemberReviews).ready, open);
  const chessClaims = (url: string) =>
    discoveryQueue([mirror], catalog, [...decemberReviews, { name: 'Another listing', url }]).ready;
  assert.deepEqual(chessClaims(other), []);
  const route = chess.url.split('?')[0];
  for (const url of [route, chess.url + '&ref=feed', chess.url + '#scores', other + '&slug=ai-chess-leaderboard-continuation',
    route + '?ref=feed&slug=ai%2Dchess-leaderboard-continuation', route + '?slug=']) {
    assert.deepEqual(chessClaims(url), [mirror]);
  }
  for (const f of [mirror, listing]) {
    const extra = { name: 'Other', url: f.url };
    assert.deepEqual(discoveryQueue([f], catalog, [...decemberReviews, extra]).ready, [f]);
  }
});

test('a later listing at the LevelBench URL reopens even with the same title', () => {
  const lead = { key: 'levelbench100', name: 'LevelBench-100', title: 'LevelBench-100',
    url: 'https://levelcfo.com/benchmarks/agentic-accounting/', repo: 'https://github.com/levelcfo/levelbench-100' };
  const feed = 'awesome-ai-benchmarks';
  const f: Candidate = { ...saved, ...lead, org: undefined, first: '2026-12-24', last: '2026-12-24',
    decision: 'watch', feeds: [feed], curated: [] };
  assert.equal(knownOnRecheck(f), 'levelbench-100-5-2');
  assert.equal(knownFind(lead, { feed }), undefined);
  const open = [{ ...f, last: '2026-12-25' }, { ...f, repo: undefined }, { ...f, feeds: ['Other'] }];
  for (const item of open) assert.equal(knownOnRecheck(item), undefined);
  assert.deepEqual(discoveryQueue([f, ...open], catalog, decemberReviews).watch, open);
  assert.deepEqual(discoveryQueue([f], catalog.filter((b) => b.id !== 'levelbench-100-5'), decemberReviews).watch, [f]);
});

test('the Polymath listing identifies the ML study without taking over RSI-Eval', () => {
  const from = { source: 'Fireworks SII', url: 'https://fireworks.ai/specialized-intelligence-index/benchmarks/rsi/rsi-eval' };
  const finding = {
    key: 'rsieval', name: 'RSI-Eval', url: 'https://rsieval.ai/', org: 'Polymath',
    title: '25 ML engineering tasks spanning pre-training, post-training, and inference optimization. Each task begins with a working baseline and challenges the agent to i',
  };
  const candidate = { ...saved, ...finding, sameNameAs: 'rsieval', curated: [], registries: [from] };
  assert.equal(knownFind({ ...finding, introduced: true }, { registry: from }), 'polymath-rsi-eval');
  assert.equal(knownOnRecheck(candidate), 'polymath-rsi-eval');
  assert.equal(knownFind({ name: 'RSI-Eval' }), 'rsieval');
  const open = [
    { title: 'RSI-Eval 2' }, { sameNameAs: 'another' }, { sameNameAs: undefined }, { registries: [{ ...from, url: from.url + '-other' }] },
    { repo: 'https://github.com/other/project' },
  ].map(change => ({ ...candidate, ...change }));
  for (const changed of open) assert.equal(knownOnRecheck(changed), undefined);
  assert.deepEqual(discoveryQueue([candidate, ...open], catalog, decemberReviews).ready, open);
  const ambiguous = [...decemberReviews, { name: 'Other study', url: from.url }];
  assert.deepEqual(discoveryQueue([candidate], catalog, ambiguous).ready, [candidate]);
});

test('an index or guide resolves only with its exact publisher, title, sources and URL owners', () => {
  const cases: [string, string, string, string, string?][] = [
    ['ai', 'AI', 'Snorkel AI', 'https://snorkel.ai/leaderboard/', 'AI Leaderboard: Frontier LLM Benchmark Rankings'],
    ['llmevaluationmetrics', 'LLM evaluation metrics', 'Perplexity', 'https://www.perplexity.ai/hub/blog/llm-evaluation-metrics', 'LLM evaluation metrics: what to measure, when, and why'],
    ['aibenchmarksandllmleaderboards', 'AI Benchmarks and LLM Leaderboards', 'Vals AI', 'https://www.vals.ai/benchmarks'],
    ['taktilelabs', 'Taktile Labs', 'Taktile Labs', 'https://labs.taktile.com/benchmarks'],
    ['arcprize', 'ARC Prize', 'ARC Prize Foundation', 'https://arcprize.org/leaderboard'],
  ];
  for (const [key, name, org, url, title = name] of cases) {
    const lead = { key, name, title, org, url };
    const source = org + ' site';
    const feeds = key === 'arcprize' ? [source] : [];
    const candidate = { ...saved, ...lead, feeds, curated: [{ source, url }] };
    assert.equal(knownOnRecheck(candidate), 'left-out:' + url);
    if (!feeds.length) assert.equal(knownFind(lead, { curated: { source, url } }), 'left-out:' + url);
    assert.notEqual(knownFind({ name }), 'left-out:' + url);
    const open = [
      { name: name + ' 2' }, { title: 'A new edition' }, { org: 'Another group' }, { url: url + '/new' },
      { dataset: 'https://example.org/data' }, { feeds: ['Another source'] }, { curated: [] },
    ].map(change => ({ ...candidate, ...change }));
    assert.deepEqual(discoveryQueue([candidate, ...open], catalog, decemberReviews).ready, open);
    const conflict = [...decemberReviews, { name: 'Another study', url: url + '?edition=2' }];
    assert.deepEqual(discoveryQueue([candidate], catalog, conflict).ready, [candidate]);
  }
});

test('robotics, sheep herding and KYBench matches stop when the edition or owner changes', () => {
  for (const [id, key, name, title, org, url] of [
    ['embodied-olympics', 'realtimerobotagent', 'Real-Time Robot Agent', 'Real-Time Robot Agent Leaderboard',
      'Northwestern University, Stanford University and Carnegie Mellon University', 'https://embodied-olympics.embodied-first-exam.ai/leaderboard/'],
    ['baanchmark', 'baa', 'baa-benchmark', 'BAAnchmark', 'Dubovsky Labs', 'https://dubovskylabs.com/baa-benchmark/'],
    ['kybench-adverse-media', 'kybench', 'kybench', 'Taktile Labs', 'Taktile Labs', 'https://labs.taktile.com/benchmarks/kybench'],
  ]) {
    const lead = { key, name, title, org, url };
    const source = { source: org + ' site', url };
    const candidate = { ...saved, ...lead, curated: [source] };
    assert.equal(knownFind(lead, { curated: source }), id);
    assert.equal(knownOnRecheck(candidate), id);
    const changed = { ...candidate, title: title + ' 2027' };
    const record = catalog.find(b => b.id === id)!;
    assert.deepEqual(discoveryQueue([candidate, changed], [record], []).ready, [changed]);
    assert.deepEqual(discoveryQueue([candidate], [{ ...record, version: '2027' }], []).ready, [candidate]);
    assert.deepEqual(discoveryQueue([candidate], [record, { ...record, id: 'another' }], []).ready, [candidate]);
  }
});
