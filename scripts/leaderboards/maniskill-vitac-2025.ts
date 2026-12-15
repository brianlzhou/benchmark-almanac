// ManiSkill-ViTac 2025 Challenge (ICRA 2025): real-robot Stage 2 evaluation leaderboard for Track 1
// (Visuotactile Manipulation), published via the challenge website's public Google Sheet.
// Track 1 score equals 0.5 * Task 1 (Peg Insertion) + 0.5 * Task 2 (Lock Opening), scaled 0 to 100.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://ai-workshops.github.io/maniskill-vitac-challenge-2025/#leaderboard';
const FEED = 'https://docs.google.com/spreadsheets/d/126nXUu_P3io667-6OyPxn2pytOCxjnFj8EWxGP1-jYg/gviz/tq?tqx=out:csv&sheet=Stage%202';

const r2 = (v: number) => Math.round(v * 100) / 100;

function parseRate(raw: string): number {
  const s = raw.trim();
  if (s.endsWith('%')) {
    const v = Number(s.slice(0, -1));
    if (!Number.isFinite(v)) throw new Error(`Bad ManiSkill-ViTac percentage: ${raw}`);
    return r2(v);
  }
  const v = Number(s);
  if (!Number.isFinite(v)) throw new Error(`Bad ManiSkill-ViTac rate: ${raw}`);
  return r2(v <= 1 ? v * 100 : v);
}

const board: Leaderboard = {
  benchmark: 'maniskill-vitac-2025',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'The ManiSkill-ViTac 2025 challenge organizers publish the final Stage 2 leaderboard spreadsheet publicly linked from https://ai-workshops.github.io/maniskill-vitac-challenge-2025/.',
  headline: 'Track 1 (Visuotactile Manipulation) Stage 2 real-robot score on a 0 to 100 scale, combining Peg Insertion and Lock Opening success rates.',
  parts: {
    task1: { name: 'Task 1 (Peg Insertion)', unit: '%', better: 'higher' },
    task2: { name: 'Task 2 (Lock Opening)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    // The sheet repeats column names ("Task", "Score") across Tracks 1, 2 and 3, so parse positional columns.
    const rawLines = csv
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .map((l) =>
        [...l.matchAll(/(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/g)]
          .slice(0, -1)
          .map((m) => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2] ?? '').trim()),
      );
    if (!rawLines.length) throw new Error('ManiSkill-ViTac Stage 2 CSV is empty');
    const hdr = rawLines[0];
    if (!hdr[0]?.includes('Track 1') || hdr[1] !== 'Task 1' || hdr[2] !== 'Task 2' || hdr[3] !== 'Score') {
      throw new Error(`ManiSkill-ViTac Stage 2 header changed: ${hdr.slice(0, 4).join('|')}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const vals of rawLines.slice(1)) {
      const rawName = (vals[0] ?? '').trim();
      if (!rawName) continue;
      const model = rawName === '#Baseline' ? 'Official Baseline' : rawName;
      const task1 = parseRate(vals[1] ?? '');
      const task2 = parseRate(vals[2] ?? '');
      const score = r2(Number((vals[3] ?? '').trim()));
      if (!Number.isFinite(score)) throw new Error(`Bad ManiSkill-ViTac score for ${model}`);
      const expected = r2(0.5 * task1 + 0.5 * task2);
      if (Math.abs(score - expected) > 0.05) {
        throw new Error(`ManiSkill-ViTac score mismatch for ${model}: ${score} vs ${expected}`);
      }
      rows.push({
        model,
        setting: 'Track 1 Stage 2',
        score,
        metrics: { task1, task2 },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
