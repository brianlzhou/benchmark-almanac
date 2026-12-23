// The project reports 11 models on the full benchmark. The training comparison
// in the same file covers 303 held-out questions and has its own Overall column.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard } from './types.ts';

const feed = 'https://ankitala.github.io/EgoChem/catalog/results.js';
const digest = '02ffe9470cf0f0ee3e9512e35342bf954bc224d5d5f35d7b1d6d44c8f3499150';
const board: Leaderboard = {
  benchmark: 'egochembench',
  url: 'https://ankitala.github.io/EgoChem/#results',
  feed,
  terms: 'The authors publish aggregate leaderboard results on their project site. The underlying dataset requires approval.',
  headline: 'Published Overall scores on 2,017 questions. The separate training comparison covers 303 held-out questions.',
  async fetch() {
    const bytes = await fetchBytes(feed, { redirect: 'error' }, 1);
    if (createHash('sha256').update(new Uint8Array(bytes)).digest('hex') !== digest)
      throw new Error('Review the changed EgoChemBench leaderboard before refreshing scores');
    // Parse the data literal without executing the project script.
    const match = new TextDecoder('utf-8', { fatal: true }).decode(bytes).match(/^window\.EgoResults = (\{[\s\S]+\});\s*$/);
    if (!match) throw new Error('Missing EgoChemBench data');
    const { models, stats } = JSON.parse(match[1]) as {
      models: { name: string; overall: number; scores: number[] }[];
      stats: { questions: number; tasks: number };
    };
    if (models.length !== 11 || stats.questions !== 2017 || stats.tasks !== 14)
      throw new Error('Unexpected EgoChemBench scope');
    return models.map(({ name, overall, scores }) => {
      if (!name || !Number.isFinite(overall) || scores.length !== stats.tasks)
        throw new Error('Invalid EgoChemBench row');
      return { model: name, score: overall, preserveSourceNumbers: true };
    });
  },
};
export default board;
