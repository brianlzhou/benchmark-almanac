import assert from 'node:assert/strict';
import test from 'node:test';
import { launchError } from './launch.ts';

const link = {
  url: 'https://x.com/Sofilyzia_1/status/2132482939594420612', author: '@Sofilyzia_1', posted: '2026-12-14',
  views: null, likes: null, reposts: null, replies: null, quotes: null, bookmarks: null, read: null,
  evidence: 'https://huggingface.co/papers/2612.22573#6b22174c5285799dfe4a0271',
};

test('a launch without counts needs its maker’s evidence outside X', () => {
  assert.equal(launchError(link), undefined);
  for (const evidence of [null, undefined, '', link.url, 'https://mobile.twitter.com/a', 'https://x.com./',
    'https://t.co/a', 'javascript:void(0)', 'http://example.org/', 'https://user@example.org/']) {
    assert.ok(launchError({ ...link, evidence }));
  }
  for (const key of ['views', 'likes', 'reposts', 'replies', 'quotes', 'bookmarks']) {
    for (const value of [0, 5, -1, 1.2, '8', undefined]) assert.ok(launchError({ ...link, [key]: value }));
  }
});

test('a measured launch keeps zero counts and requires a real read date', () => {
  const measured = { ...link, evidence: undefined, likes: 0, read: '2026-12-14' };
  assert.equal(launchError(measured), undefined);
  assert.equal(launchError({ ...measured, likes: null, views: 0 }), undefined);
  for (const read of [null, undefined, '2026-12-13', '2026-04-31', '2027-02-29', 'tomorrow']) {
    assert.ok(launchError({ ...measured, read }));
  }
  for (const likes of [null, undefined, 0.5, -2, '100', NaN, Infinity]) assert.ok(launchError({ ...measured, likes }));
});

test('a measured launch may cite the independent source of its counts', () => {
  const snapshot = { ...link, views: 121473, read: '2026-12-24', evidence: 'https://example.org/snapshot' };
  assert.equal(launchError(snapshot), undefined);
  for (const evidence of [null, '', link.url, 'https://t.co/a', 'javascript:void(0)', 'http://example.org/', 'https://user@example.org/']) {
    assert.ok(launchError({ ...snapshot, evidence }));
  }
});

test('the address, handle and date must identify the same post', () => {
  for (const url of [undefined, 'https://x.com/x', link.url + '?s=14', link.url.replace('x.com', 'example.com')]) {
    assert.ok(launchError({ ...link, url }));
  }
  assert.ok(launchError({ ...link, posted: '2026-12-13' }));
  assert.ok(launchError({ ...link, author: '@someone' }));
});
