import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { checkedWayback } from './checked-wayback.ts';
import { bodyHooks } from '../util.ts';

test('A fixed capture accepts plain or gzip bytes only for the reviewed document', async t => {
  const url = 'https://web.archive.org/web/20260629220638id_/https://example.org/board';
  const html = '<h1>Version 3.1</h1><table><tr><td>58.4</td></tr></table>';
  const digest = createHash('sha256').update(html).digest('hex');
  const seen: [string, string][] = [];
  let data: BodyInit = html;
  const net = t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    assert.equal(init.redirect, 'error');
    return new Response(data);
  });
  const hook = (source: string, body: string) => { seen.push([source, body]); };
  bodyHooks.push(hook);
  t.after(() => { bodyHooks.splice(bodyHooks.indexOf(hook), 1); });
  await assert.rejects(checkedWayback('https://example.org/board', digest), /dated Wayback/);
  assert.equal(net.mock.callCount(), 0);
  assert.equal(await checkedWayback(url, digest), html);
  data = new Uint8Array(gzipSync(html));
  assert.equal(await checkedWayback(url, digest), html);
  data = html.replace('3.1', '3.2');
  await assert.rejects(checkedWayback(url, digest), /changed Wayback/);
  data = new Uint8Array(gzipSync(html.replace('58.4', '58.3')));
  await assert.rejects(checkedWayback(url, digest), /changed Wayback/);
  assert.deepEqual(seen, [[url, html], [url, html]]);
});
