// VideoGameQA-Bench: vision-language models evaluated across 9 image and video game QA tasks.
// Reads the static HTML leaderboard table on asgaardlab.github.io/videogameqa-bench/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://asgaardlab.github.io/videogameqa-bench/';

const PART_COLS: [string, string, string][] = [
  ['vu', 'Visual Understanding (VU)', 'Image'],
  ['ui', 'UI Inspection (UI)', 'Image'],
  ['vr', 'Visual Regression (VR)', 'Image'],
  ['igd', 'Image Glitch Detection (IGD)', 'Image'],
  ['pcd', 'Physics/Collision Detection (PCD)', 'Image'],
  ['ibr', 'Image Bug Report (IBR)', 'Image'],
  ['vgd', 'Video Glitch Detection (VGD)', 'Video'],
  ['niah', 'Needle in a Haystack (NIAH)', 'Video'],
  ['vbr', 'Video Bug Report (VBR)', 'Video'],
  ['imageAvg', 'Image Average', 'Summary'],
  ['videoAvg', 'Video Average', 'Summary'],
];

const board: Leaderboard = {
  benchmark: 'videogameqa-bench',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly by Asgaard Lab on GitHub Pages with no robots.txt restrictions.',
  aliases: {
    'Sonnet 3.7': 'claude-3-7-sonnet',
    'Gemma (27 B)': 'gemma-3-27b',
    'Mistral-Small-3.1 (24B)': 'mistral-small-3-1',
    'Qwen-2.5-VL (72B)': 'qwen2-5-vl-72b',
  },
  parts: Object.fromEntries(PART_COLS.map(([k, name, group]) => [k, { name, group, unit: '%' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const table = tables(html).find((t) => t.some((r) => r[0]?.text.includes('Model / # Samples')));
    if (!table) throw new Error('VideoGameQA-Bench leaderboard table missing');
    const startIdx = table.findIndex((r) => r[0]?.text.includes('Model / # Samples'));
    if (startIdx < 0) throw new Error('VideoGameQA-Bench header separator row missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(startIdx + 1)) {
      if (r.length < 13) continue;
      const rawModel = r[0]?.text.trim();
      const score = num(r[12]?.text);
      if (!rawModel || score === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_COLS.length; i++) {
        const cell = r[i + 1]?.text ?? '';
        if (/mdash|—|^-$/i.test(cell.trim())) continue;
        const v = num(cell);
        if (v !== undefined) metrics[PART_COLS[i][0]] = v;
      }

      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 10, 'VideoGameQA-Bench');
  },
};

export default board;
