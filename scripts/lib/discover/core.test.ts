// Tests for telling new benchmarks from cataloged ones: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paperLocation } from '../paper-location.ts';
import { dataPath, key, readJson } from '../util.ts';
import { reviewedLinkLookup } from '../../../src/lib/discovery-links.ts';
import { byKey, makeReader, touched, papersForCatalog, TODAY, knownFind, spellings, stageA, stageB, introBench, ownHome, paperName, type Candidate } from './core.ts';

test('a review of a minor release cannot fall back to the previous release', () => {
  for (const [version, id] of [['2.1', 'terminal-bench-2-1'], ['4.1', 'terminal-bench-4-1']]) {
    const name = 'Terminal-Bench ' + version;
    assert.equal(knownFind({ name }), id);
    assert.equal(knownFind({ name, sameNameAs: id }), undefined);
    assert.equal(knownFind({ name, introduced: true, org: 'Another maker' }), undefined);
    assert.deepEqual(spellings(name + '.7'), [name + '.7', name]);
  }
});

test('only a separate first edition can also use the original name', () => {
  for (const suffix of [' 1', '-1', ' v1', ' v1.0', '-v1.0', ' 1.0.6', ' 1.0 (pass@1)']) {
    assert.ok(spellings('Example' + suffix).includes('Example'), suffix);
  }
  for (const suffix of [' 0.1', ' 1.1', ' 11', ' 11.0', ' 4.11', ' 2021', ' R1', '1']) {
    const name = 'Example' + suffix;
    assert.deepEqual(spellings(name), [name]);
  }
});

test('a Greek letter or a word in another script is part of the name', () => {
  // μ-Bench, ρ-Bench, φ-Bench and Ψ-Bench all read "bench" once, so a new ω-Bench counted as Ψ-Bench
  assert.equal(knownFind({ name: 'μ-Bench' }), 'mu-bench');
  assert.equal(knownFind({ name: 'Mu-Bench' }), 'mu-bench');
  assert.equal(knownFind({ name: 'Ψ-Bench' }), 'psi-bench-persuasion');
  assert.equal(knownFind({ name: 'ω-Bench' }), undefined);
  assert.equal(knownFind({ name: '中文-Bench' }), undefined);
  assert.equal(key('α3-Bench'), 'alpha3bench');
  assert.equal(key('τ²-Bench'), 'tau2bench');
});

test('a cataloged benchmark with no paper link meets a paper with its name as known', () => {
  // GDPx is cataloged from SemiAnalysis's post and site, with no paper. The paper then waits on the New page,
  // where a person checks whether it is GDPx's own paper or a different test with the same name.
  assert.equal(knownFind({ name: 'GDPx', introduced: true, arxiv: '2611.99999' }), 'gdpx');
});

test('a paper that introduces a test under a cataloged name, when the record has another paper, stays separate', () => {
  // the Collaborative Intelligence Benchmark's paper is arXiv 2611.02633
  assert.equal(knownFind({ name: 'Collaborative Intelligence Benchmark', introduced: true, arxiv: '2601.00001' }), undefined);
  assert.equal(knownFind({ name: 'Collaborative Intelligence Benchmark', introduced: true, arxiv: '2611.02633' }), 'collaborative-intelligence-benchmark');
});

test('a benchmark with a website or repository of its own is not its namesake, even when the source only mentions it', () => {
  // xAI's DeployBench (research code, arXiv 2606.05238) hid the robotics DeployBench of December 2026
  const other = 'https://github.com/example-lab/deploybench';
  assert.equal(knownFind({ name: 'DeployBench' }), 'deploybench');
  assert.equal(knownFind({ name: 'DeployBench', url: 'https://github.com/pentium3/DeployBench' }), 'deploybench');
  assert.equal(knownFind({ name: 'DeployBench', url: other }), undefined);
  assert.equal(knownFind({ name: 'DeployBench', url: 'https://deploybench.example.com/results' }), undefined);
  // and one that links the factory test's own site or repository is the factory test
  assert.equal(knownFind({ name: 'DeployBench', url: 'https://robotdeploybench.org/protocol.html' }), 'deploybench-factory');
  assert.equal(knownFind({ name: 'DeployBench', introduced: true, url: 'https://github.com/robotdeploybench/deploybench' }), 'deploybench-factory');
  // a post, a paper or a dataset page says nothing about which one it is
  for (const url of ['https://x.com/someone/status/1', 'https://huggingface.co/datasets/someone/deploybench', 'https://example.com/news/deploybench']) {
    assert.equal(knownFind({ name: 'DeployBench', url }), 'deploybench', url);
  }
});

