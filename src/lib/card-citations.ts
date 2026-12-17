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

/** Keep a report's breakdown together, even if the launch post also cites
 * that benchmark. Only distinct benchmarks absent from the launch count as additions. */
export function reportAdditions(launch: readonly CardResult[], report: readonly CardResult[]) {
  const head = new Set(launch.map((r) => r.benchmark));
  const measured = new Set([...launch, ...report].filter((r) => r.measure).map((r) => r.benchmark));
  const extraIds = new Set(report.map((r) => r.benchmark).filter((id) => !head.has(id)));
  const shown = report.filter((r) => extraIds.has(r.benchmark) || measured.has(r.benchmark));
  return { extraIds, shown };
}
