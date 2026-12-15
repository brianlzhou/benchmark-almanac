// Verifies that inclusion criteria in src/lib/criteria.ts stay in house style and stay aligned with
// .github/ISSUE_TEMPLATE/benchmark.yml checkboxes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './util.ts';
import { CRITERIA, STAYS_OUT } from '../../src/lib/criteria.ts';

const BRITISH =
  /\b(?:(?:behavio|colo|favo|humo|rigo|neighbo|hono|flavo|endeavo)ur\w*|catalogu\w*|licence[sd]?|grey\w*|judgements?|whilst|amongst|learnt|artefacts?|centred|(?:labe|mode|cance|trave|leve|signa|tota|fue)ll(?:ed|ing)|(?:organ|normal|penal|priorit|general|harmon|optim|recogn|summar|special|util|standard|categor|minim|maxim|emphas|real|character|visual|token|final|initial|serial|local|custom|author|memor|formal|stabil|sanit|critic)is(?:e|es|ed|ing|ation|ations))\b/i;

test('criteria copy follows house style (no semicolons, spaced dashes, middle dots or British spelling)', () => {
  const texts = [...CRITERIA.flatMap((c) => [c.t, c.d]), STAYS_OUT];
  for (const text of texts) {
    assert.ok(!/;/.test(text), `Unexpected semicolon in: ${text}`);
    assert.ok(!/\s[—–]\s|\s--\s/.test(text), `Unexpected spaced dash in: ${text}`);
    assert.ok(!/·/.test(text), `Unexpected middle dot in: ${text}`);
    assert.equal(text.match(BRITISH), null, `Unexpected British spelling in: ${text}`);
  }
});

test('benchmark.yml checkboxes stay in exact lockstep with CRITERIA test titles', () => {
  const yml = readFileSync(join(ROOT, '.github/ISSUE_TEMPLATE/benchmark.yml'), 'utf8');
  assert.equal(CRITERIA.length, 4);
  for (const c of CRITERIA) {
    assert.ok(yml.includes(`- label: ${c.t}`), `benchmark.yml missing checkbox label: ${c.t}`);
  }
  assert.ok(!/\s[—–]\s|\s--\s/.test(yml), 'benchmark.yml contains a spaced dash');
  assert.ok(!/·/.test(yml), 'benchmark.yml contains a middle dot');
  assert.equal(yml.match(BRITISH), null, 'benchmark.yml contains British spelling');
});

test('criteria encode all approved policy updates', () => {
  const test1 = CRITERIA[0].d;
  const test2 = CRITERIA[1].d;
  const test4 = CRITERIA[3].d;
  // Test 1: model-card / system-card override
  assert.match(test1, /overrides every exclusion/i);
  assert.match(test1, /model card or system card/i);
  // Test 2: no arbitrary year cutoff or current-only restriction
  assert.doesNotMatch(test2, /current models/i);
  assert.match(test2, /five or more named models of its modality or era/i);
  assert.match(test2, /no year cutoff/i);
  assert.match(test2, /1,000\+ GitHub stars/);
  assert.match(test2, /500\+ stars/);
  assert.match(test2, /100\+ citations/);
  assert.match(test2, /agent harnesses/);
  // Test 4: citations, stars, HF upvotes, flagship awards
  assert.match(test4, /50 academic citations/);
  assert.match(test4, /100 GitHub stars/);
  assert.match(test4, /30 Hugging Face upvotes/);
  assert.match(test4, /Best Paper/);
  assert.match(test4, /Outstanding Paper/);
  assert.match(test4, /Best Resource Paper/);
  assert.match(test4, /SAC Highlight/);
  assert.match(test4, /NeurIPS, ICML, ICLR, ACL, EMNLP, NAACL, CVPR, ECCV, ICCV or AAAI/);
  // STAYS_OUT: model-card override, umbrella suites, audited/cleaned forks, harnesses, bare renamed copies
  assert.match(STAYS_OUT, /overrides these exclusions/i);
  assert.match(STAYS_OUT, /umbrella suites/i);
  assert.match(STAYS_OUT, /WILDS/);
  assert.match(STAYS_OUT, /TrustLLM/);
  assert.match(STAYS_OUT, /timm ImageNet Robustness/);
  assert.match(STAYS_OUT, /audited or cleaned forks/i);
  assert.match(STAYS_OUT, /SWE-Bench\+/);
  assert.match(STAYS_OUT, /LessLeak-Bench/);
  assert.match(STAYS_OUT, /bare renamed copy stays out/i);
  assert.match(STAYS_OUT, /\/harnesses\//);
  assert.match(STAYS_OUT, /harness evaluations/i);
});
