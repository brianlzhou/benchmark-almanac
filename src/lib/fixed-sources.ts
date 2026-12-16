import type { BoardKind } from './board-updates.ts';
import { otherCitations, reportSources } from './fixed-citations.ts';

type Board = { static?: 'paper'; url: string };

export function fixedSource(id: string, board?: Board): 'paper' | 'report' | undefined {
  if (board?.static !== 'paper') return undefined;
  return reportSources.get(id) === board.url ? 'report' : 'paper';
}

export function fixedTitle(name: string, source: 'paper' | 'report'): string {
  return `the ${name.replace(/^The /, '')} ${source}`;
}

/** Keep the publisher's name in chart credits, links, downloads and data tables. */
export function namedSource(host: string | undefined, fixed: ReturnType<typeof fixedSource>) {
  if (!host) return undefined;
  // The legacy paper flag also covers frozen standings. Only change reviewed reports.
  const kind = fixed === 'report' ? 'report' : 'leaderboard';
  const title = `${host}’s ${kind}`;
  const preposition = kind === 'report' ? 'in' : 'on';
  return { title, short: `${host} ${kind}`, preposition, location: `${preposition} ${title}` };
}

export function citationLabel(id: string, url: string): 'Paper' | 'Report' | 'Methodology' | 'Poster' {
  const other = otherCitations.get(id);
  if (other?.url === url) return other.label;
  return reportSources.get(id) === url ? 'Report' : 'Paper';
}

export function boardLabel(id: string, kind: BoardKind, board?: Board): string {
  if (kind === 'paused') return 'Paused';
  if (kind === 'stopped') return 'Stopped';
  if (kind === 'paper') return fixedSource(id, board) === 'report' ? 'Report' : 'Paper';
  return kind === 'live' ? 'Live' : 'No board';
}
