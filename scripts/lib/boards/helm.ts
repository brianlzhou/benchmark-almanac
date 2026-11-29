// Stanford HELM's independent runs of a public test that another board also ranks. For a fully open test
// (public questions and an open grader), HELM runs every model itself in its own harness and publishes the
// results alongside observed inference time and output tokens in the public crfm-helm-public bucket.
import type { BoardSource, BoardStat, Leaderboard } from '../../leaderboards/types.ts';
import { HELM_ALIASES, HELM_TERMS, helmFeed, helmRows, type HelmTable } from '../../leaderboards/helm-capabilities.ts';

export interface HelmRuns {
  /** Public HELM leaderboard page URL for this benchmark or suite. */
  url: string;
  /** HELM bucket project, group file, table title, column header and scale. */
  table: HelmTable;
  /** Set false when this HELM suite table does not publish observed inference time. */
  latency?: boolean;
  /** Extra stats to declare beside HELM's observed inference time. */
  stats?: Record<string, BoardStat>;
}

export const helmSource = (url: string, table: HelmTable): BoardSource => ({
  name: 'Stanford HELM',
  url,
  feed: helmFeed(table),
  terms: HELM_TERMS,
});

const LATENCY_STAT: BoardStat = { name: 'Observed inference time', unit: 'seconds', better: 'lower' };

/** The board with Stanford HELM's independent runs added. Either source failing fails the read. */
export function withHelm(board: Leaderboard, h: HelmRuns): Leaderboard {
  const own = board.fetch.bind(board);
  const addLatency = h.latency !== false && !(board.stats && 'latency' in board.stats);
  const mergedStats = {
    ...(addLatency ? { latency: LATENCY_STAT } : {}),
    ...h.stats,
    ...board.stats,
  };
  const out: Leaderboard = {
    ...board,
    ...(Object.keys(mergedStats).length ? { stats: mergedStats } : {}),
    aliases: { ...HELM_ALIASES, ...board.aliases },
    sources: { ...board.sources, helm: helmSource(h.url, h.table) },
    async fetch() {
      const [mine, theirs] = await Promise.all([own(), helmRows(h.table)]);
      if (board.parts) out.parts = { ...board.parts, ...out.parts };
      if (!theirs.length) throw new Error(`HELM ${h.table.project}/${h.table.group} has no rows on ${h.table.column}`);
      return [...mine, ...theirs.map((r) => ({ ...r, source: 'helm' }))];
    },
  };
  return out;
}
