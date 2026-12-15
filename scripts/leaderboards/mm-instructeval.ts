import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://declare-lab.github.io/MM-InstructEval/';
const FEED = 'https://raw.githubusercontent.com/declare-lab/MM-InstructEval/main/docs/best_performance.csv';

const COMMON_DATASETS: [string, string][] = [
  ['scienceqa', 'ScienceQA'],
  ['mvsa_single', 'MVSA-Single'],
  ['mvsa_multiple', 'MVSA-Multiple'],
  ['tumemo', 'TumEmo'],
  ['mosi_2', 'MOSI-2'],
  ['mosi_7', 'MOSI-7'],
  ['mosei_2', 'MOSEI-2'],
  ['mosei_7', 'MOSEI-7'],
  ['twitter_2015', 'Twitter-2015'],
  ['twitter_2017', 'Twitter-2017'],
  ['masad', 'MASAD'],
  ['hate', 'Hate'],
  ['sarcasm', 'Sarcasm'],
  ['mnre', 'MNRE'],
];

const EXTRA_DATASETS: [string, string][] = [
  ['puzzlevqa', 'PuzzleVQA'],
  ['mmmu', 'MMMU'],
];

const board: Leaderboard = {
  benchmark: 'mm-instructeval',
  url: URL,
  feed: FEED,
  headline: 'Mean zero-shot peak score across the 14 datasets evaluated for every text and multimodal model, computed as the leaderboard Total* sum divided by 14.',
  terms: 'The benchmark authors publish this CSV feed in their public GitHub repository under its repository license.',
  parts: Object.fromEntries(
    [...COMMON_DATASETS, ...EXTRA_DATASETS].map(([k, name]) => [k, { name, group: 'Dataset' }]),
  ),
  async fetch() {
    const csv = await fetchText(FEED);
    const parsed = parseCsv(csv);
    const rows: LeaderboardRow[] = [];

    for (const rec of parsed) {
      const rawCell = (rec['Model'] ?? '').trim();
      if (!rawCell) continue;
      const md = rawCell.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const rawName = (md ? md[1] : rawCell).trim();
      const totalStar = num(rec['Total^{★}'] ?? rec['Total*']);
      if (!rawName || totalStar === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const [k, col] of [...COMMON_DATASETS, ...EXTRA_DATASETS]) {
        const v = num(rec[col]);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model: guardSnapshot(rawName),
        score: round(totalStar / 14, 2),
        metrics,
      });
    }
    if (!rows.length) throw new Error('No MM-InstructEval rows parsed');
    return rows;
  },
};

export default board;
