// The Holistic Agent Leaderboard (HAL, Princeton), which runs agents on benchmarks it mostly didn't make, in its own
// open harness. Each benchmark has a server-rendered page with one table: Rank | Scaffold | Primary Model (on some
// pages "Models") | Verified | Accuracy | Cost (USD) | Runs | Traces. Accuracy (0 to 100, sometimes followed by a note
// on manual validation) is the score and the scaffold the harness. The cost column is the total for the run, but the
// site warned on 2026-10-05 that some rows, not all, count each API response twice, so it is not kept until HAL
// re-derives it. Model names may end in a release note ("Claude Sonnet 4.5 (September 2025)"), which is dropped.
// core-bench.ts reads HAL's CORE-Bench board this way, and `withHal` adds HAL's runs beside a benchmark's own board.
import type { BoardSource, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { num, tables, text } from '../html.ts';

export const HAL_TERMS =
  'Server-rendered public page of the Princeton HAL project; the site has no robots.txt restrictions or terms, and the HAL harness is open source.';
export const halUrl = (slug: string) => `https://hal.cs.princeton.edu/${slug}`;
export const halSource = (slug: string): BoardSource => ({
  name: 'Holistic Agent Leaderboard (HAL)',
  url: halUrl(slug),
  feed: `${halUrl(slug)} (leaderboard table)`,
  terms: HAL_TERMS,
});

const RELEASE_NOTE = /\s*\((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\)$/;
// HAL calls two models "DeepSeek R1" and tells them apart only by the release note, so those names keep it, and every
// board that reads HAL maps them with HAL_ALIASES. (Until 2026-12-05 the note was dropped and CORE-Bench credited the
// January model's runs to the May one.)
const KEEP_NOTE = new Set(['DeepSeek R1']);
export const HAL_ALIASES: Record<string, string> = {
  'DeepSeek R1 (January 2025)': 'deepseek-r1',
  'DeepSeek R1 (May 2025)': 'deepseek-r1-may-2025',
};

/** Every row of one HAL benchmark page, such as `halRows('usaco')`. */
export async function halRows(slug: string): Promise<LeaderboardRow[]> {
  const t = tables(await fetchText(halUrl(slug))).find(
    (x) => /^Scaffold/.test(x[0]?.[1]?.text ?? '') && /^(?:Primary Model|Models?)\b/.test(x[0]?.[2]?.text ?? ''),
  );
  if (!t) throw new Error(`HAL ${slug} table not found`);
  const head = t[0].map((c) => c.text);
  const iScore = head.findIndex((h) => /^Accuracy/.test(h));
  const iVerified = head.findIndex((h) => /^Verified/.test(h));
  const iRuns = head.findIndex((h) => /^Runs/.test(h));
  const iTraces = head.findIndex((h) => /^Traces/.test(h));
  if (iScore < 0) throw new Error(`HAL ${slug} table has no Accuracy column`);
  const rows: LeaderboardRow[] = [];
  for (const r of t.slice(1)) {
    const scaffold = text(r[1]?.html.match(/<a\b[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? '');
    const submitter = r[1]?.text.match(/Submitted by\s+(.+?)(?:\s+Download\b|\s+Pareto\b|$)/i)?.[1]?.trim();
    const full = text(r[2]?.html.match(/<a\b[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? r[2]?.text ?? '');
    const base = full.replace(RELEASE_NOTE, '');
    const model = KEEP_NOTE.has(base) ? full : base;
    const score = num(r[iScore]?.text);
    if (!model || score === undefined) continue;
    const verified = iVerified >= 0 && r[iVerified]?.text.includes('✓') ? true : undefined;
    const runs = iRuns >= 0 ? num(r[iRuns]?.text) : undefined;
    const traceHref = iTraces >= 0 ? r[iTraces]?.html.match(/<a\b[^>]*href="([^"]+)"/i)?.[1] : undefined;
    const link = traceHref && /^https?:\/\//i.test(traceHref) ? traceHref : undefined;
    rows.push({
      model,
      score,
      harness: scaffold || undefined,
      ...(submitter ? { submitter } : {}),
      ...(verified ? { verified } : {}),
      ...(runs !== undefined && runs > 0 ? { trials: runs } : {}),
      ...(link ? { link } : {}),
    });
  }
  if (!rows.length) throw new Error(`no rows in the HAL ${slug} table`);
  return rows;
}

/**
 * The board with HAL's runs of the same test added, each row tagged `source: 'hal'`. Only for a fully open test that
 * HAL runs on the same task set and headline measure as the board. Either source failing fails the read, so the sync
 * keeps the last rows of both.
 */
export function withHal(board: Leaderboard, slug: string): Leaderboard {
  const own = board.fetch.bind(board);
  return {
    ...board,
    aliases: { ...HAL_ALIASES, ...board.aliases },
    sources: { ...board.sources, hal: halSource(slug) },
    async fetch() {
      const [mine, theirs] = await Promise.all([own(), halRows(slug)]);
      return [...mine, ...theirs.map((r) => ({ ...r, source: 'hal' }))];
    },
  };
}
