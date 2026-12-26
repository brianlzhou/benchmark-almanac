import type { EpochRow } from './epoch-provenance.ts';

type Raw = Record<string, string>;
export type TerminalShard = { rows: [string, string, unknown, string | null, number, string | null, ...unknown[]][] };
export const terminalName = 'Terminal Bench';
export const terminalFile = 'terminalbench_external.csv';
const v1 = 'terminal-bench', v2 = 'terminal-bench-2-0';
const source = 'https://www.tbench.ai/leaderboard/terminal-bench/';
const september = 'kimi-k2-sep-2025';
const july = 'kimi-k2-jul-2025';
const kimi = [
  { id: 'recE77NwwL0EUyZ8C', agent: 'Terminus 2', accuracy: 0.277902621723 },
  { id: 'recrMHVuQYDBd8BrS', agent: 'OpenHands', accuracy: 0.267415730337 },
];

export const isTerminal = (r: EpochRow) => r[0] === v1 || r[0] === v2;

// Model and run dates can predate an edition. The December export explicitly
// links 57 such rows to 2.0. Never infer the edition from a November cutoff.
function edition(r: Raw) {
  const tags = [r.Source, r['Source Link'], r['Source link']].map(s => s?.trim()).filter(Boolean);
  if (r.Notes?.trim()) return;
  if (!tags.length) return 'unsourced';
  if (tags.every(s => s === source + '2.0' || s === 'Terminal-Bench v2 Leaderboard')) return v2;
  if (tags.every(s => s === source + '1.0' || s === 'Terminal-Bench v1 Leaderboard')) return v1;
}

export function terminalExpected(header: Raw, data: Raw[]) {
  if (header.benchmark !== terminalName || header.source_file !== terminalFile ||
      header.score_column !== 'Accuracy mean' || Number(header.scale) !== 1 || !data.length ||
      new Set(data.map(r => r.id)).size !== data.length) return 0;
  let count = 0;
  for (const r of data) {
    const value = r['Accuracy mean']?.trim();
    if (!r.id?.trim() || !r.Agent?.trim() || !edition(r) || !value ||
        !/^(?:0|1)(?:\.\d+)?$/.test(value) || Number(value) > 1) return 0;
    // The native board already lists this multi-model Warp run. Epoch gives
    // no model, so it cannot supply a separate model observation.
    if (!r['Model version']?.trim()) {
      if (r.id !== 'recfdpeJOkmpBb3Fx' || r.Agent !== 'Warp' || r['Model Org'] !== 'Multiple' ||
          edition(r) !== v2 || Number(value) !== 0.612) return 0;
      continue;
    }
    count++;
  }
  return count;
}

// Only these two source IDs have a reviewed Kimi correction. Both publisher
// rows name moonshotai/Kimi-K2-Instruct-0905. Keep their original run dates
// on the direct board and use the checkpoint's release date on the copies.
export function terminalCopy(r: Raw, copy: EpochRow, shard: TerminalShard): EpochRow | undefined {
  const id = edition(r);
  if (!id || copy[3] !== r.Agent || copy[4] !== Math.round(Number(r['Accuracy mean']) * 10000) / 100) return;
  if (id === 'unsourced') return copy[7] === 'unknown' && !copy[8] ? copy : undefined;
  if (copy[7] !== 'board') return;
  const result: EpochRow = [...copy];
  result[0] = id;
  const pin = kimi.find(entry => entry.id === r.id);
  if (pin) {
    if (id !== v2 || r['Model version'] !== 'Kimi-K2-Instruct' || r.Agent !== pin.agent ||
        Number(r['Accuracy mean']) !== pin.accuracy || copy[1] !== july || copy[5] !== '2025-07-12' ||
        shard.rows.filter(row => row[0] === v2 && row[1] === september && row[3] === pin.agent &&
          row[4] === copy[4] && row[5] === '2025-09-05').length !== 1) return;
    result[1] = september;
    result[5] = '2025-09-05';
  }
  return result;
}

// Check every previous tuple, allowing the one-time migration only when the
// explicit URL and a unique direct 2.0 observation agree. Unsourced rows
// retain their prior placement and provenance. No new unsourced rows.
export function retainsTerminal(previous: EpochRow[], next: EpochRow[], shard: TerminalShard): boolean {
  const pending = new Map(next.map(r => [JSON.stringify(r), r]));
  if (!next.length || pending.size !== next.length) return false;
  for (const row of previous) {
    const key: EpochRow = [...row];
    if (row[0] === v1 && row[7] === 'board' && row[8] === source + '2.0') {
      key[0] = v2;
      if (row[1] === july && row[5] === '2025-07-12' &&
          kimi.some(p => p.agent === row[3] && Math.round(p.accuracy * 10000) / 100 === row[4])) {
        key[1] = september;
        key[5] = '2025-09-05';
      }
      if (shard.rows.filter(r => r[0] === v2 && r[1] === key[1] && r[3] === key[3] &&
          Math.round(r[4] * 100) / 100 === key[4]).length !== 1) return false;
    }
    if (!pending.delete(JSON.stringify(key))) return false;
  }
  return [...pending.values()].every(r => r[7] === 'board');
}
