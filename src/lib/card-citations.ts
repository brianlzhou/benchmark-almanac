import type { Card, CardResult } from './types.ts';

export interface CardCitation {
  card: Card;
  results: CardResult[];
}

/** A card cites each benchmark once, even when it reports several measures.
 * Keep cards in input order (oldest first) and results in their printed order. */
export function citationsByBenchmark(cards: readonly Card[]): Map<string, CardCitation[]> {
  const byBenchmark = new Map<string, CardCitation[]>();
  for (const card of cards) {
    for (const [id, results] of Map.groupBy(card.results, (r) => r.benchmark)) {
      const citations = byBenchmark.get(id) ?? [];
      citations.push({ card, results });
      byBenchmark.set(id, citations);
    }
  }
  return byBenchmark;
}

export function reportedCount(citations: readonly CardCitation[]): number {
  return citations.reduce((n, c) => n + c.results.filter((r) => Number.isFinite(r.score)).length, 0);
}

/** Detail tables put the newest document first, with one row per measurement or mention. */
export function citationRows(citations: readonly CardCitation[]) {
  return citations.slice().reverse().flatMap(({ card, results }) => results.map((result) => ({ card, result })));
}

// A product or harness can have a published result without a comparable model score.
// A mention alone should never send readers to a table of empty cells.
export function reportedSection(launches: readonly CardCitation[], documents: readonly CardCitation[]) {
  const sections = [
    { citations: launches, href: '#launch-results' },
    { citations: documents, href: '#document-results' },
  ] as const;
  for (const { citations, href } of sections) {
    if (citations.some(({ results }) => results.some(r => Number.isFinite(r.score) && !r.measure))) {
      return { href, measuresOnly: false };
    }
  }
  for (const { citations, href } of sections) {
    if (reportedCount(citations)) return { href, measuresOnly: true };
  }
  return undefined;
}

/** Keep a report's breakdown together, even if the launch post also cites
 * that benchmark. Only distinct benchmarks absent from the launch count as additions. */
export function reportAdditions(launch: readonly CardResult[], report: readonly CardResult[]) {
  const head = new Set(launch.map((r) => r.benchmark));
  const measured = new Set([...launch, ...report].filter((r) => r.measure).map((r) => r.benchmark));
  const extraIds = new Set(report.map((r) => r.benchmark).filter((id) => !head.has(id)));
  const shown = report.filter((r) => extraIds.has(r.benchmark) || measured.has(r.benchmark));
  return { extraIds, shown };
}

/** Count distinct benchmarks across settings. An addendum only covers changes. */
export function compareCitations(card: Card, previous?: Card, addendum = false) {
  const now = new Set(card.results.map(r => r.benchmark));
  const prior = new Set(previous?.results.map(r => r.benchmark));
  const added = new Set(previous ? [...now].filter(id => !prior.has(id)) : []);
  const dropped = addendum ? [] : [...prior].filter(id => !now.has(id));
  return { previous, added, dropped };
}
