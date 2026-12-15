// SkillBench-Venus-S compares retrieval on the same 1,000 queries in the model card and paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { venusNumber, venusTables } from '../lib/boards/skill-venus.ts';

const FEED = 'https://huggingface.co/inclusionAI/Skill-Venus-Embedding-0.6B/raw/main/README.md';

const board: Leaderboard = {
  benchmark: 'skillbench-venus-s',
  url: 'https://huggingface.co/inclusionAI/Skill-Venus-Embedding-0.6B#evaluation',
  feed: FEED,
  terms: 'The authors publish the Apache 2.0 Hugging Face model card and Tables 2 and 5 of the Skill-Venus paper on arXiv.',
  static: 'paper',
  headline: 'Macro Recall@5 across 1,000 queries issued by agents during tasks. Tables 2 and 5 of the paper add Hit@1, Hit@3 and two larger retrievers.',
  notModels: /^BM25$/i,
  stats: {
    hitAt1: { name: 'Hit@1', unit: '%', better: 'higher' },
    hitAt3: { name: 'Hit@3', unit: '%', better: 'higher' },
    hitAt5: { name: 'Hit@5', unit: '%', better: 'higher' },
    ndcgAt5: { name: 'nDCG@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const section = md.split(/## Evaluation/i)[1];
    if (!section) throw new Error('SkillBench-Venus-S: missing Evaluation section');
    const grid = section.split('\n').map(x => x.trim()).filter(x => x.startsWith('|'))
      .map(line => line.split('|').slice(1, -1).map(cell => cell.replace(/\*\*/g, '').trim()));
    if (grid.length !== 11 || grid[0].slice(0, 4).join('|') !==
      'Model|SkillBench-Venus-S Hit@5|SkillBench-Venus-S Recall@5|SkillBench-Venus-S nDCG@5') {
      throw new Error('Check the SkillBench-Venus-S model card');
    }
    const table = await venusTables();
    const byModel = new Map<string, string[]>();
    for (const row of table('retrieval').slice(1)) byModel.set(row[0], row.slice(1, 6));
    for (const [model, ...values] of grid.slice(2)) {
      const cells = byModel.get(model);
      if (!cells || cells.slice(2).some((x, i) => venusNumber(x) !== venusNumber(values[i]))) {
        throw new Error('SkillBench-Venus-S card and paper disagree for ' + model);
      }
    }
    if (new Set(grid.slice(2).map(r => r[0])).size !== byModel.size) throw new Error('Duplicate retriever');
    for (const row of table('sizes').slice(2)) {
      const prior = byModel.get(row[0]);
      const values = row.slice(1, 6);
      if (prior && prior.some((x, i) => x !== values[i])) throw new Error('Skill-Venus retrieval tables disagree');
      byModel.set(row[0], values);
    }
    const rows = Array.from(byModel, ([model, values]) => {
      const [hitAt1, hitAt3, hitAt5, score, ndcgAt5] = values.map(venusNumber);
      return { model, score, metrics: { hitAt1, hitAt3, hitAt5, ndcgAt5 } };
    });
    return checked(rows, 11);
  },
};

export default board;