test('a home carries the benchmark\'s name', () => {
  assert.equal(ownHome('DeployBench', 'https://github.com/a/deploy-bench/tree/main'), 'github.com/a/deploy-bench');
  assert.equal(ownHome('Deploy Bench (Factory)', 'https://www.robotdeploybench.org/protocol.html'), 'robotdeploybench.org');
  assert.equal(ownHome('DeployBench', 'https://github.com/a/evals'), undefined);
  assert.equal(ownHome('MMMU', 'https://mmmu.example.org'), undefined); // too short to tell
  assert.equal(ownHome('DeployBench', 'not a link'), undefined);
});

test('a find dropped for its name alone is named in the run\'s log when it links a home of its own', () => {
  // a record with no website or repository under its own name gives nothing to compare the find with
  const rows = readJson<{ id: string; name: string; links?: Record<string, string> }[]>(dataPath('benchmarks.json'));
  const record = rows.find((b) => /^[A-Z][a-z]+[A-Z][A-Za-z]*Bench$/.test(b.name) && !Object.values(b.links ?? {}).some((u) => ownHome(b.name, u)) && knownFind({ name: b.name }) === b.id);
  assert.ok(record);
  const r = makeReader('test-names', new AbortController().signal);
  const url = 'https://github.com/example-lab/' + record.name.toLowerCase();
  r.add({ key: record.name.toLowerCase(), name: record.name, title: record.name, url }, { feed: 'test' });
  assert.ok(r.tally.notes.includes(`${record.name} (${url.slice(8)}) counted as ${record.id} by name only`), r.tally.notes.join('; '));
});

test('a reviewed preprint takes precedence over a namesake and clears its stale paper suggestion', () => {
  const arxiv = '2611.40844';
  const url = 'https://arxiv.org/abs/' + arxiv;
  assert.equal(knownFind({ name: 'JARVIS-Bench', introduced: true, url }), 'jarvis-bench-personal');
  const lead = { benchmark: 'jarvis-bench-voicearena', arxiv, url, title: 'JARVIS-Bench', source: 'hf', first: TODAY, last: TODAY };
  const unseen = { ...lead, arxiv: '2512.99999', url: 'https://arxiv.org/abs/2512.99999' };
  assert.deepEqual(papersForCatalog([lead, unseen]), [unseen]);
});

test('preprint identity handles conference URLs, ACL, DOIs and versioned papers and expires with the source link', () => {
  assert.equal(knownFind({ name: 'MARBLE (Spatial)', arxiv: '2506.22992v2' }), 'marble-spatial');
  assert.equal(knownFind({ name: 'A paper title', arxiv: '2205.01381' }), 'kompetencer');
  assert.equal(knownFind({ name: 'A paper title', arxiv: '2406.06918' }), 'humanevo');
  const other = 'https://neurips.cc/virtual/2026/poster/123456';
  assert.equal(paperLocation('jarvis-bench-personal', other).manuscript, other);
});

test('a launch of a cataloged benchmark under a variant of its maker\'s name, or linking its site, is known', () => {
  // Grok called DeepFinance's maker "Julius AI"; the record says Julius Research (2026-11-06)
  assert.equal(knownFind({ name: 'DeepFinance', introduced: true, org: 'Julius AI' }), 'deepfinance');
  assert.equal(knownFind({ name: 'DeepFinance', introduced: true, org: 'Someone Else', url: 'https://www.juliusresearch.ai/blog/deep-finance' }), 'deepfinance');
  assert.equal(knownFind({ name: 'DeepFinance', introduced: true, org: 'Someone Else' }), undefined);
});

