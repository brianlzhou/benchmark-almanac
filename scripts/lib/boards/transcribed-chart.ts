// Scores transcribed from chart images, guarded by the image hash. A changed image requires two new transcription passes.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../util.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
export async function chartRows(url: string, expected: string, rows: LeaderboardRow[]): Promise<LeaderboardRow[]> {
  const bytes = await fetchBytes(url, {}, 1);
  const actual = createHash('sha256').update(Buffer.from(bytes)).digest('hex');
  if (actual !== expected) throw new Error('chart changed: transcribe again');
  return rows.map(r => ({ ...r, metrics: r.metrics ? { ...r.metrics } : undefined }));
}
