import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { boundedNumber, publishedGrid, requireTable } from '../lib/boards/published-grid.ts';

const paper = '2612.23599';
const feed = 'https://arxiv.org/html/' + paper;
const agents = ['Filesystem', 'Hybrid', 'Neo4j-capable'];
const products = [
  ['github', 'GitHub Docs', 197], ['prisma', 'Prisma', 125],
  ['supabase', 'Supabase', 52], ['tailwind', 'Tailwind CSS', 93],
] as const;
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  citationRecall: { name: 'Final-citation Recall@10', unit: '%', better: 'higher' },
  generationTokens: {
    name: 'Generation tokens per question', unit: 'tokens', better: 'lower',
    note: 'Includes input, cached input and output. Excludes indexing, graph ingestion and judging.',
  },
};
for (const [key, name] of products) {
  parts[key] = { name, group: 'Weighted aspect coverage', unit: '%' };
  stats[key + 'Recall'] = { name: name + ' citation Recall@10', unit: '%', better: 'higher' };
  stats[key + 'Ndcg'] = { name: name + ' citation nDCG@10', unit: 'score', better: 'higher' };
  stats[key + 'Tokens'] = { name: name + ' generation tokens per question', unit: 'tokens', better: 'lower' };
  stats[key + 'Invalid'] = { name: name + ' invalid episodes', unit: 'count', better: 'lower' };
}

// The site's tokens column is output only. The paper reports input and output together.
function generationTokens(cell: string) {
  requireTable(/^\d{1,3},\d{3}$/.test(cell), paper);
  return Number(cell.replace(',', ''));
}

export default {
  benchmark: 'docsqa', static: 'paper', feed, url: feed + '#S4.T2', terms: PAPER_TERMS,
  harnesses: 'system', parts, stats,
  headline: 'Table 2 reports weighted aspect coverage across 467 questions. Three agents use GPT-5.6 Luna with different retrieval tools. Invalid episodes score zero.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    const main = publishedGrid(html, paper, 'S4.T2', 'Agent results over 467 questions per configuration', 4, 4);
    const split = publishedGrid(html, paper, 'A4.T7', 'Product-level agent results', 13, 7);
    requireTable(html.includes('gpt-5.6-luna') && main[0].join('|') === 'Agent|WAC|Recall@10|Tokens' &&
      split[0].join('|') === 'Product|Agent|WAC|Recall@10|nDCG@10|Tokens|Invalid', paper);
    return main.slice(1).map(([agent, wac, recall, tokens], i) => {
      requireTable(agent === agents[i], paper);
      const metrics: Record<string, number> = { citationRecall: boundedNumber(recall), generationTokens: generationTokens(tokens) };
      for (const [index, [key, name, n]] of products.entries()) {
        const [product, short, rate, cited, ndcg, usage, invalid] = split[1 + index * agents.length + i];
        const missed = /^(\d+)\/(\d+)$/.exec(invalid);
        requireTable(product === name && short === agent.replace('-capable', '') && missed && Number(missed[2]) === n, paper);
        metrics[key] = boundedNumber(rate);
        metrics[key + 'Recall'] = boundedNumber(cited);
        metrics[key + 'Ndcg'] = boundedNumber(ndcg, 1);
        metrics[key + 'Tokens'] = generationTokens(usage);
        metrics[key + 'Invalid'] = boundedNumber(missed[1], n);
      }
      return { model: 'GPT-5.6 Luna', harness: 'DocsQA ' + agent, score: boundedNumber(wac), trials: 1, metrics };
    });
  },
} satisfies Leaderboard;