test('an abstract that introduces a Bench-style name with no benchmark word after it passes Stage A', () => {
  // Hugging Face Daily Papers of 2026-11-24, both dropped at 4 points before this rule
  const rui =
    'To systematically study its impact, we introduce RUIBench, comprising 30 manipulation tasks across five suites spanning world knowledge, in-context learning, discovery, dynamic interaction, and contact-rich manipulation. We further develop RUIKit, a unified framework that crosses six action abstractions with two interaction forms.';
  assert.equal(introBench(rui), 'RUIBench');
  assert.ok(stageA('RUIBench: What Makes a Good Robot-Use Interface?', rui, true) >= 5);
  const hive =
    'Bimanual policies instead read dense patch tokens from cameras on the robot. We introduce HIVE-Bench: one shared flow-matching policy reads 20 encoders from seven families on 24 egocentric bimanual tasks, across adaptation, task sharing, and sweeps of data, model size, and layer.';
  assert.equal(introBench(hive), 'HIVE-Bench');
  assert.ok(stageA('HIVE-Bench: Evaluating Patch-Level Visual Representations for Egocentric Robot Manipulation', hive, true) >= 5);
  // a method paper that introduces its benchmark second is named by the benchmark (2611.22275)
  const heave = 'We introduce Heave-Ho, a decentralized framework. To benchmark these capabilities, we introduce HH-Bench, comprising 12 tasks.';
  assert.equal(paperName('Heave-Ho: Decentralized Long-Horizon Multi-Humanoid Collaboration', heave), 'HH-Bench');
});

test('an abstract that introduces a model, a training Gym, or results on a known benchmark stays under 5', () => {
  const model = 'We introduce FooNet, a model that outperforms prior methods on long-context reasoning while using half the memory. Code is available.';
  assert.equal(introBench(model), undefined);
  assert.ok(stageA('FooNet: Efficient Long-Context Reasoning', model, true) < 5);
  // 2611.23946 trains GUI agents in a pruned environment
  const gym = 'Following these findings, we build MobileGym-Lite, which keeps reward and data coverage complete and prunes unneeded features.';
  assert.equal(introBench(gym), undefined);
  assert.ok(stageA('How Complete Must an Environment Be to Train a Capable GUI Agent?', gym, false) < 5);
  assert.equal(introBench('We present SWE-bench results for twelve agents, and we develop WebArena agents that plan.'), undefined);
});

const cand = (over: Partial<Candidate>): Candidate => ({
  key: 'test',
  name: 'TestBench',
  title: 'TestBench',
  url: 'https://example.com/bench',
  first: '2026-12-03',
  last: '2026-12-03',
  feeds: ['X (via Grok)'],
  curated: [],
  registries: [],
  stageA: 5,
  general: true,
  niche: false,
  score: 0,
  decision: 'watch',
  ...over,
});

test('Stage B promotes benchmark launches with dedicated sites or strong traction past watch', () => {
  // MisalignmentBench (2,753 likes + live research post, no GitHub repo) and Frontier PostTrain (75 likes + site)
  assert.ok(stageB(cand({ name: 'MisalignmentBench', org: 'Antinuous', url: 'https://antinuous.com/research/introducing-misalignmentbench', upvotes: 2753 })) >= 8);
  assert.ok(stageB(cand({ name: 'Frontier PostTrain', org: 'Freesolo', url: 'https://freesolo.co/frontier-posttrain', upvotes: 75 })) >= 8);
  // An X-only post with modest likes and no live site/repo stays on watch
  assert.ok(stageB(cand({ name: 'Inference Arena', url: 'https://x.com/my_cat_can_code/status/2128203717522641218', upvotes: 38 })) < 8);
  // Generic /content/ marketing articles without traction stay on watch even from a known org
  assert.ok(stageB(cand({ name: 'AI Evaluation Framework', org: 'Vals AI', url: 'https://www.vals.ai/content/ai-evaluation-framework', feeds: ['Vals AI site'] })) < 8);
  // Benchmarks hosted on eval platforms (Kaggle Benchmarks, Harbor, Prime Intellect, Tinker, HF Spaces) earn the platform bonus
  assert.ok(stageB(cand({ name: 'KaggleEval', url: 'https://www.kaggle.com/benchmarks/org/eval', upvotes: 0 })) >= 9);
  assert.ok(stageB(cand({ name: 'HarborEval', url: 'https://hub.harborframework.com/datasets/org/eval', upvotes: 0 })) >= 9);
  assert.ok(stageB(cand({ name: 'TinkerEval', url: 'https://thinkingmachines.ai/tinker/evals/foo', upvotes: 0 })) >= 9);
  assert.ok(stageB(cand({ name: 'PrimeEval', url: 'https://app.primeintellect.ai/dashboard/environments/org/eval', upvotes: 0 })) >= 9);
});

