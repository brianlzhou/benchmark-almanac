import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spaceLookup } from '../../../src/lib/hf-spaces.ts';
import { knownFind } from './core.ts';
import { parseHfSpaces } from './registries.ts';

function space(id: string) {
  const [{ name, author }] = parseHfSpaces([{ id, likes: 40 }]);
  return { name, org: author, title: name + ' (Hugging Face Space, 40 likes)', url: 'https://huggingface.co/spaces/' + id };
}
const phone = space('a-ghorbani/ai-phone-leaderboard');
const challenge = space('behavior-1k/2026-challenge-leaderboard');

test('the Spaces reader and saved queue recognize a reviewed Space and the exact catalog edition', () => {
  for (const feeds of [undefined, ['Hugging Face Spaces']]) {
    assert.match(knownFind({ ...phone, feeds }) ?? '', /^left-out:/);
    assert.equal(knownFind({ ...challenge, feeds }), 'behavior-challenge-2026');
  }
  assert.equal(knownFind({ name: phone.name }), undefined);
  assert.equal(knownFind({ name: challenge.name }), undefined);
});

test('an owner, root slug, title, source or edition change leaves the Space open', () => {
  for (const entry of [
    space('other/ai-phone-leaderboard'), space('A-ghorbani/ai-phone-leaderboard'), space('a-ghorbani/ai_phone_leaderboard'),
    space('behavior-1k/2027-challenge-leaderboard'), space('behavior-1k/2026-challenge-v2-leaderboard'),
    { ...phone, title: undefined }, { ...phone, org: 'other' }, { ...phone, name: 'AI Phone v2' }, { ...phone, title: 'Another article' },
    { ...phone, title: 'AI Phone v2 (Hugging Face Space, 40 likes)' }, { ...phone, introduced: true },
    { ...phone, arxiv: '2612.99999' }, { ...phone, repo: 'https://github.com/example/release' },
    { ...phone, site: 'https://example.com' }, { ...phone, feeds: ['Hugging Face Spaces', 'Bluesky'] },
    { ...phone, registries: [{ source: 'Task registry', url: phone.url }] },
    { ...phone, curated: [{ source: 'New benchmarks', url: phone.url }] },
    { ...challenge, sameNameAs: 'behavior-challenge-2026' },
    ...['/tree/main', '/blob/main/README.md', '?edition=2', '#v2', '/tasks/eval'].map((suffix) => ({ ...phone, url: phone.url + suffix })),
    { ...phone, url: phone.url.replace('.co/', '.co.example.org/') },
  ]) assert.equal(knownFind(entry), undefined, JSON.stringify(entry));
});

test('shared boards, subpaths and mismatched review titles do not identify a benchmark', () => {
  const board = space('example/long_task_leaderboards');
  const url = board.url;
  const b = { id: 'long-task', name: 'Long Task Leaderboard', links: { site: url, leaderboard: url + '/' } };
  assert.equal(spaceLookup([b], [])(board), b.id);
  assert.equal(spaceLookup([b, { ...b, id: 'another' }], [])(board), undefined);
  assert.equal(spaceLookup([b], [{ name: b.name, url }])(board), undefined);
  assert.equal(spaceLookup([{ ...b, links: { site: url + '/tree/main' } }], [])(board), undefined);
  assert.equal(spaceLookup([{ ...b, version: '2.0' }], [])(board), undefined);
  assert.equal(spaceLookup([{ ...b, name: 'Long Task 2027', aliases: [b.name] }], [])(board), undefined);
  assert.equal(spaceLookup([], [{ name: 'Other task leaderboard', url }])(board), undefined);
});
