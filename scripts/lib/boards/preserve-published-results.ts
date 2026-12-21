import { existsSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { dataPath, readJson } from '../util.ts';
import { shardOf } from '../scores.ts';

type Stored = [string, string, string | null, string | null, number, string | null, number | null, number | null,
  Record<string, number>?, { low?: number; high?: number; trials?: number }?];

// The site can serve an old, intact copy after a newer release. A digest alone would accept it.
// Compare both catalog IDs and unlisted names, including alternative settings of the same system.
export function preservePublishedResults(
  board: string, rows: LeaderboardRow[], resolve: (name: string) => string | undefined,
) {
  const path = dataPath('scores', 'rows', shardOf(board) + '.json');
  if (!existsSync(path)) return;
  const prior = readJson<{ rows: Stored[]; others?: Stored[] }>(path);
  const key = (model: string, setting?: string | null, harness?: string | null) =>
    JSON.stringify([model, setting ?? null, harness ?? null]);
  const byId = new Map<string, LeaderboardRow>();
  const byName = new Map<string, LeaderboardRow>();
  for (const r of rows) {
    const id = resolve(r.model);
    if (id) byId.set(key(id, r.setting, r.harness), r);
    byName.set(key(r.model, r.setting, r.harness), r);
  }
  const seen = new Set<LeaderboardRow>();
  for (const [entries, lookup] of [[prior.rows, byId], [prior.others ?? [], byName]] as const) {
    for (const [id, model, setting, harness, score, , cost, tokens, metrics, info] of entries) {
      if (id !== board) continue;
      const r = lookup.get(key(model, setting, harness));
      if (!r || seen.has(r)) throw new Error(board + ': review stored participants');
      const interval = r.low === undefined ? undefined : { low: r.low, high: r.high };
      const expected = r.trials === undefined ? interval : { ...interval, trials: r.trials };
      if (r.score !== score || (r.cost ?? null) !== cost || (r.tokens ?? null) !== tokens ||
          !isDeepStrictEqual(metrics, r.metrics) || !isDeepStrictEqual(info, expected))
        throw new Error(board + ': review stored measurements');
      seen.add(r);
    }
  }
}
