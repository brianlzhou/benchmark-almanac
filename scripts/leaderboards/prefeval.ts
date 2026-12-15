// PrefEval (arXiv:2502.09597, Tables 5, 6, and 7): explicit preference adherence accuracy averaged
// across 20 conversational topics at 10 turns (Table 5 headline), with 70-turn (Table 6) and
// 300-turn (Table 7) adherence accuracies attached in stats. Exact snapshots are in Table 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2502.09597';

const PART_LABELS_A: [string, string][] = [
  ['travelRestaurant', 'Travel Restaurant'],
  ['travelHotel', 'Travel Hotel'],
  ['travelActivities', 'Travel Activities'],
  ['travelTransportation', 'Travel Transportation'],
  ['entertainMusicBook', 'Entertain Music&Book'],
  ['entertainSports', 'Entertain Sports'],
  ['entertainShows', 'Entertain Shows'],
  ['entertainGames', 'Entertain Games'],
  ['lifestyleDietary', 'Lifestyle Dietary'],
  ['lifestyleHealth', 'Lifestyle Health'],
];

const PART_LABELS_B: [string, string][] = [
  ['lifestyleFitness', 'Lifestyle Fitness'],
  ['lifestyleBeauty', 'Lifestyle Beauty'],
  ['shopFashion', 'Shop Fashion'],
  ['shopHome', 'Shop Home'],
  ['shopMotors', 'Shop Motors'],
  ['shopTechnology', 'Shop Technology'],
  ['educationLearningStyles', 'Education Learning Styles'],
  ['educationResources', 'Education Resources'],
  ['professionalWorkStyle', 'Professional Work Style'],
  ['petOwnership', 'Pet Ownership'],
];

function parseAvgMap(tB: string[][]): Map<string, number> {
  const m = new Map<string, number>();
  for (let i = 1; i < tB.length; i++) {
    const label = (tB[i][0] ?? '').trim();
    const avg = num(tB[i][11]);
    if (label && avg !== undefined) m.set(label, avg);
  }
  return m;
}

const board: Leaderboard = {
  benchmark: 'prefeval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.09597',
  feed: FEED,
  terms: 'Static paper tables from arXiv:2502.09597 under the arXiv non-exclusive distribution license.',
  headline: 'Explicit preference adherence accuracy at 10 turns averaged across 20 topics (%, Table 5), with 70-turn (Table 6) and 300-turn (Table 7) adherence in stats.',
  parts: Object.fromEntries([...PART_LABELS_A, ...PART_LABELS_B]),
  stats: {
    turns70: { name: '70-turn adherence accuracy', unit: '%', better: 'higher' },
    turns300: { name: '300-turn adherence accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'Claude 3 Sonnet': 'claude-3-sonnet',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Llama3 8B Instruct': 'llama-3-8b',
    'Llama3 70B Instruct': 'llama-3-70b',
    'Mistral 7b': 'mistral-7b-instruct-v0-2',
    'Mistral 8x7b': 'mixtral-8x7b-instruct-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const grids = paperTables(html).map(grid);
    const pairs: [string[][], string[][]][] = [];
    for (let i = 0; i + 1 < grids.length; i++) {
      const hA = grids[i][0]?.join(' ') ?? '';
      const hB = grids[i + 1][0]?.join(' ') ?? '';
      if (/Travel Restaurant/i.test(hA) && /Lifestyle Fitness/i.test(hB) && /Average/i.test(hB)) {
        pairs.push([grids[i], grids[i + 1]]);
        i++;
      }
    }
    if (pairs.length < 3) throw new Error(`Expected at least 3 explicit topic-table pairs in arXiv:2502.09597, got ${pairs.length}`);

    const [t10A, t10B] = pairs[0];
    const map70 = parseAvgMap(pairs[1][1]);
    const map300 = parseAvgMap(pairs[2][1]);

    const mapA = new Map<string, Record<string, number>>();
    for (let i = 1; i < t10A.length; i++) {
      const label = (t10A[i][0] ?? '').trim();
      if (!label) continue;
      const metrics: Record<string, number> = {};
      for (let c = 0; c < PART_LABELS_A.length; c++) {
        const v = num(t10A[i][c + 1]);
        if (v !== undefined) metrics[PART_LABELS_A[c][0]] = v;
      }
      mapA.set(label, metrics);
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t10B.length; i++) {
      const label = (t10B[i][0] ?? '').trim();
      if (!label) continue;
      const avg = num(t10B[i][11]);
      if (avg === undefined) continue;
      const sep = label.indexOf(' + ');
      if (sep < 0) continue;
      const model = label.slice(0, sep).trim();
      const method = label.slice(sep + 3).trim();
      const metrics: Record<string, number> = { ...(mapA.get(label) ?? {}) };
      for (let c = 0; c < PART_LABELS_B.length; c++) {
        const v = num(t10B[i][c + 1]);
        if (v !== undefined) metrics[PART_LABELS_B[c][0]] = v;
      }
      const v70 = map70.get(label);
      const v300 = map300.get(label);
      if (v70 !== undefined) metrics.turns70 = v70;
      if (v300 !== undefined) metrics.turns300 = v300;
      rows.push({ model, setting: method, score: avg, metrics });
    }
    return checked(rows, 20);
  },
};
export default board;
