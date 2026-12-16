// arXiv updates its header independently of the paper. Keep all article bytes in
// the check, including captions, protocol notes and numbers outside the tables.
import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { paperHtml } from './arxiv-throttled.ts';

export async function checkedArticle(url: string, digest: string): Promise<string> {
  if (!/^https:\/\/arxiv\.org\/html\/\d{4}\.\d{4,5}v\d+$/.test(url)) throw new Error('Use the reviewed arXiv revision');
  const html = await paperHtml(url);
  const article = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/gi);
  if (article?.length !== 1 || createHash('sha256').update(article[0]).digest('hex') !== digest) {
    throw new Error('Review the changed arXiv article and its scoring protocol');
  }
  return article[0];
}

export async function checkedArticleRows(url: string, digest: string, rows: LeaderboardRow[]): Promise<LeaderboardRow[]> {
  await checkedArticle(url, digest);
  return rows.map(row => ({ ...row, ...(row.metrics ? { metrics: { ...row.metrics } } : {}) }));
}
