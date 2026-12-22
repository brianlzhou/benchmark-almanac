// Tests for reading registries and hubs: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Candidate, Find, Reader } from './core.ts';
import { epochNames, epochFragment, hubName, resultsModels, parseHfSpaces, parseEuroEvalConfig, parseHfCollections, awesomeAiBenchmarks, parseAwesomeBenchmarkLinks } from './registries.ts';

test('Epoch uses the benchmark column, keeping distinct settings after a quoted comma', () => {
  const csv = '\uFEFFsource,benchmark,other\r\n' +
    'a,"SpireClimb (game 1, cold baseline)",0\r\nb,"SpireClimb (game 1, marathon)",1\r\n' +
    'c,"Some ""quoted"" test","two\nlines"\r\nd,Simple,1\r\ne,Simple,2\r\n';
  assert.deepEqual(epochNames(csv), ['SpireClimb (game 1, cold baseline)', 'SpireClimb (game 1, marathon)', 'Some "quoted" test', 'Simple']);
  assert.throws(() => epochNames('benchmark,source\n,a'));
  assert.throws(() => epochNames('name,source\nExample,a'));
  assert.throws(() => epochNames('benchmark,source\n'));
});

test('only an Epoch-only fragment with a recovered full label can leave the queue', () => {
  const name = '"SpireClimb (game 1';
  const url = 'https://epoch.ai/benchmarks';
  const c: Candidate = { key: 'spireclimbgame1', name, title: name, url, first: '2026-12-21', last: '2026-12-21',
    feeds: [], curated: [], registries: [{ source: 'Epoch AI', url }], stageA: 5, general: true, niche: false, score: 13, decision: 'catalog' };
  const current = ['SpireClimb (game 1, cold baseline)'];
  assert.equal(epochFragment(c, current), true);
  assert.equal(epochFragment(c, [name]), false);
  assert.equal(epochFragment(c, ['SpireClimb (game 10, cold baseline)']), false);
  for (const patch of [{ name: name.slice(1) }, { feeds: ['arXiv'] }, { site: 'https://a.org' }, { title: 'Different' },
    { registries: [] }, { url: 'https://b.org' }, { curated: [{ source: 'AINews', url }] }])
    assert.equal(epochFragment({ ...c, ...patch }, current), false);
});

test('a dataset card whose results table names current models from two labs', () => {
  // ShadowBench's card, 2026-11-05
  const card = ['| Model | Max |', '| --- | ---: |', '| Claude Opus 5.5 | 48.8 |', '| GPT-6.1 Terra | 46.4 |', '| Claude Haiku 5.5 | 41.3 |'].join('\n');
  assert.deepEqual(resultsModels(card), { models: 3, labs: 2 });
});

test('models named outside a table do not count', () => {
  assert.deepEqual(resultsModels('We generated the questions with Claude Opus 5.5 and GPT-6.1 Terra.'), { models: 0, labs: 0 });
});

test('parseHfSpaces filters aggregators and low-like spaces, keeps known orgs, and normalizes names', () => {
  const parsed = parseHfSpaces([
    { id: 'TabBioMed/leaderboard', likes: 19, createdAt: '2026-11-05T00:00:00Z' },
    { id: 'muset-ai/DeepResearch-Bench-Leaderboard', likes: 52, createdAt: '2026-03-25T00:00:00Z' },
    { id: 'allenai/new-eval-leaderboard', likes: 4, createdAt: '2026-12-02T00:00:00Z' },
    { id: 'randomuser/tiny-leaderboard', likes: 3, createdAt: '2026-12-02T00:00:00Z' },
    { id: 'ArtificialAnalysis/llm-leaderboard', likes: 500, createdAt: '2026-01-01T00:00:00Z' },
    { id: 'HuggingFaceH4/open_llm_leaderboard', likes: 9000, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'lmarena-ai/chatbot-arena-leaderboard', likes: 4000, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'VIDraft/global-llm-leaderboard', likes: 53, createdAt: '2026-09-02T00:00:00Z' },
  ]);
  assert.deepEqual(
    parsed.map((s) => [s.id, s.name]),
    [
      ['TabBioMed/leaderboard', 'TabBioMed'],
      ['muset-ai/DeepResearch-Bench-Leaderboard', 'DeepResearch-Bench'],
      ['allenai/new-eval-leaderboard', 'new-eval'],
    ],
  );
});

test('copied general Spaces stay out without dropping specialized leaderboards', () => {
  const ids = ['gsaivinay/open_llm_leaderboard', 'huggingface-projects/Leaderboard-Restart', 'Icelandic-LLM/Icelandic_LLM_Leaderboard'];
  assert.deepEqual(parseHfSpaces(ids.map((id) => ({ id, likes: 100 }))).map((s) => s.id), [ids[2]]);
});

