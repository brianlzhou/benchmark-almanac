// Tests for reading registries and hubs: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resultsModels, parseHfSpaces, parseEuroEvalConfig, parseHfCollections, parseAwesomeBenchmarkLinks } from './registries.ts';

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
