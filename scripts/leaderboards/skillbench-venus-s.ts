// SkillBench-Venus-S (Ant Group / inclusionAI): mid-task skill retrieval benchmark on 1,000 agent queries.
// Reads the evaluation table from the Skill-Venus-Embedding-0.6B Hugging Face model card (Apache 2.0).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://huggingface.co/inclusionAI/Skill-Venus-Embedding-0.6B/raw/main/README.md';

const board: Leaderboard = {
  benchmark: 'skillbench-venus-s',
  url: 'https://huggingface.co/inclusionAI/Skill-Venus-Embedding-0.6B#evaluation',
  feed: FEED,
  terms: 'Published in the Apache 2.0 inclusionAI/Skill-Venus-Embedding-0.6B Hugging Face model card.',
  static: 'paper',
  headline: 'Macro Recall@5 across 1,000 agent search queries, matching the primary metric highlighted in the model card. Hit@5 and nDCG@5 appear alongside it.',
  notModels: /^BM25$/i,
  stats: {
    hitAt5: { name: 'Hit@5', unit: '%', better: 'higher' },
    ndcgAt5: { name: 'nDCG@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const section = md.split(/## Evaluation/i)[1];
    if (!section) throw new Error('SkillBench-Venus-S: missing Evaluation section');
    const rows: LeaderboardRow[] = [];
    let inTable = false;
    for (const raw of section.split('\n')) {
      const line = raw.trim();
      if (line.startsWith('| Model |')) {
        inTable = true;
        continue;
      }
      if (!inTable) continue;
      if (!line.startsWith('|')) {
        if (rows.length) break;
        continue;
      }
      if (/^\|[\s-:|]+\|$/.test(line)) continue;
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      if (cells.length < 4) continue;
      const model = cells[0].replace(/\*\*/g, '').trim();
      const hitAt5 = Number(cells[1]);
      const recallAt5 = Number(cells[2]);
      const ndcgAt5 = Number(cells[3]);
      if (!model || !Number.isFinite(recallAt5)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(hitAt5)) metrics.hitAt5 = hitAt5;
      if (Number.isFinite(ndcgAt5)) metrics.ndcgAt5 = ndcgAt5;
      rows.push({
        model,
        score: recallAt5,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`SkillBench-Venus-S: expected at least 5 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