test('parseEuroEvalConfig extracts dataset id, pretty name, and HF dataset id', () => {
  const py = `
SCALA_DA_CONFIG = DatasetConfig(
    name="scala-da",
    pretty_name="ScaLA-da",
    huggingface_id="EuroEval/scala-da",
)
`;
  assert.deepEqual(parseEuroEvalConfig(py), [{ id: 'scala-da', name: 'ScaLA-da', hfId: 'EuroEval/scala-da' }]);
});

test('parseHfCollections keeps dataset and space entries while skipping aggregators', () => {
  const parsed = parseHfCollections([
    {
      title: 'Top Benchmarks',
      items: [
        { id: 'allenai/WildBench', type: 'dataset', likes: 90 },
        { id: 'ArtificialAnalysis/index', type: 'space', likes: 500 },
        { id: 'openai/gpt-oss', type: 'model', likes: 1000 },
      ],
    },
  ]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].name, 'WildBench');
});

test('parseAwesomeBenchmarkLinks extracts benchmark links and skips badges and AA', () => {
  const md = '- [AgentBench](https://github.com/THUDM/AgentBench) ([Paper](https://arxiv.org/abs/2308.03688)) - [AA](https://artificialanalysis.ai/evaluations)';
  assert.deepEqual(parseAwesomeBenchmarkLinks(md), [{ name: 'AgentBench', url: 'https://github.com/THUDM/AgentBench' }]);
});

test('current EuroEval source slugs identify datasets, while arbitrary URLs stay out of Hub links', () => {
  const config = (source: string) => `WIC_NL_CONFIG = DatasetConfig(
    name="wic-nl",
    pretty_name="WiC-NL",
    source="${source}",
    task=WIC,
)`;
  assert.equal(parseEuroEvalConfig(config('EuroEval/wic-nl-mini'))[0].hfId, 'EuroEval/wic-nl-mini');
  for (const value of ['https://example.org/file', '../escape', 'local.py', 'org/name/path'])
    assert.equal(parseEuroEvalConfig(config(value))[0].hfId, undefined);
});

test('bold benchmark entries retain the paper, public leaderboard and repository together', () => {
  const md = [
    '- **Total Benchmarks**: 2',
    '- **ExampleBench** - Compares readers',
    '  - Website: https://example.org/',
    '  - Paper: https://arxiv.org/abs/2403.07974',
    '  - Code: https://github.com/example/project/tree/main/tool',
    '  - Leaderboard: https://example.org/results',
    '  - Year: 2024',
    '- **AnotherBench** - Other settings',
    '  - Website: https://x.com/team',
    '  - Dataset: https://huggingface.co/datasets/example/source',
  ].join('\n');
  assert.deepEqual(parseAwesomeBenchmarkLinks(md), [
    { name: 'ExampleBench', url: 'https://arxiv.org/abs/2403.07974', repo: 'https://github.com/example/project', site: 'https://example.org/results' },
    { name: 'AnotherBench', url: 'https://huggingface.co/datasets/example/source' },
  ]);
});

test('benchmark link filters match hostnames and reject malformed links and credentials', () => {
  const input = ['https://research.example.org/index.com', 'https://latex.com/', 'https://x.com/person',
    'https://mobile.twitter.com/person', 'https://name:password@example.org', 'https://?', 'https://img.shields.io/badge'];
  const links = parseAwesomeBenchmarkLinks(input.map((url, i) => '[Eval ' + i + '](' + url + ')').join('\n'));
  assert.deepEqual(links.map(x => x.url), input.slice(0, 2));
});

test('wrapped project links use source identities, even when the same bare repository name occurs twice', () => {
  const urls = [
    'https://github.com/one/Shared',
    'https://huggingface.co/datasets/two/Shared',
    'https://github.com/three/Shared',
    'https://arxiv.org/abs/2510.02190',
    'https://github.com/four/Other',
  ];
  const labels = ['project page', 'dataset', 'project page', 'paper', 'project page'];
  const md = urls.map((url, i) => '[[' + labels[i] + '](' + url + ')]').join('\n');
  const links = parseAwesomeBenchmarkLinks(md + '\n' + md);
  assert.deepEqual(links.map(x => x.url), urls);
  assert.deepEqual(links.map(x => x.name), [
    'GitHub one/Shared', 'Hugging Face datasets/two/Shared', 'GitHub three/Shared', 'arXiv 2510.02190', 'GitHub four/Other',
  ]);
});

