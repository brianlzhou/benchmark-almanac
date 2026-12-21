import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse as yaml } from 'yaml';
import { check, parse, relatedReport } from '../submission.ts';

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