test('a reviewed LightEval file only clears the matching registry entry', () => {
  const url = 'https://github.com/huggingface/lighteval/blob/main/src/lighteval/tasks/tasks/arithmetic.py';
  const entry = { name: 'Arithmetic', url };
  assert.match(knownFind(entry) ?? '', /^left-out:/);
  assert.equal(knownFind({ name: entry.name }), undefined);
  assert.equal(knownFind({ ...entry, url: url.replace('/tasks/tasks/', '/tasks/multilingual/tasks/') }), undefined);
  assert.equal(knownFind({ ...entry, name: 'Arithmetic 2027' }), undefined);
  assert.equal(knownFind({ ...entry, arxiv: '2612.99999', introduced: true }), undefined);
  assert.equal(knownFind({ ...entry, feeds: ['arXiv'] }), undefined);
  assert.equal(knownFind({ ...entry, curated: [{ source: 'Collection', url }] }), undefined);
  assert.equal(knownFind({ ...entry, registries: [{ source: 'Other registry', url }] }), undefined);
});

test('reviewed links distinguish Scale and peer review from their namesakes on ingestion and recheck', () => {
  const scale = { name: 'PSI Bench', org: 'Scale Labs', url: 'https://labs.scale.com/leaderboard/psi-bench' };
  const review = {
    name: 'ReviewBench', title: 'ReviewGrounder: Improving Review Substantiveness with Rubric-Guided, Tool-Integrated Agents',
    url: 'https://aclanthology.org/2026.acl-long.1477/', repo: 'https://github.com/EigenTom/ReviewGrounder',
  };
  // LangChain's ReviewBench has a launch post and no paper or repository. A paper with the name that no one
  // has reviewed can be its paper, so it counts as that record by name, as with GDPx above.
  for (const [lead, feed, twin, target, unreviewed] of [
    [scale, 'X (via Grok)', 'psi-bench', 'psi-bench-scale', undefined],
    [review, 'ACL 2026', 'reviewbench-github', 'reviewbench-peer-review', 'reviewbench-langchain'],
  ] as const) {
    assert.equal(knownFind({ ...lead, introduced: true }), target);
    assert.equal(knownFind({ ...lead, introduced: true }, { feed: 'Other' }), unreviewed);
    assert.equal(knownFind({ ...lead, introduced: true }, { curated: { source: 'Other', url: lead.url } }), unreviewed);
    assert.equal(knownFind({ ...lead, feeds: [feed], sameNameAs: twin }), target);
    assert.equal(knownFind({ ...lead, feeds: [feed], introduced: true }), target);
    assert.equal(knownFind({ ...lead, introduced: true, url: lead.url + '?edition=2' }), unreviewed);
    assert.equal(knownFind({ ...lead, introduced: true, arxiv: '2701.99999' }), unreviewed);
  }
  const launch = 'Scale Labs introduced PSI Bench, a benchmark of always-on personal AI assistants over days to weeks of simulated life';
  assert.equal(knownFind({ ...scale, introduced: true, title: launch + ', where GPT-6.3 Astra passed 51.8% of tasks' }), 'psi-bench-scale');
  assert.equal(knownFind({ ...scale, introduced: true, title: launch + ', where a second edition starts' }), undefined);
  assert.equal(knownFind({ ...scale, introduced: true, title: launch + ' (version 2)' }), undefined);
  assert.equal(knownFind({ ...scale, introduced: true, org: 'Another lab' }), undefined);
  assert.equal(knownFind({ name: 'PSI Bench', arxiv: '2604.25840' }), 'psi-bench');
  assert.equal(knownFind({ name: 'PSI Bench', introduced: true, org: 'Scale Labs' }), undefined);
  assert.equal(knownFind({ name: 'TPI-Train', url: 'https://aclanthology.org/2026.acl-long.1902/' }), undefined);
});

