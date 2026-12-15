// AgroMind evaluates multimodal models across 13 agricultural remote-sensing perception, understanding, and reasoning tasks.
// Reads Table 2 (overall accuracy and 13 task accuracies) and Table 3 (Easy, Medium, Hard) from the NeurIPS 2025 paper PDF.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://proceedings.nips.cc/paper_files/paper/2025/file/e75dcde67f29d1e8efd0a86aaa332331-Paper-Datasets_and_Benchmarks_Track.pdf';

const TASKS: [string, string, string][] = [
  ['SL', 'Spatial Localization', 'Spatial Perception'],
  ['SR', 'Spatial Relationship', 'Spatial Perception'],
  ['BD', 'Boundary Detection', 'Spatial Perception'],
  ['OC', 'Object Classification', 'Object Understanding'],
  ['PDD', 'Pest and Disease Diagnostics', 'Object Understanding'],
  ['GSR', 'Growth Status Recognition', 'Object Understanding'],
  ['SC', 'Scene Comparison', 'Scene Understanding'],
  ['CO', 'Counting', 'Scene Understanding'],
  ['AS', 'Area Statistics', 'Scene Understanding'],
  ['VPR', 'Visual Prompt Reasoning', 'Scene Reasoning'],
  ['AR', 'Anomaly Reasoning', 'Scene Reasoning'],
  ['CTR', 'Climate Type Reasoning', 'Scene Reasoning'],
  ['PL', 'Planning', 'Scene Reasoning'],
];

const board: Leaderboard = {
  benchmark: 'agromind-neurips-2025',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: 'Open-access NeurIPS 2025 Datasets and Benchmarks Track proceedings PDF at https://proceedings.nips.cc/.',
  parts: {
    ...Object.fromEntries(TASKS.map(([k, name, group]) => [k, { name, group, unit: '%' }])),
    easy: { name: 'Easy', group: 'Difficulty', unit: '%' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const t2 = paper.split('Table 2: Performance comparison across multiple tasks and models.')[1]?.split('5     Experiments')[0];
    const t3 = paper.split('Table 3: Model performance across difficulty levels.')[1]?.split('Figure 8:')[0];
    if (!t2?.includes('Overall') || !t3?.includes('Medium')) {
      throw new Error('AgroMind Tables 2 or 3 missing');
    }
    const diffMap = new Map<string, { easy: number; medium: number; hard: number }>();
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(/([A-Za-z][A-Za-z0-9.\-_]+)\s+\[\d+\]\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      diffMap.set(m[1].trim(), { easy: Number(m[2]), medium: Number(m[3]), hard: Number(m[4]) });
    }
    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-_]+)\s+\[\d+\]\s+((?:\d+\.\d+\s+){13})(\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      const score = Number(m[3]);
      const metrics: Record<string, number> = {};
      TASKS.forEach(([k], idx) => { metrics[k] = nums[idx]; });
      const d = diffMap.get(model);
      if (d) Object.assign(metrics, d);
      rows.push({ model, score, metrics });
    }
    return checked(rows, 20);
  },
};

export default board;
