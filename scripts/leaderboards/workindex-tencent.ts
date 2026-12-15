// Tencent WorkIndex uses the eight-task appendix mean where available. Figure 2 also reports Hy4 preview.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const IMAGE = 'https://huggingface.co/tencent/Hy4-flash/resolve/main/assets/benchmark.png';
const SHA256 = '2aab42905fa871f41086bdbd474a7d850970b5614cd18e7eadb4656606ae113f';

const COSTS = 'https://huggingface.co/tencent/Hy4-flash/resolve/main/assets/workindex-cost.png';
const COSTS_SHA256 = '9b148dce6072eb9120c0acef9f6fedc7d39dd9a2d4e02e7e5c98f9f6ca3ccf20';

const board: Leaderboard = {
  benchmark: 'workindex-tencent',
  static: 'paper',
  url: 'https://huggingface.co/tencent/Hy4-flash#task-performance-and-cost',
  feed: `${IMAGE}, ${COSTS}`,
  headline: 'The score averages eight WorkIndex tasks in the appendix. For Hy4 preview, Tencent gives only the overall score in Figure 2.',
  terms: 'Tencent Hy License. https://huggingface.co/tencent/Hy4-flash/blob/main/LICENSE',
  parts: {
    pptGen: 'PPTGenBench',
    pptCoEdit: 'PPTCoEditBench',
    pptFix: 'PPTFixBench',
    mdCoEdit: 'MdCoEditBench',
    wordEdit: 'WordEditBench',
    excelFix: 'ExcelFixBench',
    audioVideo: 'AudioVideoBench',
    buddyVqa: 'BuddyVQA Atlas',
  },
  stats: {
    costCny: { name: 'Cost per task', unit: 'cny', better: 'lower', note: 'Figure 2 rounds average costs to one decimal place.' },
  },
  async fetch() {
    return withCosts(await appendix());
  },
};

// Each image has a separate digest. Keep the precision of the appendix and its eight scores.
export async function withCosts(rows: LeaderboardRow[]): Promise<LeaderboardRow[]> {
  const prices = await chartRows(COSTS, COSTS_SHA256, [
    { model: 'Hy4', score: 51.4, metrics: { costCny: 5.7 } },
    { model: 'Hy4 preview', score: 39.7, metrics: { costCny: 3.2 } },
    { model: 'Hy4 flash', score: 42.1, metrics: { costCny: 0.2 } },
  ]);
  const out = [...rows];
  for (const row of prices) {
    const index = rows.findIndex(r => r.model === row.model);
    if (row.model === 'Hy4 preview' && index < 0) {
      out.push(row);
      continue;
    }
    if (index < 0 || rows.filter(r => r.model === row.model).length !== 1 ||
        Math.abs(row.score - rows[index].score) > 0.050001)
      throw new Error('WorkIndex chart and appendix disagree on ' + row.model);
    out[index] = { ...rows[index], metrics: { ...rows[index].metrics, ...row.metrics } };
  }
  return out;
}

async function appendix(): Promise<LeaderboardRow[]> {
  const raw: [string, Record<string, number>][] = [
    ['Hy4 flash', { pptGen: 54.2, pptCoEdit: 74.0, pptFix: 23.7, mdCoEdit: 56.9, wordEdit: 46.2, excelFix: 15.6, audioVideo: 17.8, buddyVqa: 48.5 }],
    ['Hy4', { pptGen: 61.5, pptCoEdit: 78.9, pptFix: 45.6, mdCoEdit: 57.7, wordEdit: 57.2, excelFix: 27.8, audioVideo: 27.4, buddyVqa: 55.5 }],
    ['DeepSeek-V4.1-Flash-1017', { pptGen: 64.4, pptCoEdit: 76.8, pptFix: 45.3, mdCoEdit: 29.2, wordEdit: 53.5, excelFix: 20.0, audioVideo: 22.2, buddyVqa: 43.7 }],
    ['Qwen3.8-Flash-Next', { pptGen: 56.0, pptCoEdit: 62.9, pptFix: 23.9, mdCoEdit: 53.8, wordEdit: 46.3, excelFix: 12.8, audioVideo: 17.8, buddyVqa: 54.5 }],
    ['GLM-5.3-Flash', { pptGen: 53.6, pptCoEdit: 67.3, pptFix: 28.6, mdCoEdit: 32.3, wordEdit: 47.6, excelFix: 9.9, audioVideo: 11.9, buddyVqa: 50.1 }],
    ['GPT-6 Luna', { pptGen: 56.8, pptCoEdit: 43.5, pptFix: 8.6, mdCoEdit: 53.1, wordEdit: 42.7, excelFix: 6.7, audioVideo: 10.0, buddyVqa: 51.6 }],
  ];
  return chartRows(
    IMAGE,
    SHA256,
    raw.map(([model, metrics]) => {
      const vals = Object.values(metrics);
      const score = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      return { model, score, setting: 'highest available reasoning', metrics };
    }),
  );
}

export default board;
