// Epoch's proofbench_external.csv mixes the archived v1 board and the v1.1
// regrade. Both use the same source URL, even for v1-only results.
// Compare unmarked runs against both native Vals boards, never the URL alone.
type NativeRow = [string, string, unknown, unknown, number, unknown, unknown, unknown, { latency?: number }?];
export type ProofShard = { rows: NativeRow[] };
export const proofFile = 'proofbench_external.csv';
export const proofSource = 'https://www.vals.ai/benchmarks/proof_bench';

export function proofBenchEdition(
  row: Record<string, string>, model: string | undefined, shard: ProofShard,
): string | undefined {
  if (row.Source !== proofSource || !model || !row.Accuracy?.trim()) return;
  const accuracy = Number(row.Accuracy);
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1) return;
  const note = row.Notes?.trim();
  if (note) {
    if (/^ProofBench v1\.0-era\b/i.test(note)) return 'proofbench';
    if (/^ProofBench v1\.1 re[-\s]?grade\b/i.test(note)) return 'proofbench-1-1';
    return;
  }
  const latency = Number(row['Latency (seconds)']);
  if (!Number.isFinite(latency) || latency <= 0) return;
  const matches = shard.rows.filter(([id, entry, , , score, , , , metrics]) => {
    if ((id !== 'proofbench' && id !== 'proofbench-1-1') || entry !== model ||
        Math.abs(score - accuracy * 100) > 1e-8) return false;
    // Vals rounds latency in seconds to five significant digits.
    const seconds = metrics?.latency;
    return seconds !== undefined && seconds > 0 && Number(latency.toPrecision(5)) === seconds;
  });
  return matches.length === 1 ? matches[0][0] : undefined;
}

// A partial feed must not remove a previous copy. Count repeated rows too.
export function retainsProofRuns(previous: unknown[][], next: unknown[][]): boolean {
  const copies = new Map<string, number>();
  for (const row of next) {
    const key = JSON.stringify(row);
    copies.set(key, (copies.get(key) ?? 0) + 1);
  }
  for (const row of previous) {
    const key = JSON.stringify(row);
    const count = copies.get(key);
    if (!count) return false;
    copies.set(key, count - 1);
  }
  return true;
}
