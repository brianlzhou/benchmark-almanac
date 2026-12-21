import type { Leaderboard } from './types.ts';
import { benchmark, datasetRepo, spaceRepo, factualResults } from '../lib/boards/open-factual-ai-text-humanizer.ts';
import { fetchText, today } from '../lib/util.ts';

const hub = 'https://huggingface.co';
const space = 'spaces/' + spaceRepo;
const dataset = 'datasets/' + datasetRepo;

// Resolve each public revision before reading its aggregate file. Only the two fixed paths below are data sources.
async function revision(repo: string, file: string) {
  const data = JSON.parse(await fetchText(hub + '/api/' + repo, { credentials: 'omit', redirect: 'error' }, 1));
  if (data.id !== repo.slice(repo.indexOf('/') + 1) || data.private !== false || data.disabled !== false ||
      data.gated !== false || data.cardData?.license !== 'apache-2.0' || typeof data.sha !== 'string' || !/^[a-f0-9]{40}$/.test(data.sha) ||
      !data.siblings?.some((item: { rfilename: string }) => item.rfilename === 'data/' + file))
    throw new Error('Review the public benchmark release for ' + repo);
  return data.sha as string;
}

async function snapshot(retrieved: string) {
  const boardRev = await revision(space, 'leaderboard.json');
  const dataRev = await revision(dataset, 'results.jsonl');
  const board = await fetchText(hub + '/' + space + '/resolve/' + boardRev + '/data/leaderboard.json', { credentials: 'omit' }, 1);
  const rows = await fetchText(hub + '/' + dataset + '/resolve/' + dataRev + '/data/results.jsonl', { credentials: 'omit' }, 1);
  return factualResults(board, rows, dataRev, retrieved);
}

export default {
  benchmark, url: hub + '/' + space, feed: hub + '/api/' + space,
  terms: 'Victor Kuznetsov publishes both aggregate releases under Apache 2.0 on Hugging Face.',
  headline: 'The almanac counts the English posts that kept every number after one rewrite, out of 12. The publisher reports the multilingual and API checks separately.',
  stats: {
    allNli: { name: 'Meaning across 28 texts', unit: 'score', better: 'higher', note: 'Bidirectional natural language inference score for all nine languages, from 0 to 1.' },
    nonEnNli: { name: 'Meaning outside English', unit: 'score', better: 'higher', note: 'One pooled score from 0 to 1 for eight languages. The release omits separate language scores.' },
  },
  async fetch() { return (await snapshot(today())).rows; },
  fetchWithTables(_resolve, retrieved) { return snapshot(retrieved); },
} satisfies Leaderboard;
