import { checkedArticle } from './checked-arxiv-article.ts';
import { publishedTables } from './published-arxiv.ts';

// Each reviewed table contributes different columns. Keep the article guard as well as
// the grid digest so changes to protocol notes and parser behavior both require review.
export async function reviewedDecemberTables(feed: string, digest: string) {
  const tables = publishedTables(await checkedArticle(feed, digest));
  return (anchor: string, grid: string, count: number) => {
    const found = tables.filter(t => t.anchor === anchor && t.digest === grid);
    if (found.length !== 1 || found[0].rows.length !== count) throw new Error('Check ' + feed + '#' + anchor);
    return found[0].rows;
  };
}
export function paperValue(s: string): number {
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/.test(s)) throw new Error('Invalid table value ' + s);
  const value = Number(s.replace(/[,%]/g, ''));
  if (!Number.isFinite(value)) throw new Error('Nonfinite paper score');
  return value;
}
export function paperRow(rows: string[][], index: number, model: string) {
  const matches = rows.filter(r => r[index] === model);
  if (matches.length !== 1) throw new Error('Missing or duplicate row for ' + model);
  return matches[0];
}