test('a reviewed paper title requires one exact primary link and no conflicting evidence', () => {
  const url = 'https://aclanthology.org/2026.emnlp-main.1844/';
  const title = 'Benchmarking Language Models for Statistical Problem Formulation';
  const c = { name: title, title, url };
  const b = { id: 'statformbench', name: 'StatFormBench', links: { paper: url }, evidence: [url] };
  const find = reviewedLinkLookup([b], []);
  assert.equal(knownFind(c), b.id);
  assert.equal(find(c), b.id);
  for (const extra of [
    { name: 'Another evaluation' }, { title: title + ' II' }, { url: url + '#split' }, { org: 'Another lab' },
    { repo: 'https://github.com/example/other' }, { site: 'https://example.org' }, { arxiv: '2701.99999' },
    { feeds: ['EMNLP 2026', 'Other'] }, { curated: [{}] }, { registries: [{}] }, { sameNameAs: b.id },
  ]) assert.equal(find({ ...c, ...extra }), undefined);
  assert.equal(reviewedLinkLookup([b, { ...b, id: 'other' }], [])(c), undefined);
  assert.equal(reviewedLinkLookup([b, { ...b, id: 'other', links: {} }], [])(c), undefined);
  assert.equal(reviewedLinkLookup([b], [{ url }])(c), undefined);
  for (const changed of [{ links: {} }, { id: 'other' }, { version: '2' }, { successor: 'next' }])
    assert.equal(reviewedLinkLookup([{ ...b, ...changed }], [])(c), undefined);
});

test('a repeat AINews read corrects its own citation but preserves a separate source', t => {
  const key = 'examplecitationsbench';
  const lead = { key, title: 'ExampleCitationsBench', name: 'ExampleCitationsBench', url: 'https://x.com/wrong/status/1' };
  const source = { curated: { source: 'AINews', url: 'https://news.example.org/issue' } };
  const reader = makeReader('example', new AbortController().signal);
  assert.equal(byKey.has(key), false);
  t.after(() => {
    reader.close(false);
    const c = byKey.get(key);
    if (c) touched.delete(c);
    byKey.delete(key);
  });
  reader.add(lead, source);
  const corrected = { ...lead, url: 'https://x.com/maker/status/2' };
  reader.add(corrected, source);
  assert.equal(byKey.get(key)?.url, corrected.url);
  reader.add(lead, { feed: 'Feed' });
  reader.add(lead, source);
  assert.equal(byKey.get(key)?.url, corrected.url);
});

test('a curated listing adds evidence without replacing a confirmed Space owner', t => {
  const key = 'examplemirrorcheck';
  const reader = makeReader('example', new AbortController().signal);
  const lead = { key, name: 'ExampleMirrorCheck', title: 'ExampleMirrorCheck', url: 'https://huggingface.co/spaces/Owner/example', org: 'Owner' };
  assert(!byKey.has(key));
  t.after(() => {
    const saved = byKey.get(key);
    if (saved) touched.delete(saved);
    byKey.delete(key);
    reader.close(false);
  });
  reader.add(lead, { feed: 'Hugging Face Spaces' });
  const curated = { source: 'Mirror', url: 'https://mirror.example.org/entry' };
  reader.add({ ...lead, url: curated.url, org: 'Mirror' }, { curated });
  assert.equal(byKey.get(key)?.org, lead.org);
  assert.deepEqual(byKey.get(key)?.curated, [curated]);
  reader.add({ ...lead, org: 'Updated maker' }, { feed: 'Hugging Face Spaces' });
  assert.equal(byKey.get(key)?.org, 'Updated maker');
  // An owner that does not match the Space URL has no such protection.
  reader.add({ ...lead, url: curated.url, org: 'Mirror' }, { curated });
  assert.equal(byKey.get(key)?.org, 'Mirror');
});

