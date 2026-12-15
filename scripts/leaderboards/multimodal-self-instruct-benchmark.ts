// Abstract Image Benchmark (Multimodal Self-Instruct): visual reasoning over abstract images
// across 8 categories. Reads the live leaderboard JSON on multi-modal-self-instruct.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://multi-modal-self-instruct.github.io/#leaderboard';
const FEED = 'https://multi-modal-self-instruct.github.io/static/data/newleaderboard.json';

interface Entry {
  name: string;
  scores: Record<string, number>;
}

const PARTS: [string, string, string][] = [
  ['Chart', 'chart', 'Chart'],
  ['Table', 'table', 'Table'],
  ['Road Map', 'roadMap', 'Road Map'],
  ['Dashboard', 'dashboard', 'Dashboard'],
  ['Relation Graph', 'relationGraph', 'Relation Graph'],
  ['Flowchart', 'flowchart', 'Flowchart'],
  ['Visual Puzzles', 'visualPuzzles', 'Visual Puzzles'],
  ['Layout', 'layout', 'Layout'],
];

const board: Leaderboard = {
  benchmark: 'multimodal-self-instruct-benchmark',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by the Multimodal Self-Instruct authors on GitHub Pages with no robots.txt restrictions.',
  aliases: {
    'GPT-4V-1106': 'gpt-4v',
  },
  parts: Object.fromEntries(PARTS.map(([, k, name]) => [k, { name, unit: '%' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const items = await fetchJson<Entry[]>(FEED);
    if (!Array.isArray(items)) throw new Error('Multimodal Self-Instruct JSON array missing');

    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      const avg = item.scores?.['Avg.'] ?? item.scores?.Avg;
      if (!item.name || typeof avg !== 'number' || !Number.isFinite(avg)) continue;
      const name = item.name.trim();
      const hasPinned = /1106/.test(name);
      const metrics: Record<string, number> = {};
      for (const [src, dst] of PARTS) {
        const v = item.scores[src];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }
      rows.push({
        model: guardFrontierSnapshot(name, hasPinned),
        score: avg,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 10, 'Multimodal Self-Instruct');
  },
};

export default board;
