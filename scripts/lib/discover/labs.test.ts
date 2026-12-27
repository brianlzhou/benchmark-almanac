// Tests for reading benchmark names from model cards: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardNames } from './labs.ts';

test('a card cell with a capability label and a benchmark name gives only the name', () => {
  // the Qwen3.8 cards of 2026-11-07 put "Agentic coding" above "SWE-bench Pro" in one cell
  const card =
    '<tr><td class="benchmark-cell"><div class="benchmark-capability" style="font-weight:600">Agentic coding</div><div class="benchmark-name" style="font-size:11px">SWE-bench Pro</div></td><td>62.5</td></tr>';
  assert.deepEqual(cardNames(card), ['SWE-bench Pro']);
});

test('the tables under a training heading are not evaluations', () => {
  // the Nemotron 3.5 Bolt card of 2026-11-07 lists its RL environments under "### Training"
  const card = [
    '## Benchmarks',
    '| Benchmark | Score |',
    '| SWE-bench Verified | 80.1 |',
    '## Training, Testing, and Evaluation Datasets',
    '### Training',
    '#### Post-Training',
    '| ARC-AGI Gym Environment | Text | Undisclosed |',
    '| [SWE-Gym](https://huggingface.co/datasets/SWE-Gym/SWE-Gym) | 10/2/2025 |',
    '## Evaluation Datasets',
    '| LiveCodeBench | Text |',
  ].join('\n');
  assert.deepEqual(cardNames(card).filter((n) => !/^(Benchmark|Score|Text)$/.test(n)), ['SWE-bench Verified', 'LiveCodeBench']);
});

test('a metric after a known name gives the name', () => {
  assert.deepEqual(cardNames('| Claw-Eval Avg | 61.0 |\n| SkillsBench Avg5 | 40.2 |'), ['Claw-Eval', 'SkillsBench']);
});

test('a model card can list several benchmarks in one cell, including short catalog names', () => {
  // Uni-Merge lists the tests for each specialist together.
  const card = [
    '| LiveCodeBench, GPQA, MMStar, MMMU | 62.5 |',
    '| IFEval, BFCL-v3, HaluEval |',
    '| TVGBench-Halo, TVGBench-Positive |',
    '| HumanEval+, LiveCodeBench |',
  ].join('\n');
  assert.deepEqual(cardNames(card), [
    'LiveCodeBench', 'GPQA', 'MMStar', 'MMMU', 'IFEval', 'BFCL-v3', 'HaluEval',
    'TVGBench-Halo', 'TVGBench-Positive', 'HumanEval+',
  ]);
});

test('a longer list retains the plus sign and names without benchmark keywords', () => {
  assert.deepEqual(cardNames('| ScreenSpot-Pro, SecEval, CTI-MCQ, LiveCodeBench, HumanEval+ |'), [
    'ScreenSpot-Pro', 'SecEval', 'CTI-MCQ', 'LiveCodeBench', 'HumanEval+',
  ]);
});

test('a list can contain new names, footnotes and settings with commas', () => {
  const card = '<td>BigBench Extra Hard (pass@1, no tools), <b>OrbitBench</b>†, Solar Beam Eval</td>';
  assert.deepEqual(cardNames(card), ['BigBench Extra Hard', 'OrbitBench', 'Solar Beam Eval']);
  assert.deepEqual(cardNames('| **OrbitBench** [English, 5-shot], GPQA |'), ['OrbitBench', 'GPQA']);
});

test('preserve unsplit names, dates, qualifiers and scores that contain commas', () => {
  const card = [
    '| BigBench Extra Hard (pass@1, no tools) | 1,500 |',
    '| PineBench, June 2026 | 3,000 |',
    '| OrbitBench, v2 | 57.3 |',
    '| FrontierBench, results pending | 0 |',
    '| FrostBench, 1,000 examples |',
  ].join('\n');
  assert.deepEqual(cardNames(card), [
    'BigBench Extra Hard', 'PineBench, June 2026', 'OrbitBench, v2', 'FrontierBench, results pending', 'FrostBench, 1,000 examples',
  ]);
});

test('only evaluation tables contribute lists and acronyms stay with their own name', () => {
  const card = [
    '## Training', '| HiddenBench, FakeEval |', '## Evaluation',
    '| Massive Text Embedding Benchmark (MTEB), GPQA |',
    '| IFEval, BFCL-v3 |',
  ].join('\n');
  assert.deepEqual(cardNames(card), ['MTEB', 'GPQA', 'IFEval', 'BFCL-v3']);
});
