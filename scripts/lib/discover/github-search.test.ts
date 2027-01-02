// Tests for the GitHub search reader: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelsIn, presentsBenchmark, projectSite, repoFind, repoName, type Repo } from './github-search.ts';

const repo = (full_name: string, description: string, more: Partial<Repo> = {}): Repo => ({
  full_name, name: full_name.split('/')[1], owner: { login: full_name.split('/')[0] }, description, homepage: null,
  html_url: `https://github.com/${full_name}`, stargazers_count: 10, created_at: '2026-12-17T00:00:00Z', topics: [], ...more,
});

// the repository that no reader met in December 2026
const deploybench = repo('robotdeploybench/deploybench', 'A benchmark to measure robot productivity on industrial manipulation tasks, evaluating LLMs, VLAs, and WAMs in MuJoCo and Newton', { homepage: 'https://robotdeploybench.org' });
const readme = '# DeployBench\n\nDeployBench measures completion for GPT-6.3 Astra, Gemini 4 Neon, Claude Opus 5.5, Grok 4.7, LingBot VLA v2, MolmoAct2 and GR00T N1.7.';

test('a repository with a website and named models becomes a find with the README spelling of its name', () => {
  assert.ok(presentsBenchmark(deploybench));
  const find = repoFind(deploybench, readme);
  assert.equal(find?.name, 'DeployBench');
  assert.equal(find?.url, 'https://robotdeploybench.org');
  assert.equal(find?.repo, 'https://github.com/robotdeploybench/deploybench');
  assert.equal(find?.stageA, 5);
});

test('a test with no named models counts only when it has a website or paper', () => {
  const milli = repo('milli-project/MILLI', 'MILLI · A Benchmark for Fine-Grained Robotic Manipulation. 63 tasks across Industrial and Everyday.');
  assert.equal(repoFind(milli, '# MILLI'), undefined);
  assert.equal(repoFind({ ...milli, homepage: 'https://milli-project.github.io/' }, '# MILLI')?.name, 'MILLI');
  assert.equal(repoFind(milli, '# MILLI\nPaper: https://arxiv.org/abs/2612.00001')?.arxiv, '2612.00001');
});

test('speed tests, tools, forks and archived repositories do not present a test', () => {
  for (const [name, text] of [
    ['a/llm-bench', 'Tokens per second for local LLMs on an RTX 5090'],
    ['a/eval-kit', 'A toolkit for evaluating AI agents'],
    ['a/fewer', 'Free, local tool for Claude Code: fewer tokens in every benchmark round'],
    ['a/awesome-evals', 'A curated list of LLM benchmarks'],
  ]) assert.ok(!presentsBenchmark(repo(name, text)), name);
  assert.ok(!presentsBenchmark({ ...deploybench, fork: true }));
  assert.ok(!presentsBenchmark({ ...deploybench, archived: true }));
});

test('a repository called only "bench" gives no name', () => {
  assert.equal(repoFind(repo('someone/bench', 'A benchmark for AI agents', { homepage: 'https://example.org' }), 'GPT-6.3 Astra, Gemini 4 Neon, Grok 4.7'), undefined);
});

test('the description gives the name when it opens with it', () => {
  assert.equal(repoName(repo('krafton-ai/AUBG', 'AUBG: a public benchmark where AI agents play a full match')), 'AUBG');
  assert.equal(repoName(repo('YS-IMTech/EmbodiedStudio', 'Official repo for Embodied Studio: Benchmarking Robot-Use Agents')), 'Embodied Studio');
  assert.equal(repoName(repo('sure-scale/open-law-bench', 'OpenLawBench: open legal agent benchmark')), 'OpenLawBench');
});

test('models are counted once, whatever the spelling', () => {
  assert.equal(modelsIn('GPT-6.3 Astra, gpt-6.3 astra, GPT 6.3 Astra, Claude Opus 5.5, Opus 5.5, π0.5').length, 3);
});

test('a link to a shared site is not the project\'s website', () => {
  assert.equal(projectSite({ ...deploybench, homepage: 'https://arxiv.org/abs/2612.00001' }), undefined);
  assert.equal(projectSite({ ...deploybench, homepage: '' }), undefined);
  assert.equal(projectSite(deploybench), 'https://robotdeploybench.org');
});
