import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://scivideobench.github.io/';
const FEED = 'https://scivideobench.github.io/';

interface SciVideoEntry {
  model: string;
  overall: number;
  physics?: number;
  chemistry?: number;
  biology?: number;
  medicine?: number;
  conceptual?: number;
  hypothetical?: number;
  quantitative?: number;
}

const board: Leaderboard = {
  benchmark: 'scivideobench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'InternVL-3-2B-Instruct': 'internvl3-2b',
    'InternVL-3-14B-Instruct': 'internvl3-14b',
    'InternVL-3-78B-Instruct': 'internvl3-78b',
  },
  parts: {
    physics: { name: 'Physics', group: 'Discipline' },
    chemistry: { name: 'Chemistry', group: 'Discipline' },
    biology: { name: 'Biology', group: 'Discipline' },
    medicine: { name: 'Medicine', group: 'Discipline' },
    conceptual: { name: 'Conceptual', group: 'Reasoning' },
    hypothetical: { name: 'Hypothetical', group: 'Reasoning' },
    quantitative: { name: 'Quantitative', group: 'Reasoning' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const idx = html.indexOf('modelData = [');
    if (idx < 0) throw new Error('SciVideoBench modelData not found');
    const data = jsLiteral<SciVideoEntry[]>(html, idx + 'modelData = '.length);

    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (!r.model || typeof r.overall !== 'number') continue;
      const metrics: Record<string, number> = {};
      for (const k of ['physics', 'chemistry', 'biology', 'medicine', 'conceptual', 'hypothetical', 'quantitative'] as const) {
        if (typeof r[k] === 'number') metrics[k] = r[k]!;
      }
      rows.push({
        model: guardSnapshot(r.model.trim()),
        score: r.overall,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No SciVideoBench rows parsed');
    return rows;
  },
};

export default board;