test('the short Slides label resolves only for the reviewed Tencent page', () => {
  const url = 'https://workbuddybench.com/en-US/deskeval-slides.html';
  const feed = 'Tencent site';
  const lead = { url, name: 'Slides', title: 'Slides', org: 'Tencent' };
  assert.equal(knownFind(lead, { feed }), 'deskeval-slides');
  assert.equal(knownFind({ ...lead, feeds: [feed] }), 'deskeval-slides');
  for (const extra of [
    { title: 'Slides v2' }, { name: 'Slides v2' }, { url: url + '?version=2' }, { org: 'Other' },
    { repo: 'https://github.com/other/slides' }, { dataset: 'other' }, { sameNameAs: 'deskeval-slides' },
    { feeds: [feed, 'Other'] }, { feeds: [] }, { registries: [{ source: 'Other', url }] },
  ]) assert.equal(knownFind({ ...lead, feeds: [feed], ...extra }), undefined);
  assert.equal(knownFind(lead, { feed: 'Other' }), undefined);
  assert.equal(knownFind(lead), undefined);
});

test('only the reviewed Harbor edition resolves the saved Rapidbench v0 abbreviation', () => {
  const url = 'https://hub.harborframework.com/datasets/rapidflare/rapidbench';
  const registry = { url, source: 'Harbor Hub' };
  const title = "Rapidbench v0.0.5: 116 technical product queries about NVIDIA's Physical AI ecosystem (Jetson, IGX and partner hardware) for evaluating AI agents. Each task has";
  const lead = { url, name: 'Rapidbench v0.0.5', title, repo: url, org: 'rapidflare' };
  const saved = { ...lead, name: 'Rapidbench v0', registries: [registry] };
  assert.equal(knownFind(lead, { registry }), 'rapidbench');
  assert.equal(knownFind(saved), 'rapidbench');
  assert.equal(knownFind({ ...lead, name: saved.name }, { registry }), undefined);
  assert.equal(knownFind(lead, { registry: { ...registry, source: 'Other' } }), undefined);
  for (const extra of [
    { name: 'Rapidbench v0.0.6', title: title.replace('0.0.5', '0.0.6') }, { title: title.replace('116', '117') },
    { title: 'Rapidbench v0' }, { org: 'other' }, { repo: 'other' }, { sameNameAs: 'rapidbench' },
    { registries: [registry, registry] }, { registries: [{ ...registry, url: 'other' }] },
    { feeds: ['Other'] }, { curated: [registry] }, { site: 'other' }, { arxiv: '2701.99999' },
  ]) assert.equal(knownFind({ ...saved, ...extra }), undefined);
});

