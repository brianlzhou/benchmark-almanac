const counts = ['views', 'likes', 'reposts', 'replies', 'quotes', 'bookmarks'] as const;

function day(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

/** A maker's own release can identify a launch without a snapshot of its engagement. */
export function launchError(x: Record<string, unknown>): string | undefined {
  const post = typeof x.url === 'string' && /^https:\/\/x\.com\/(\w{1,15})\/status\/([1-9]\d{0,18})$/.exec(x.url);
  if (!post) return 'has no X post address';
  if (x.author !== '@' + post[1]) return 'needs the author from the post address';
  // The high bits of a post ID give its UTC timestamp. They cannot verify its contents.
  const date = new Date(Number(BigInt(post[2]) >> 22n) + 1288834974657);
  if (x.posted !== date.toISOString().slice(0, 10)) return 'needs the UTC date of the post';
  for (const key of counts) {
    const n = x[key];
    if (n !== null && !(typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)) return key + ' must be a count or null';
  }
  if (x.read === null) {
    if (counts.some(key => x[key] !== null)) return 'needs the day the counts were read';
    if (x.evidence === undefined) return 'needs a link to the maker’s announcement';
  } else {
    if (!day(x.read) || x.read < x.posted) return 'needs a valid read date on or after the post';
    if (x.views === null && x.likes === null) return 'needs views or likes for a measured post';
  }
  if (x.evidence !== undefined) {
    if (typeof x.evidence !== 'string' || !URL.canParse(x.evidence)) return 'needs a valid evidence link';
    const url = new URL(x.evidence);
    if (url.protocol !== 'https:' || url.username || url.password ||
        /(^|\.)(x\.com|twitter\.com|t\.co)\.?$/.test(url.hostname)) return 'needs an independent HTTPS evidence link';
  }
}
