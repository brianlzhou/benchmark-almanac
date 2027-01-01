// Tests for reading Grok's X search answer: run with `npm test`.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { FROM, TODAY, makeReader, seen } from './core.ts';
import { scanX, sliceId, type XPart, X_SEARCHES, postLinks, verifiedLaunchLinks, xLaunches, xPrompt, xSlices } from './x.ts';

test('makes one run for each part and day, newest first, and skips the runs an earlier scan finished', () => {
  const got = xSlices('2026-11-20', '2026-11-22', ['2026-11-21 launches']);
  const parts = Object.keys(X_SEARCHES).length;
  assert.equal(got.length, 3 * parts - 1);
  assert.deepEqual(got[0], { day: '2026-11-22', part: 'launches' });
  assert.equal(got.at(-1)!.day, '2026-11-20');
  assert.ok(!got.some((s) => s.day === '2026-11-21' && s.part === 'launches'));
  assert.deepEqual(xSlices('2026-11-23', '2026-11-22'), []);
});

test('asks for one day, with X date filters that cross a month', () => {
  const p = xPrompt('2026-11-30', 'fields');
  assert.match(p, /posts made on 2026-11-30 \(UTC\), with since:2026-11-30 until:2026-12-01/);
  assert.match(p, /"medicine OR law OR finance OR security"/);
});

test('reads answers Grok wrote one after another in the text, past an empty placeholder', () => {
  // the shape of a run on 2026-11-23 that failed with "Unexpected non-whitespace character after JSON"
  const hyper = { name: 'Hyper-Intervention', org: 'Hyperstition', post_url: 'https://x.com/hyperstition_cc/status/2123877109907288098', links: ['https://github.com/Hyperstitioncc/HyperIntervention'], date: '2026-11-20' };
  const out = JSON.stringify({
    text: `{"launches":[]}{"launches":[${JSON.stringify(hyper)}]} {"launches":[{"name":"Not {json"`,
    structuredOutput: { launches: [{ name: '', post_url: '', links: [], date: '' }] },
  });
  const got = xLaunches(out);
  assert.equal(got.length, 1);
  assert.equal(got[0].name, 'Hyper-Intervention');
  assert.deepEqual(got[0].links, ['https://github.com/Hyperstitioncc/HyperIntervention']);
  assert.deepEqual(xLaunches('not json'), []);
});

test('reads the non-X links in a post', () => {
  const text = 'Every task and score: https://www.benchflow.ai/weightbench.\nTasks: https://github.com/benchflow-ai/benchmarks/tree/main/datasets/weightbench (graders) https://x.com/xdotli/status/1 https://t.co/abc';
  assert.deepEqual(postLinks(text), ['https://www.benchflow.ai/weightbench', 'https://github.com/benchflow-ai/benchmarks/tree/main/datasets/weightbench']);
});

test('keeps launches with an X post and drops X links from the source links', () => {
  // the shape of Grok Build's `--output-format json` answer on 2026-11-06
  const out = JSON.stringify({
    text: '',
    structuredOutput: {
      launches: [
        { name: 'DeepFinance', org: 'Julius Research', post_url: 'https://x.com/0interestrates/status/2118473925902635507', links: ['https://www.juliusresearch.ai/blog/deep-finance', 'https://x.com/0interestrates/status/2118473925902635508', 'https://t.co/abc'], date: '2026-11-05', likes: 586 },
        { name: 'No post', post_url: 'https://example.com/post', links: [], date: '2026-11-05' },
      ],
    },
  });
  const got = xLaunches(out);
  assert.equal(got.length, 1);
  assert.deepEqual(got[0].links, ['https://www.juliusresearch.ai/blog/deep-finance']);
});

test('X leads require matching visible evidence without mirror reads, redirects or model-supplied likes', async () => {
  const requested: string[] = [];
  const reader = { text: async (url: string, options?: { redirect?: RequestRedirect }) => {
    requested.push(url);
    assert.equal(options?.redirect, 'error');
    if (url.endsWith('/fail')) throw new Error('no reply');
    if (url.endsWith('/script')) return '<script>Bench Pro</script>Different dataset';
    return '<h1>Bench-Pro</h1>';
  } };
  const launch = {
    name: 'Bench Pro', post_url: 'https://x.com/author/status/1', date: '2026-12-15', likes: 999999,
    links: [
      'https://X.com./author/status/1', 'https://twitter.com/author', 'https://t.co/fake', 'https://api.fxtwitter.com/author/status/1',
      'https://user@x.com/path', 'https://example.org/fail', 'https://example.org/script', 'https://example.org/real',
    ],
  };
  assert.deepEqual(await verifiedLaunchLinks(reader, launch), ['https://example.org/real']);
  assert.deepEqual(requested, ['https://example.org/fail', 'https://example.org/script', 'https://example.org/real']);
  assert.deepEqual(await verifiedLaunchLinks(reader, { ...launch, links: [] }), []);
  assert.deepEqual(await verifiedLaunchLinks(reader, { ...launch, name: 'Other Bench' }), []);
});

