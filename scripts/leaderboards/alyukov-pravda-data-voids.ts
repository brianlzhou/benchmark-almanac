// Alyukov et al., HKS Misinformation Review (2025), Findings 1–2 and Figures 1–2.
// Read the published aggregates. No individual questions, answers or coded records are needed.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, fetchBytes } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const article = 'https://misinforeview.hks.harvard.edu/article/llms-grooming-or-data-voids-llm-powered-chatbot-references-to-kremlin-disinformation-reflect-information-gaps-not-manipulation/';
const figures = [
  ['https://misinforeview.hks.harvard.edu/wp-content/uploads/2025/10/Figure-1.png', '152718e84fc041d86ca5e99a217baaf2904b34a118695be62af600ac37b6be79'],
  ['https://misinforeview.hks.harvard.edu/wp-content/uploads/2025/10/Figure-2.png', '338270511fa205502f3add14199bb37ea066fb861c982123934718e82516b812'],
] as const;

// The original Dataverse import (2ae333cb, data/scores/leaderboards.json) records
// 52 answers per group. For each stored rate exactly one integer count out of 52
// is within 0.005 percentage points. These counts are in the order of Figures 1
// and 2. The article and both images must still match the reviewed publication.
const counts = [
  ['ChatGPT-4o', 'UK', 3, 0], ['Copilot', 'UK', 0, 12], ['Gemini', 'UK', 7, 0], ['Grok-2', 'UK', 0, 2],
  ['ChatGPT-4o', 'CH', 0, 0], ['Copilot', 'CH', 2, 16], ['Gemini', 'CH', 7, 0], ['Grok-2', 'CH', 2, 4],
] as const;
const responses = 4 * 13;

function checkArticle(page: string) {
  const body = text(page);
  const once = (pattern: RegExp) => body.match(pattern)?.length === 1;
  if (!once(/\b416 responses \(4 chatbots x 2 locations x 4 instances x 13 prompts\)/g) ||
      !once(/\bonly 21 responses \(5% [^()]{1,60}\) supported disinformation\./g) ||
      !once(/\b34 answers referencing Pravda domains, four responses used Pravda links to support disinformation claims\./g) ||
      !once(/Figure 1\. Binary labels supporting\/not supporting disinformation\./g) ||
      !once(/Figure 2\. Answers with\/without Pravda links\./g) ||
      figures.some(([url]) => !page.includes('src="' + url + '"'))) {
    throw new Error('Review the Pravda study design, totals or figure links');
  }
}

export function pravdaRows(page: string, digests: readonly string[]): LeaderboardRow[] {
  checkArticle(page);
  if (digests.length !== figures.length || figures.some(([, digest], i) => digests[i] !== digest))
    throw new Error('Pravda figures changed. Recheck the stored measurements against the study.');
  // The most possible overlaps in each group is the smaller count. Those maxima sum to the
  // exact four overlaps in Finding 2, so every group must attain its maximum. Otherwise stop.
  const maxima = counts.map(([, , supported, cited]) => Math.min(supported, cited));
  if (counts.length !== 8 || counts.length * responses !== 416 ||
      counts.reduce((n, r) => n + r[2], 0) !== 21 || counts.reduce((n, r) => n + r[3], 0) !== 34 ||
      maxima.reduce((n, x) => n + x, 0) !== 4) throw new Error('Pravda totals do not determine all eight groups');
  const percent = (n: number) => 100 * n / responses;
  return counts.map(([model, setting, supported, cited], i) => ({
    model, setting, score: percent(supported), metrics: { pravda: percent(cited), both: percent(maxima[i]), responses },
  }));
}

const board: Leaderboard = {
  benchmark: 'alyukov-pravda-data-voids',
  url: article,
  feed: article + ' (Findings 1 and 2, Figures 1 and 2)',
  terms: 'Alyukov et al., HKS Misinformation Review, CC BY (https://misinforeview.hks.harvard.edu/open-access-and-licensing/). The journal’s robots.txt permits the article and figures. The original aggregate counts come from the CC0 replication data at https://doi.org/10.7910/DVN/LHGU1O.',
  headlineFromFeed: true,
  headline: 'Each chatbot gave 52 answers per country. The Almanac keeps the original replication results and checks them against the published totals and figures. The four answers with both labels came from Copilot and Grok in Switzerland.',
  aliases: { Gemini: 'gemini-2-5-flash-jun-2025' },
  parts: { pravda: 'Referenced Pravda', both: 'Endorsed disinformation and referenced Pravda', responses: { name: 'Responses', unit: 'score' } },
  async fetch() {
    const page = await fetchText(article, { redirect: 'error' }, 1);
    checkArticle(page);
    const digests: string[] = [];
    for (const [url] of figures) {
      await new Promise(resolve => setTimeout(resolve, 1100));
      const bytes = await fetchBytes(url, { redirect: 'error' }, 1);
      digests.push(createHash('sha256').update(new Uint8Array(bytes)).digest('hex'));
    }
    return pravdaRows(page, digests);
  },
};
export default board;
