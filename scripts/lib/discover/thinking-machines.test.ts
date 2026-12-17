import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeReader } from './core.ts';
import { LAB_SITES, labSites, type ModelReader } from './models.ts';

const blog = 'https://thinkingmachines.ai/blog/';
const news = 'https://thinkingmachines.ai/news/';
const legacy = 'site:https://thinkingmachines.ai/index.xml';
const entry = (slug: string, day = '') =>
  `<a href="/blog/${slug}/">${day ? `<h2>Research</h2><time datetime="${day}"></time>` : 'Footer'}</a>`;
async function scan(html: string, history: Record<string, string[]>) {
  const original = [...LAB_SITES];
  const index = original.find((s) => s.list === blog);
  assert.ok(index);
  assert.ok(original.some((s) => s.list === news));
  assert.ok(!original.some((s) => 'site:' + s.list === legacy));
  const r = makeReader('lab-sites', new AbortController().signal);
  const requests: string[] = [];
  r.text = async (url) => {
    requests.push(url);
    if (url === blog) return html;
    if (url === blog + 'new-launch/') return '<h1>Introducing Fixture 3 Mini</h1>Fixture 3 Mini is a new language model.';
    return '';
  };
  const leads: string[] = [];
  const x: ModelReader = {
    r, from: '2026-12-14', seen: history, add: (item) => { leads.push(item.name); },
    known: () => false, labOf: () => undefined, hfAccounts: [], finds: new Map(),
  };
  try {
    LAB_SITES.splice(0, LAB_SITES.length, index);
    await labSites(x);
    return { requests, leads, tally: r.tally };
  } finally {
    LAB_SITES.splice(0, LAB_SITES.length, ...original);
    r.close(true);
  }
}

test('Connectionism keeps all existing posts, ignores the repeated footer and skips old additions on migration', async () => {
  const history: Record<string, string[]> = { [legacy]: [blog + 'old/'] };
  const html = entry('older-addition', '2026-11-13') + entry('old', '2026-07-10') + entry('old');
  const read = await scan(html, history);
  assert.deepEqual(read.requests, [blog]);
  assert.deepEqual(read.leads, []);
  assert.deepEqual(read.tally.notes, []);
  assert.equal(read.tally.read, 2);
  assert.deepEqual(history[legacy], [blog + 'old/']);
  assert.deepEqual(history['site:' + blog], [blog + 'older-addition/', blog + 'old/']);
  assert.deepEqual((await scan(html, history)).requests, [blog]);
});
test('Connectionism keeps its checkpoint if a previously tracked entry or a date disappears', async () => {
  for (const existing of [legacy, 'site:' + blog]) {
    for (const html of ['<html>Loading</html>', entry('different', '2026-12-17'), entry('old'), entry('old', '2026-07-10') + entry('undated')]) {
      const history = { [existing]: [blog + 'old/'] };
      const read = await scan(html, history);
      assert.deepEqual(read.requests, [blog]);
      assert.deepEqual(read.tally.notes, ['Thinking Machines: incomplete Connectionism index']);
      assert.deepEqual(history, { [existing]: [blog + 'old/'] });
    }
  }
});
test('Connectionism reads a new launch once', async () => {
  const history = { ['site:' + blog]: [blog + 'old/'] };
  const html = entry('new-launch', '2026-12-17') + entry('old', '2026-07-10');
  const read = await scan(html, history);
  assert.deepEqual(read.requests, [blog, blog + 'new-launch/']);
  assert.ok(read.leads.includes('Fixture 3 Mini'));
  assert.deepEqual((await scan(html, history)).requests, [blog]);
});