test('a paper key must not replace the paper or repository of a namesake', t => {
  const reader = makeReader('papers', new AbortController().signal);
  const first = { name: 'Example-AIR', key: 'exampleair', title: 'Retrieval',
    url: 'https://aclanthology.org/2025.acl-long.99999/', repo: 'https://github.com/example/search' };
  const peer = { name: 'ExampleAIR', key: '9912.98765', title: 'Peer review', arxiv: '9912.98765',
    url: 'https://huggingface.co/papers/9912.98765', repo: 'https://github.com/example/review' };
  const other = { ...peer, key: '9912.98766', arxiv: '9912.98766', url: 'https://arxiv.org/abs/9912.98766' };
  for (const c of [first, peer, other]) assert(!byKey.has(c.key));
  t.after(() => {
    for (const c of [first, peer, other]) {
      const row = byKey.get(c.key);
      if (row) touched.delete(row);
      byKey.delete(c.key);
    }
    reader.close(false);
  });
  reader.add(first, { feed: 'ACL' });
  const saved = structuredClone(byKey.get(first.key));
  reader.add(peer, { feed: 'hf' });
  reader.add(other, { feed: 'arxiv' });
  reader.add({ ...peer, url: 'https://arxiv.org/abs/9912.98765v2', arxiv: '9912.98765v2',
    repo: 'https://github.com/EXAMPLE/review.git' }, { feed: 'arxiv' });
  assert.deepEqual(byKey.get(first.key), saved);
  assert.deepEqual(byKey.get(peer.key)?.feeds, ['hf', 'arxiv']);
  assert.deepEqual(byKey.get(other.key)?.feeds, ['arxiv']);
  assert.equal(byKey.get(peer.key)?.url, peer.url);
  assert.equal(byKey.get(other.key)?.url, other.url);
});

test('a reused name key preserves both publishers, their evidence and any ambiguous mention', t => {
  const reader = makeReader('sites', new AbortController().signal);
  const key = 'exampletastebench';
  const visual = { key, name: 'ExampleTasteBench', title: 'Web design', org: 'Design Lab',
    url: 'https://design.example.org/bench', introduced: true, stageA: 5 };
  const ads = { ...visual, name: 'Example TASTE BENCH', title: 'Advertising', org: 'Example Ads',
    url: 'https://ads.example.org/benchmark', stageA: 6 };
  const mention = { key, name: visual.name, title: 'Roundup', url: 'https://news.example.org/issue' };
  const rows = () => [...byKey.values()].filter(c => c.key === key || c.key.startsWith(key + ':'));
  assert.equal(rows().length, 0);
  t.after(() => {
    reader.close(false);
    for (const c of rows()) {
      touched.delete(c);
      byKey.delete(c.key);
    }
  });
  reader.add(visual, { feed: 'Design' });
  const first = structuredClone(byKey.get(key));
  reader.add(ads, { feed: 'Ads' });
  assert.deepEqual(byKey.get(key), first);
  reader.add(ads, { feed: 'Ads update' });
  reader.add(visual, { feed: 'Design' });
  reader.add(mention, { feed: 'Unattributed' });
  reader.add(mention, { feed: 'Unattributed' });
  assert.equal(rows().length, 3);
  assert.deepEqual(rows().map(c => [c.url, c.org, c.feeds]), [
    [visual.url, visual.org, ['Design']], [ads.url, ads.org, ['Ads', 'Ads update']],
    [mention.url, undefined, ['Unattributed']],
  ]);
  assert.equal(new Set(rows().map(c => c.key)).size, 3);
  for (const c of rows()) assert.equal(byKey.get(c.key), c);
});

test('two proceedings papers stay separate when no repository is available', t => {
  const reader = makeReader('proceedings', new AbortController().signal);
  const key = 'exampleproceedingsbench';
  const paper = { key, name: 'Example Proceedings Bench', title: 'A study', url: 'https://aclanthology.org/2025.acl-long.88888/' };
  const next = { ...paper, title: 'Another study', url: 'https://aclanthology.org/2026.acl-long.88888/' };
  assert(!byKey.has(key) && !byKey.has(key + ':2'));
  t.after(() => {
    reader.close(false);
    for (const id of [key, key + ':2']) {
      const c = byKey.get(id);
      if (c) touched.delete(c);
      byKey.delete(id);
    }
  });
  reader.add(paper, { feed: 'ACL 2025' });
  reader.add(next, { feed: 'ACL 2026' });
  reader.add({ ...next, url: next.url.slice(0, -1) + '.pdf' }, { feed: 'Proceedings' });
  assert.deepEqual(byKey.get(key)?.feeds, ['ACL 2025']);
  assert.deepEqual(byKey.get(key + ':2')?.feeds, ['ACL 2026', 'Proceedings']);
});
