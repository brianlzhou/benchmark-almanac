// A separate, read-only review of one-board sightings. The existing queue owns all scoring and promotion.
import { boardKindOf, type BoardRead } from '../../../src/lib/board-updates.ts';
import { mockLeaderboard } from '../../../src/lib/score-eligibility.ts';
import { daysAgo } from '../util.ts';
import { COPY } from './labs.ts';
import { modelKey } from './models.ts';

type Label = { name: string; aliases?: readonly string[] };
interface Input {
  updated: string;
  seen: Record<string, readonly string[]>;
  items: readonly { key: string; name: string }[];
  dismissed?: readonly { key: string; name: string }[];
  labels: readonly Label[];
  boards: Record<string, BoardRead>;
  categories: ReadonlyMap<string, string>;
  aliases: Record<string, Record<string, string>>;
  others: readonly (readonly [string, string, ...unknown[]])[];
  known: (name: string) => boolean;
}
const day = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
// Avoid sensitive sources even when a general category is assigned to the board.
const outOfScope = /(?:^|-)(?:erp-benchmark|omol25|clinical|kaggle|malware|exploit|weapon|security|jailbreak|harmful|hacking)(?:-|$)/i;
const words = (s: string) => s.toLowerCase().match(/[a-z]+|\d+(?:\.\d+)*/g) ?? [];
// Require a family already present in the catalog. Keep decimal boundaries to distinguish K3.2 and K32.
function family(tokens: string[]) {
  const head = tokens.slice(0, 2).filter(t => /^[a-z]+$/.test(t));
  return head.join('').length >= 4 ? head.join(' ') : '';
}
// Use the board reader's normalization for membership and duplicate suppression.
const boardKey = (s: string) => modelKey(s.replace(/\s*\([^)]*\)\s*$/, '').trim());
function shortened(a: string[], b: string[]) {
  let i = 0;
  for (const word of b) if (word === a[i]) i++;
  return i === a.length;
}
export function pendingModelWatch(x: Input) {
  if (!day(x.updated)) throw new Error('Missing model discovery snapshot date');
  const from = daysAgo(3, new Date(x.updated));
  const seen = new Set(x.seen.boards ?? []);
  const pending = new Map<string, string>();
  for (const entry of x.seen['boards:pending'] ?? []) {
    const [date, key, extra] = entry.split(':');
    if (!day(date) || !key || extra !== undefined || !seen.has(key)) continue;
    // A duplicate must never renew an older sighting.
    if (!pending.has(key) || date < pending.get(key)!) pending.set(key, date);
  }
  const skip = new Set([...x.items, ...(x.dismissed ?? [])].flatMap(f => [f.key, modelKey(f.name), boardKey(f.name)]));
  const families = new Map<string, string[][]>();
  for (const m of x.labels) for (const name of [m.name, ...(m.aliases ?? [])]) {
    skip.add(modelKey(name));
    if (name.includes('/')) continue;
    const tokens = words(name), key = family(tokens);
    if (key) {
      if (!families.has(key)) families.set(key, []);
      families.get(key)!.push(tokens);
    }
  }
  const groups = new Map<string, { boards: Set<string>; raw: Set<string> }>();
  for (const [id, raw] of x.others) {
    const key = boardKey(raw);
    if (!pending.has(key) || skip.has(key)) continue;
    if (!groups.has(key)) groups.set(key, { boards: new Set(), raw: new Set() });
    const g = groups.get(key)!;
    g.boards.add(id);
    g.raw.add(raw);
  }
  const review = [];
  for (const [key, g] of groups) {
    const firstSeen = pending.get(key)!;
    if (firstSeen < from || firstSeen > x.updated || g.boards.size !== 1) continue;
    const [board] = g.boards, source = x.boards[board], category = x.categories.get(board);
    if (!category || outOfScope.test(board) || ['safety-alignment', 'bio-chem', 'cyber'].includes(category) || mockLeaderboard(board) ||
        !source?.retrieved || !day(source.retrieved) || source.retrieved < from || source.retrieved > x.updated ||
        source.failed || boardKindOf(source, x.updated, board) !== 'live') continue;
    const printed = [...g.raw].sort();
    // A parenthetical can be a harness, owner or checkpoint. Strip only common effort labels here.
    const names = printed.map(s => s.replace(/\s*\((?:low|medium|high|xhigh|max)\)\s*$/i, '').trim());
    const name = names[0], tokens = words(name);
    if (COPY.test(name) || /(?:^|[ _-])(?:\d+[- ]?bit|uncensored|jailbreak|malware|exploit|payload)(?:$|[ _-])/i.test(name)) continue;
    if (names.some(n => !/^[a-z][a-z0-9 ._-]{2,70}$/i.test(n) || words(n).join(' ') !== tokens.join(' '))) continue;
    if (!/(?:\d+\.\d+|(?:^|[ _-])v\d+)\b/i.test(name) ||
        /(?:\d+(?:\.\d+)?[bmt]\b|[0-9]{4}|(?:^|[ _-])(?:team|submission|latest|fast|thinking|free|fine[ -]?tune|router|harness|agent|bot|preview[ -]?run)(?=$|[ _-]))/i.test(name)) continue;
    if ([...printed, ...names].some(n => x.known(n)) ||
        Object.keys(x.aliases[board] ?? {}).some(n => boardKey(n) === key || printed.includes(n))) continue;
    const relatives = families.get(family(tokens));
    if (!relatives || relatives.some(t => shortened(tokens, t)) ||
        (/\b1\.0$/.test(name) && x.known(name.slice(0, -3).trim()))) continue;
    review.push({ key, name, firstSeen, board, boardRead: source.retrieved, printed });
  }
  return { purpose: 'Manual review only. A board label does not establish a release.', asOf: x.updated,
    review: review.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0) };
}
