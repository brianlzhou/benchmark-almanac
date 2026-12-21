import { pausedBoard } from './source-pauses.ts';

export type BoardKind = 'live' | 'paper' | 'paused' | 'stopped' | 'none';
export interface BoardRead {
  url?: string;
  feed?: string;
  retrieved?: string;
  static?: 'paper';
  sources?: Record<string, unknown>;
  failed?: { date: string; error: string };
  local?: boolean;
}

export const STOPPED_AFTER = 7;

export function daysSinceRead(board: BoardRead, lastSync?: string | null) {
  if (!lastSync || !board.retrieved) return 0;
  return Math.max(0, Math.round((Date.parse(lastSync) - Date.parse(board.retrieved)) / 86_400_000));
}

// A deliberate pause applies immediately. For failures and local readers the
// threshold is relative to the last sync, so the same snapshot always agrees.
export function boardKindOf(board?: BoardRead, lastSync?: string | null, id?: string): BoardKind {
  if (!board) return 'none';
  if (pausedBoard(board, id)) return 'paused';
  if ((board.failed || board.local) && daysSinceRead(board, lastSync) >= STOPPED_AFTER) return 'stopped';
  // A fixed paper can also have an active feed of results from later runs.
  return board.static === 'paper' && !board.sources ? 'paper' : 'live';
}
