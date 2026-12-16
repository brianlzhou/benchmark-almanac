// Tests for audit detection: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditSignal, benchmarksIn } from './audits.ts';

test('known audits read as audits', () => {
  const mmlu = auditSignal(
    'Are We Done with MMLU?',
    'Maybe not. We identify and analyse errors in the popular Massive Multitask Language Understanding (MMLU) benchmark. For example, we find that 57% of the analysed questions in the Virology subset contain errors. We introduce MMLU-Redux, a subset of 5,700 manually re-annotated questions.',
  );
  assert.ok(mmlu.score >= 4);
  assert.ok(mmlu.problems.includes('wrong-labels'));
  const gsm = auditSignal(
    'A Careful Examination of Large Language Model Performance on Grade School Arithmetic',
    'There is growing concern that some of this performance actually reflects dataset contamination. We commission Grade School Math 1000 (GSM1k) to mirror GSM8k and find accuracy drops of up to 8%.',
  );
  assert.ok(gsm.score >= 4);
  assert.ok(gsm.problems.includes('contamination'));
});

test('company write-ups read as audits from their title, summary line and opening', () => {
  // NeoSigma on CoworkerBench, 2026-12-10
  const neosigma = auditSignal(
    "Where Mercor's CoworkerBench Rewards the Wrong Model Behavior",
    "A high benchmark score may not always carry over to production. NeoSigma's Eval QA found 11 flawed and 32 reward-hackable tasks in Mercor's CoworkerBench. We ran a similar audit on all 100 CoworkerBench tasks. We found 11 tasks where the grader rewards or penalizes the wrong behavior, and 32 where a model can cheat to crack the reward.",
  );
  assert.ok(neosigma.score >= 4);
  assert.ok(neosigma.problems.includes('reward-hacking') && neosigma.problems.includes('broken-grader'));
  // Tokenless on Terminal-Bench 4.0, DeepSWE 1.1 and BFCL v4, 2026-09-30
  const tokenless = 'Across Terminal-Bench 4.0, DeepSWE 1.1, and BFCL v4, our agent swarm found 110 reward hacks and grading bugs.';
  assert.ok(auditSignal('We found 110 reward hacks and grading bugs in Terminal-Bench, DeepSWE, and BFCL', tokenless).score >= 4);
  assert.deepEqual(benchmarksIn(tokenless).filter((id) => id !== 'terminal-bench').sort(), ['bfcl-v4', 'deepswe', 'terminal-bench-4-0']);
  // Preference Model on Terminal-Bench 4.0, 2026-10-19: the title says nothing, the summary line and opening do
  const preference = auditSignal(
    'Terminal Bench 4 Is Saturated',
    'We audited Terminal Bench 4 and found models cheating their way to full marks and tasks with design issues. In 41 of the 65 tasks we reviewed, models could do honest, correct work and still fail, because the grader checked a rule the instructions never clearly stated. The Prompt Is Ambiguous.',
  );
  assert.ok(preference.score >= 4);
});

test('a launch page and a release note on a watched site are not audits', () => {
  assert.ok(auditSignal('Clash Royale Bench: real-time benchmark for Decision Models', 'Clash Royale Bench evaluates 8 single-pass Decision Models across 56 real-time 20 Hz Clash Royale matches on an equalized 250 ms reaction clock, alongside a live human baseline.').score < 4);
  assert.ok(auditSignal('Terminal-Bench 4.1', 'Updating task verifiers for reward hack resistance and correctness. We improved verifiers for reliability and robustness to reward hacking. We re-graded TB 4.0 with these fixes.').score < 4);
});

test('model audits, rumors and benchmark launches do not', () => {
  assert.ok(auditSignal('A Protocol for Auditing Demographic Bias in System One Decision Models', 'We swap names in prompts from BBQ and CrowS-Pairs.').score < 4);
  assert.ok(auditSignal('DeepSeek-Cyber (unconfirmed)', 'Leaked scores circulated, including about 92% on CyberGym.').score < 4);
  assert.ok(auditSignal('FooBench: a new benchmark', 'We introduce FooBench. Existing benchmarks such as MMLU suffer from contamination.').score < 4);
});

test('the longest cataloged name wins, and names without a benchmark word count', () => {
  assert.deepEqual(benchmarksIn("Xeophon's audit found AutomationBench forcing prose request bodies, and OfficeQA Pro v2's grader rejects valid answers.").sort(), ['automationbench', 'officeqa-pro-v2']);
  assert.ok(benchmarksIn('errors in the MMLU benchmark and in MMLU-Redux').includes('mmlu'));
});

test('audit titles distinguish the NOTA and EDA benchmarks from unrelated phrases', () => {
  assert.deepEqual(benchmarksIn('Sensitivity Is Not a Topic'), []);
  assert.deepEqual(benchmarksIn('Not A Benchmark'), []);
  assert.deepEqual(benchmarksIn('LeakAudit: Auditing ML-for-EDA Benchmarks. We find contamination in EDA.'), []);
  assert.deepEqual(benchmarksIn('Electronic design automation (EDA) has data leakage.'), []);
  assert.deepEqual(benchmarksIn('Electronic design automation and the EDA Benchmark'), []);
  assert.deepEqual(benchmarksIn('We audit the NOTA music notation dataset.'), ['nota-music-notation']);
  assert.deepEqual(benchmarksIn('An audit of Entity Deduction Arena (EDA).'), ['entity-deduction-arena']);
  assert.deepEqual(benchmarksIn('In electronic design automation, we also tried Entity Deduction Arena.'), ['entity-deduction-arena']);
});