const empty = JSON.stringify({ launches: [] });
const project = 'https://example.org/frozen';
const lead = { name: 'Fixture Bench', post_url: 'https://x.com/lab/status/123', links: [project], date: '2026-12-20' };
const placeholder = { name: 'pending', post_url: '', links: [], date: '' };
const envelope = (launches: unknown[], extra = {}) =>
  JSON.stringify({ type: 'result', subtype: 'success', is_error: false, structuredOutput: { launches }, ...extra });

// Leave just the specified searches due. The provider and all evidence reads stay local.
function fixture(t: TestContext, due: XPart[]) {
  const previous = seen.xSlices;
  const last = new Date(Date.parse(TODAY) - 86_400_000).toISOString().slice(0, 10);
  const all = xSlices(FROM, last);
  seen.xSlices = all.filter(s => s.day !== last || !due.includes(s.part)).map(sliceId);
  const reader = makeReader('x', new AbortController().signal);
  t.after(() => {
    reader.close(false);
    if (previous) seen.xSlices = previous;
    else delete seen.xSlices;
  });
  const requests: string[] = [];
  const leads: string[] = [];
  reader.text = async (url, options) => {
    requests.push(url);
    return url === project && options?.redirect === 'error' ? '<h1>Fixture Bench</h1>' : '<p>Unrelated text</p>';
  };
  reader.add = c => { leads.push(c.url); };
  const remaining = () => xSlices(FROM, last, seen.xSlices).map(s => s.part).sort();
  return { reader, requests, leads, remaining };
}

test('X retries only failed searches, including zero-exit errors and malformed answers', async t => {
  const { reader, remaining, leads } = fixture(t, ['fields', 'launches', 'names', 'releases', 'bench']);
  const answers = {
    fields: envelope([], { is_error: true, subtype: 'error_max_structured_output_retries', text: empty + empty }),
    launches: envelope([placeholder]),
    names: envelope([], { structuredOutput: null, text: empty }),
    releases: envelope([]),
    bench: JSON.stringify({ text: empty }),
  };
  await assert.rejects(scanX(reader, async s => answers[s.part]), /3 of 5 X searches failed/);
  assert.deepEqual(remaining(), ['fields', 'launches', 'names']);
  assert.deepEqual(leads, []);
  const retried: string[] = [];
  await scanX(reader, async s => { retried.push(s.part); return envelope([]); });
  assert.deepEqual(retried.sort(), ['fields', 'launches', 'names']);
  assert.deepEqual(remaining(), []);
});

test('X keeps a search due after a provider error, a malformed envelope or a bad launch row', async t => {
  const { reader, remaining } = fixture(t, ['bench']);
  for (const answer of [
    '', 'not JSON', '{}', 'null', '[]', envelope([]) + '{', envelope([]) + envelope([]),
    JSON.stringify({ text: empty + empty }), JSON.stringify({ text: 'pending' }),
    envelope([], { is_error: true }), envelope([], { subtype: 'error_max_turns' }),
    envelope([], { is_error: 0 }), envelope([], { errors: {} }), envelope([], { text: {} }),
    envelope([], { stopReason: 'max_tokens' }), envelope([], { stop_reason: 'length' }),
    envelope([], { type: 'error' }), envelope([], { status: 'failed' }), envelope([], { error: 'failed' }),
    envelope([], { structuredOutput: { error: 'failed', launches: [] } }),
    envelope([], { structuredOutputError: 'invalid JSON' }), envelope([], { errors: ['failed'] }),
    envelope([], { structuredOutput: {}, text: empty }), envelope([], { structuredOutput: { launches: {} } }),
    envelope([null]), envelope([{ ...lead, name: 'pending' }]), envelope([{ ...lead, date: '' }]),
    envelope([{ ...lead, post_url: lead.post_url + 'abc' }]), envelope([{ ...lead, links: [null] }]),
    envelope([{ ...lead, summary: {} }]),
  ]) {
    await assert.rejects(scanX(reader, async () => answer), /every X search failed/);
    assert.deepEqual(remaining(), ['bench']);
  }
});

test('X verifies partial leads before reporting failure even when no search finished', async t => {
  const { reader, remaining, leads, requests } = fixture(t, ['fields']);
  const earlier = JSON.stringify({ launches: [{ ...lead, links: [project + '-other', project, 'https://t.co/a'] }] });
  const retry = JSON.stringify({ launches: [{ ...lead, links: [] }, placeholder] });
  const failed = JSON.stringify({ text: earlier + retry + '{"launches":[', structuredOutput: null, is_error: true });
  await assert.rejects(scanX(reader, async () => failed), /every X search failed/);
  assert.deepEqual(remaining(), ['fields']);
  assert.deepEqual(requests, [project + '-other', project]);
  assert.deepEqual(leads, [project]);
  await assert.rejects(scanX(reader, async () => { throw Object.assign(new Error('exit 1'), { stdout: envelope([lead]) }); }),
    /every X search failed/);
  assert.deepEqual(remaining(), ['fields']);
  assert.deepEqual(leads, [project, project]);
  await scanX(reader, async () => envelope([lead]));
  assert.deepEqual(remaining(), []);
  assert.deepEqual(leads, [project, project, project]);
});

