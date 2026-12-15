import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'webcompass',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1669/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1669.pdf',
  terms: 'Table 2 from the WebCompass paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall arithmetic mean across all nine generation, editing, and repair dimensions.',
  stats: {
    genRun: { name: 'Generation Runnability', unit: '%' },
    genSpi: { name: 'Generation Spec Implementation', unit: '%' },
    editItg: { name: 'Editing Instruction Targeting', unit: '%' },
    repairRct: { name: 'Repair Root-Cause Targeting', unit: '%' },
    repairIti: { name: 'Repair Interaction Integrity', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2:\s*Comparison of models across different task types/, /achieve the highest Overall scores/, 8000);
    const rows: LeaderboardRow[] = [];
    let inQwenVl = false;
    for (const line of sec.split(/\r?\n/)) {
      if (/Qwen3-VL Series/i.test(line)) {
        inQwenVl = true;
        continue;
      }
      const m = line.match(/^\s*(.+?)\s{2,}((?:\d+(?:\.\d+)?\s+){9}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      let name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      if (inQwenVl && !/^Qwen3-VL-/i.test(name)) name = 'Qwen3-VL-' + name;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      rows.push({
        model: guardSnapshot(name),
        score: nums[9],
        metrics: {
          genRun: nums[0],
          genSpi: nums[1],
          editItg: nums[3],
          repairRct: nums[6],
          repairIti: nums[7],
        },
      });
    }
    return rows;
  },
};

export default board;