test('wrapped links keep real names and apply the usual link restrictions', () => {
  const input = [
    '[[FirstBench](https://github.com/one/first)]',
    '[[project page](https://github.com.example.org/one/first)]',
    '[[paper](https://arxiv.org/abs/2612.no-paper)]',
    '[[paper](https://arxiv.org/abs/2612.12345-title)]',
    '[[project page](https://x.com/project)]',
    '[dataset](https://huggingface.co/datasets/two/first)',
  ];
  assert.deepEqual(parseAwesomeBenchmarkLinks(input.join('\n')), [{ name: 'FirstBench', url: 'https://github.com/one/first' }]);
});

test('the dated list keeps one full title with just its own links and preserves URL history', () => {
  const paper = 'https://aclanthology.org/2025.test.1/';
  const repo = 'https://github.com/example/one';
  const dataset = 'https://huggingface.co/datasets/example/one';
  const other = 'https://github.com/second/one';
  const site = 'https://second.github.io/one/';
  const lines = [
    '- [2025/06] ***First*: Round one.** *Authors.* [[paper](' + paper + ')] [[project page](' + repo + ')] [[dataset](' + dataset + ')]',
    '- [2025/07] **First: Round two.** *Authors.* [[project page](' + other + ')] [[website](' + site + ')]',
  ];
  assert.deepEqual(parseAwesomeBenchmarkLinks([...lines, ...lines].join('\n')), [
    { name: 'First: Round one', url: paper, repo, dataset, refs: [paper, repo, dataset] },
    { name: 'First: Round two', url: other, repo: other, site, refs: [other, site] },
  ]);
});

test('the list filters paused and private URLs before associating links', () => {
  const repo = 'https://github.com/demo/example';
  for (const bad of [
    'https://localhost/page', 'http://127.0.0.1/path', 'https://site.local/xyz', 'https://name@demo.org/',
    'https://blog.x.com./post', 'https://t.co/abc', 'https://www.cekura.ai/page', 'https://voicearena.com/',
  ]) {
    assert.deepEqual(parseAwesomeBenchmarkLinks(
      '- [2025/01] **Safe name.** [[website](' + bad + ')] [[code](' + repo + ')]\n[Sample Bench](' + bad + ')',
    ), [{ name: 'Safe name', url: repo, repo, refs: [repo] }]);
  }
  assert.deepEqual(parseAwesomeBenchmarkLinks('- [2025/01] **Bad paper** [[paper](https://arxiv.org/abs/2612.not-a-paper)]'), []);
});

test('an existing paper gains a website once without dropping the old URL history', async () => {
  const paper = 'https://arxiv.org/abs/2501.12400', repo = 'https://github.com/demo/first', site = 'https://first.example.org/';
  const prefix = 'zhangxjohn/LLM-Agent-Benchmark-List:';
  const old = new Set([prefix + paper, prefix + repo]);
  const added: Find[] = [];
  const reader = {
    async text(url: string) {
      if (!url.includes('zhangxjohn/')) return '[ExampleBench](https://github.com/other/example)';
      return '- [2025/01] **First: A comparison.** [[paper](' + paper + ')] [[project page](' + repo + ')] [[website](' + site + ')]';
    },
    read() {},
    async fresh(_name: string, ids: string[]) { return ids.filter(k => k.startsWith(prefix) && !old.has(k)); },
    remember(_name: string, ids: string[]) {
      assert.deepEqual(ids.filter(k => k.startsWith(prefix)), [prefix + paper, prefix + repo, prefix + site]);
      for (const id of ids) old.add(id);
    },
    add(c: Find) { added.push(c); },
  } as unknown as Reader;
  await awesomeAiBenchmarks(reader);
  await awesomeAiBenchmarks(reader);
  assert.equal(added.length, 1);
  assert.deepEqual([added[0].key, added[0].url, added[0].repo, added[0].site], ['2501.12400', paper, repo, site]);
});

test('hub task names retain dotted editions before the end of a sentence', () => {
  assert.equal(hubName('rapidbench', 'Rapidbench v0.0.5: 116 technical product queries.'), 'Rapidbench v0.0.5');
  assert.equal(hubName('rapidbench', 'Rapidbench v0.0.6. New questions.'), 'Rapidbench v0.0.6');
  assert.equal(hubName('rapidbench', 'Rapidbench. First public release.'), 'Rapidbench');
  assert.equal(hubName('agent-bench', 'Agent Bench 1.5 (with fixes)'), 'Agent Bench 1.5');
  assert.equal(hubName('extractbench-pro', 'ExtractBench Pro: 100 synthetic files'), 'ExtractBench Pro');
});
