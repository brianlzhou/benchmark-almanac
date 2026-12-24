// A launch post can have a dated snapshot of engagement or a link from the maker confirming the post.
import tractionJson from '../../data/traction.json';

interface Post {
  url: string;
  author: string;
  posted: string;
}

type Counts = 'views' | 'likes' | 'reposts' | 'replies' | 'quotes' | 'bookmarks';
/** Without a snapshot, the maker must link to the post and every count stays unknown. */
export type Launch = Post & (
  | ({ read: null; evidence: string } & Record<Counts, null>)
  | ({ read: string; evidence?: string } & Record<Counts, number | null> & ({ views: number } | { likes: number }))
);

const BY = (tractionJson as { benchmarks: Record<string, { x?: Launch }> }).benchmarks;
/** A benchmark's launch post on X, when we found one. */
export const launchOf = (id: string): Launch | undefined => BY[id]?.x;
export const launchCount = Object.values(BY).filter((x) => x.x).length;

// A launch may cover a series. The counts belong to the post, even if its author changes handles.
const uses = new Map<string, number>();
const postId = (launch: Launch) => launch.url.slice(launch.url.lastIndexOf('/') + 1);
for (const { x } of Object.values(BY)) {
  if (x) uses.set(postId(x), (uses.get(postId(x)) ?? 0) + 1);
}
export const benchmarksPerPost = (launch: Launch) => uses.get(postId(launch)) ?? 0;

/** A count as people read it on X: 872,260 -> "872K", 1,240,000 -> "1.2M", 950 -> "950". */
export function compact(n: number): string {
  if (n >= 1e6) return `${Number((n / 1e6).toFixed(n >= 1e7 ? 0 : 1))}M`;
  if (n >= 1e3) return `${Number((n / 1e3).toFixed(n >= 1e4 ? 0 : 1))}K`;
  return String(n);
}
