import { pausedURL } from '../../../src/lib/source-pauses.ts';

// Exclude X and its shortener even when a proposed URL uses a subdomain or a trailing dot.
export function projectLink(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !URL.canParse(raw)) return false;
  const u = new URL(raw);
  const host = u.hostname.toLowerCase().replace(/\.+$/, '');
  return /^https?:$/.test(u.protocol) && !u.username && !u.password && !u.port &&
    !/(?:^|\.)(?:x\.com|twitter\.com|t\.co|fxtwitter\.com|vxtwitter\.com|localhost|local|internal)$/.test(host) &&
    /\.[a-z][a-z0-9-]+$/.test(host) && !pausedURL(raw);
}
