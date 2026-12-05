// Tests for the Wayback Machine fallback: run with `npm test`. Nothing here uses the network: fetch is replaced.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Leaderboard } from '../leaderboards/types.ts';
import { captureUrl, readLiveOrArchived } from './wayback.ts';

const PAGE = 'https://www.example.com/board/';
const board = (): Leaderboard => ({ benchmark: 'x', url: PAGE, feed: PAGE, terms: '', fetch: async () => [] });

/** Replaces fetch for one test: `answer` maps a requested address to a status and body. */
async function withFetch(answer: (url: string) => [number, string], run: () => Promise<void>) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request) => {
    const [status, body] = answer(String(input));
    return new Response(body, { status, headers: status === 403 ? { server: 'cloudflare' } : {} });
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
}

test('a live page is read as it is, with no archived mark', async () => {
  const b = { ...board(), archived: { date: '2026-01-01', url: 'old' } };
  await withFetch(() => [200, 'live'], async () => {
    assert.equal(await readLiveOrArchived(b, PAGE), 'live');
    assert.equal(b.archived, undefined);
  });
});

test('a refused page is read from its newest capture, and the board is dated by it', async () => {
  const b = board();
  await withFetch(
    (url) => {
      if (url === PAGE) return [403, 'Sorry, you have been blocked'];
      if (url.startsWith('https://web.archive.org/cdx/')) return [200, JSON.stringify([['timestamp'], ['20261204023556']])];
      if (url === captureUrl('20261204023556', PAGE)) return [200, 'archived'];
      return [404, ''];
    },
    async () => {
      assert.equal(await readLiveOrArchived(b, PAGE), 'archived');
      assert.deepEqual(b.archived, { date: '2026-12-04', url: 'https://web.archive.org/web/20261204023556id_/https://www.example.com/board/' });
    },
  );
});

test('the availability API stands in when the capture index fails', async () => {
  const b = board();
  await withFetch(
    (url) => {
      if (url === PAGE) return [403, ''];
      if (url.startsWith('https://web.archive.org/cdx/')) return [404, 'offline'];
      if (url.startsWith('https://archive.org/wayback/available')) return [200, JSON.stringify({ archived_snapshots: { closest: { timestamp: '20261203152509', status: '200' } } })];
      if (url === captureUrl('20261203152509', PAGE)) return [200, 'archived'];
      return [404, ''];
    },
    async () => {
      assert.equal(await readLiveOrArchived(b, PAGE), 'archived');
      assert.equal(b.archived?.date, '2026-12-03');
    },
  );
});

test('a page the archive never captured fails with the site\'s own refusal', async () => {
  await withFetch(
    (url) => {
      if (url === PAGE) return [403, ''];
      if (url.startsWith('https://web.archive.org/cdx/')) return [200, JSON.stringify([['timestamp']])];
      if (url.startsWith('https://archive.org/wayback/available')) return [200, JSON.stringify({ archived_snapshots: {} })];
      return [404, ''];
    },
    async () => {
      await assert.rejects(readLiveOrArchived(board(), PAGE), /^Error: 403 /);
    },
  );
});

test('other failures do not reach for the archive', async () => {
  const asked: string[] = [];
  await withFetch(
    (url) => {
      asked.push(url);
      return [404, ''];
    },
    async () => {
      await assert.rejects(readLiveOrArchived(board(), PAGE), /^Error: 404 /);
      assert.deepEqual(asked, [PAGE]);
    },
  );
});
