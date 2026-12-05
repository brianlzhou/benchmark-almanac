// A board page the site refuses to serve the sync, read from its newest Wayback Machine capture instead. Since
// 2026-12-02 Cloudflare blocks every read of mercor.com from the sync's computers (GitHub's runners and a home
// connection alike), while the Internet Archive still captures the pages. The importer reads the live page first and
// falls back only on a refusal (a 403), and the board is then dated by the capture, not the day of the sync.
import type { Leaderboard } from '../leaderboards/types.ts';
import { fetchText } from './util.ts';

const isStamp = (s: unknown): s is string => typeof s === 'string' && /^\d{14}$/.test(s);
const nowStamp = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14);

/** The timestamp (YYYYMMDDhhmmss) of the newest capture of `url` that the archive got with a 200, if any. */
export async function newestCapture(url: string): Promise<string | undefined> {
  try {
    const rows = JSON.parse(await fetchText(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(url)}&output=json&fl=timestamp&filter=statuscode:200&limit=-1`)) as string[][];
    if (isStamp(rows[1]?.[0])) return rows[1][0];
  } catch {
    // the capture index is offline now and then: the availability API answers from another service
  }
  const found = JSON.parse(await fetchText(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}&timestamp=${nowStamp()}`)) as {
    archived_snapshots?: { closest?: { timestamp?: string; status?: string } };
  };
  const c = found.archived_snapshots?.closest;
  return c?.status === '200' && isStamp(c.timestamp) ? c.timestamp : undefined;
}

/** The address of a capture's page exactly as the archive stored it, without the archive's toolbar or rewritten links. */
export const captureUrl = (stamp: string, url: string) => `https://web.archive.org/web/${stamp}id_/${url}`;

/**
 * The page at `url`, or, when the site refuses the read with a 403, its newest Wayback Machine capture. A read from
 * the archive sets `board.archived` (the capture's day and address), which the sync uses as the board's date. A
 * page that never reached the archive fails as before, so the board keeps its last rows.
 */
export async function readLiveOrArchived(board: Leaderboard, url: string): Promise<string> {
  delete board.archived;
  try {
    return await fetchText(url);
  } catch (e) {
    if (!/^403 /.test((e as Error).message)) throw e;
    const stamp = await newestCapture(url);
    if (!stamp) throw e;
    const copy = captureUrl(stamp, url);
    const body = await fetchText(copy);
    board.archived = { date: `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}`, url: copy };
    return body;
  }
}
