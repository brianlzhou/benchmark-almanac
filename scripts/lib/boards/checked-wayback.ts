// These readers use a particular historical edition. An Archive redirect can
// silently change its date. Require the reviewed capture, including its labels.
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { bodyHooks, fetchBytes } from '../util.ts';

export async function checkedWayback(url: string, digest: string): Promise<string> {
  if (!/^https:\/\/web\.archive\.org\/web\/\d{14}id_\/https:\/\//.test(url)) {
    throw new Error('Expected a dated Wayback capture');
  }
  // Avoid rapid retries after a rate limit. Some replays still contain the
  // original gzip stream after the HTTP client handles transfer encoding.
  const bytes = Buffer.from(await fetchBytes(url, { redirect: 'error' }, 1));
  const decoded = bytes[0] === 0x1f && bytes[1] === 0x8b
    ? gunzipSync(bytes, { maxOutputLength: 2_000_000 })
    : bytes;
  if (createHash('sha256').update(decoded).digest('hex') !== digest) {
    throw new Error('Review the changed Wayback capture for ' + url);
  }
  const body = decoded.toString('utf8');
  for (const hook of bodyHooks) hook(url, body);
  return body;
}
