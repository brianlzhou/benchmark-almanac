import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse as yaml } from 'yaml';
import { check, parse, relatedReport, reply } from '../submission.ts';
import { CRITERIA } from '../../src/lib/criteria.ts';

test('the form and site accept a comparison by the makers and keep earlier submissions readable', () => {
  const form = yaml(readFileSync(new URL('../../.github/ISSUE_TEMPLATE/benchmark.yml', import.meta.url), 'utf8'));
  const tests = form.body.find((item: { id?: string }) => item.id === 'passes').attributes;
  assert.deepEqual(tests.options.map((o: { label: string }) => o.label), CRITERIA.map(c => c.t));
  assert.match(tests.description, /five named models/);
  assert.match(tests.description, /harnesses on shared tasks/);
  for (const label of ['An independent leaderboard runs it', CRITERIA[1].t]) {
    const s = parse('### Which tests does it pass?\n- [x] ' + label);
    assert.deepEqual(s.passes, [label]);
    assert.ok(reply(s, check(s)).includes(label.toLowerCase()));
  }
});

test('an unchecked submission with the maker’s leaderboard stays in review', () => {
  const s = parse('### Name\nExample maker board 4821\n### Leaderboard\nhttps://example.org/board\n### Which tests does it pass?\n- [ ] People use it');
  const c = check(s);
  assert.equal(c.status, 'needs-review');
  assert.deepEqual(s.passes, []);
  assert.match(reply(s, c), /own leaderboard can qualify/);
  assert.match(reply(s, c), /five named models/);
  assert.match(reply(s, c), /agent harnesses on shared tasks/);
  const empty = parse('### Name\nExample maker board 4821');
  assert.doesNotMatch(reply(empty, check(empty)), /linked results/);
});

test('submission form has no reserved dropdown choices and preserves the role answer', () => {
  const form = yaml(readFileSync(new URL('../../.github/ISSUE_TEMPLATE/benchmark.yml', import.meta.url), 'utf8'));
  for (const item of form.body) if (item.type === 'dropdown') {
    const options = item.attributes.options as string[];
    assert.equal(new Set(options).size, options.length);
    assert.ok(options.every(s => typeof s === 'string' && !/^none$/i.test(s)));
    if (item.id === 'role') {
      const answer = options.at(-1);
      assert.equal(parse('### Your connection to it\n\n' + answer).role, answer);
    }
  }
});

const report = 'https://example.org/evaluations/reports';
const prior = { id: 'prior', name: 'Sample Bench', evidence: [report] };
test('report pages can connect an edition to an earlier benchmark without deciding admission', () => {
  const s = parse('### Name\nSample Bench paired protocol, v2.3\n### Paper or report\nSee ' + report + '.html, reports 1–11.');
  assert.equal(relatedReport(s, [prior]), prior);
  assert.equal(relatedReport({ name: s.name, leaderboard: '[' + report + '/]' }, [prior]), prior);
  assert.equal(relatedReport(s, [prior, { ...prior, id: 'another' }]), undefined);
  assert.equal(relatedReport({ name: 'Sample Benches', paper: report }, [prior]), undefined);
  assert.equal(relatedReport({ name: 'Another', paper: report }, [prior]), undefined);
  for (const url of ['https://example.org/', report + '?suite=2', report + '2', 'https://example.org.test/evaluations/reports']) {
    assert.equal(relatedReport({ name: s.name, paper: url }, [prior]), undefined);
  }
  assert.equal(relatedReport({ name: s.name, paper: 'https://example.org/' }, [{ ...prior, evidence: ['https://example.org/'] }]), undefined);
});

test('an unverified new protocol stays in review even if its report identifies the series', () => {
  const c = check(parse('### Name\nHeretic Eval Bench paired protocol, v2.3\n### Version\nv2.3\n### Leaderboard\nSee https://hereticeval.com/reports.html — reports.'));
  assert.equal(c.status, 'needs-review');
  assert.equal(c.record, undefined);
  assert.equal(c.related?.id, 'heretic-eval-bench');
  assert.equal(check(parse('### Name\nHeretic Eval Bench')).status, 'already-cataloged');
});

test('a submission that shares a cataloged name and links another test goes to a reviewer', () => {
  const body = (code: string) => `### Name\n\nDeployBench\n\n### Code\n\n${code}\n`;
  const same = check(parse(body('https://github.com/pentium3/DeployBench')));
  assert.equal(same.status, 'already-cataloged');
  const other = check(parse(body('https://github.com/example-lab/deploybench')));
  assert.equal(other.status, 'needs-review');
  assert.equal(other.related?.id, 'deploybench');
  assert.match(reply(parse(body('https://github.com/example-lab/deploybench')), other), /Same name as another benchmark/);
  // with no link to compare, the name still answers
  assert.equal(check(parse('### Name\n\nDeployBench\n')).status, 'already-cataloged');
});
