// Leaderboards the almanac links to but does not read, and why. A benchmark page with no scores names the
// reason and sends the reader to the live board.
const BY_HOST: Record<string, string> = {
  'yupp.ai': 'Yupp blocks automated reading, so we link to its board instead.',
  'artificialanalysis.ai': 'Artificial Analysis allows reuse of only its index numbers, so we link to its board instead.',
};

export function host(url: string | undefined): string {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export const unreadWhy = (url: string | undefined) => BY_HOST[host(url)];

/**
 * What a benchmark's leaderboard link really points to. Some benchmarks keep their table in a paper or a repository's
 * README rather than on a leaderboard site, so pages call those a results table, not a live leaderboard.
 */
export function boardLinkKind(url: string | undefined): 'live' | 'readme' | 'paper' {
  if (!url) return 'live';
  if (/arxiv\.org|aclanthology\.org|openreview\.net|doi\.org|proceedings\.|\.pdf(?:[#?]|$)/i.test(url)) return 'paper';
  if (/github\.com\/[^/]+\/[^/#?]+\/?(?:[#?].*)?$|github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/|readme/i.test(url)) return 'readme';
  return 'live';
}

/** The words for a link to a benchmark's leaderboard: "See the live leaderboard on lmarena.ai", or its results table. */
export function boardLinkText(url: string | undefined): string {
  const kind = boardLinkKind(url);
  if (kind === 'paper') return 'See the results table in its paper';
  if (kind === 'readme') return `See the results table on ${host(url) === 'github.com' ? 'GitHub' : host(url)}`;
  return `See the live leaderboard on ${host(url)}`;
}