test('X keeps independent launches and links from earlier attempts without retiring incomplete searches', async t => {
  const { reader, remaining, leads } = fixture(t, ['names']);
  const other = { ...lead, name: 'Other Bench', links: [project + '-other'] };
  const multiple = envelope([lead]) + envelope([other]);
  assert.deepEqual(xLaunches(multiple), [lead, other]);
  const updated = { ...lead, links: [project + '-new'], org: 'Fixture Lab' };
  assert.deepEqual(xLaunches(envelope([lead]) + envelope([updated])), [{ ...updated, links: [project, ...updated.links] }]);
  await assert.rejects(scanX(reader, async () => multiple), /every X search failed/);
  await assert.rejects(scanX(reader, async () => envelope([placeholder, lead])), /every X search failed/);
  assert.deepEqual(remaining(), ['names']);
  assert.deepEqual(leads, [project, project]);
  // A clean structured result is authoritative even if the text records an earlier attempt.
  await scanX(reader, async () => envelope([], { errors: [], text: JSON.stringify({ launches: [lead] }) }));
  assert.deepEqual(remaining(), []);
  assert.deepEqual(leads, [project, project, project]);
});

// The shape of the 13 answers that the daily scan rejected from 2026-12-22 to 2026-12-30.
const trailing = 'model output was not valid JSON: trailing characters at line 1 column 16';
const several = (text: string, extra = {}) => JSON.stringify({
  type: 'result', subtype: 'error_max_structured_output_retries', is_error: true, stopReason: 'end_turn',
  structuredOutput: null, structuredOutputError: trailing, errors: [trailing], text, ...extra,
});

test('X accepts the last of several whole answers when only Grok\'s own parser failed', async t => {
  const found = JSON.stringify({ launches: [lead] });
  for (const [answer, finds] of [[several(empty + empty), 0], [several(`${empty}\n${empty}${found}`), 1], [several(JSON.stringify({ launches: [placeholder] }) + empty), 0]] as const) {
    const { reader, remaining, leads } = fixture(t, ['names']);
    await scanX(reader, async () => answer);
    assert.deepEqual(remaining(), []);
    assert.equal(leads.length, finds);
  }
  // the daily job's wrapper exits 65 with the same answer
  const { reader, remaining } = fixture(t, ['names']);
  await scanX(reader, async () => { throw Object.assign(new Error('exit 65'), { code: 65, stdout: several(empty + empty) }); });
  assert.deepEqual(remaining(), []);
});

test('X keeps a search due when several answers come with any other fault', async t => {
  const { reader, remaining } = fixture(t, ['names']);
  const other = 'model output was not valid JSON: EOF while parsing';
  for (const answer of [
    several(empty), several(empty + '{"launches":['), several(empty + 'Nothing found.' + empty), several(empty + '{}'),
    several(empty + JSON.stringify({ launches: [placeholder] })), several(empty + empty, { stopReason: 'max_tokens' }),
    several(empty + empty, { subtype: 'error_max_turns' }), several(empty + empty, { errors: [trailing, 'failed'] }),
    several(empty + empty, { structuredOutputError: other, errors: [other] }), several(empty + empty, { error: 'failed' }),
  ]) {
    await assert.rejects(scanX(reader, async () => answer), /every X search failed/);
    await assert.rejects(scanX(reader, async () => { throw Object.assign(new Error('exit 65'), { code: 65, stdout: answer }); }), /every X search failed/);
    assert.deepEqual(remaining(), ['names']);
  }
  // any other nonzero exit is a failure, whatever the answer says
  await assert.rejects(scanX(reader, async () => { throw Object.assign(new Error('exit 1'), { code: 1, stdout: several(empty + empty) }); }), /every X search failed/);
  assert.deepEqual(remaining(), ['names']);
});

test('X names the real reason a Grok run failed, not the hook notice printed before it', async t => {
  const { reader } = fixture(t, ['names']);
  const notes: string[] = [];
  reader.note = n => { notes.push(n); };
  const stderr = 'Hooks loaded with 26 errors. See /hooks or grok inspect.\nError: Internal error: {\n  "message": "The model did not answer within 300s, the headless retry deadline.",\n  "error_kind": "retry_deadline"\n}\n';
  await assert.rejects(scanX(reader, async () => { throw Object.assign(new Error('exit 1'), { code: 1, stdout: '{"type":"error"}', stderr }); }), /every X search failed/);
  assert.ok(notes.some(n => n.endsWith(': The model did not answer within 300s, the headless retry deadline.')), notes.join(' | '));
});
