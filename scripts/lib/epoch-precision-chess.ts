// The named metadata fields may be empty. Epoch's normalized "Best score"
// is on a different scale from its mean centipawn loss per move.
export const chessName = 'Precision Chess';
export const chessFile = 'precision_chess.csv';
type RecordRow = Record<string, string>;

export function chessHeader(m: RecordRow) {
  return m.benchmark === chessName && m.release_date === '2026-12-18' && !m.superseded_by &&
    (!m.source_file || m.source_file === chessFile) && (!m.score_column || m.score_column === 'mean_score') &&
    Number(m.scale) === 1 && m.in_eci === 'False';
}

function nonnegative(s: string) {
  return /^\d+(?:\.\d+)?$/.test(s?.trim()) && Number.isFinite(Number(s));
}

export function chessData(data: RecordRow[], versions: RecordRow[], groups: string[]): boolean {
  if (data.length < 30 || new Set(data.map(r => r.id?.trim())).size !== data.length ||
      new Set(data.map(r => r['Model version'])).size !== data.length) return false;
  const used = new Set(data.map(r => r['Model version']));
  const included = versions.filter(v => used.has(v.model_version));
  const meta = new Map(included.map(v => [v.model_version, v]));
  if (included.length !== data.length || meta.size !== data.length) return false;
  return data.every(r => {
    const v = meta.get(r['Model version']);
    const date = r['Release date'];
    return !!r.id?.trim() && !!v?.model_group && groups.filter(g => g === v.model_group).length === 1 &&
      /^\d{4}-\d\d-\d\d$/.test(date) && date === v.date && Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date && nonnegative(r.mean_score) && nonnegative(r.stderr);
  });
}

// Keep the prior snapshot if a release, setting, score, or standard error changed.
export function retainsChess(previous: readonly unknown[][], next: readonly unknown[][], expected: number): boolean {
  const values = new Set(next.map(r => JSON.stringify(r)));
  return expected > 0 && next.length === expected && new Set(next.map(r => JSON.stringify(r.slice(0, 4)))).size === expected &&
    previous.every(r => values.delete(JSON.stringify(r)));
}
