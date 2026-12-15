// AV-Odyssey Bench evaluates audio-visual multimodal models across 4,555 multiple-choice questions.
// Reads file/AV-Odyssey_performance.csv from the official Hugging Face Space repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot, stripMdLink } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/AV-Odyssey/AV_Odyssey_Bench_Leaderboard';
const FEED = `${SPACE}/raw/main/file/AV-Odyssey_performance.csv`;

const PART_COLS: [string, string, string][] = [
  ['Avg. Timbre', 'timbre', 'Timbre'],
  ['Avg. Tone', 'tone', 'Tone'],
  ['Avg. Melody', 'melody', 'Melody'],
  ['Avg. Space', 'space', 'Space'],
  ['Avg. Time', 'time', 'Time'],
  ['Avg. Hallucination', 'hallucination', 'Hallucination'],
  ['Avg. Intricacy', 'intricacy', 'Intricacy'],
];

const board: Leaderboard = {
  benchmark: 'av-odyssey-bench',
  url: SPACE,
  feed: FEED,
  terms: 'CC-BY-4.0 Hugging Face Space, and Hugging Face robots.txt permits reading public raw files.',
  parts: Object.fromEntries(PART_COLS.map(([, key, name]) => [key, { name, group: 'Category' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const { name, link } = stripMdLink(r.Model ?? '');
      const score = Number(r['Avg. All']);
      if (!name || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PART_COLS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = v;
      }
      const modelName = /^Reka Edge$/i.test(name) ? 'Reka Edge (2024)' : guardSnapshot(name);
      rows.push({
        model: modelName,
        score,
        link,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`AV-Odyssey Bench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
