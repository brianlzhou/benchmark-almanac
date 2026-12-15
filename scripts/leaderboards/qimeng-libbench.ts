import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'qimeng-libbench',
  static: 'paper',
  harnesses: 'system',
  url: 'https://proceedings.mlr.press/v306/li26ar.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/li26ar/li26ar.pdf',
  terms: 'Table 3 from the QiMeng-LibBench paper in ICML 2026 (PMLR v306).',
  headline: 'Cross-libraries overall migration success rate at 1 attempt (SR@1) by agent harness and model.',
  stats: {
    crossLibSr3: { name: 'Cross-Libraries Overall SR@3', unit: '%' },
    x86ToArmSr1: { name: 'x86 to ARM SR@1', unit: '%' },
    armToRiscvSr1: { name: 'ARM to RISC-V SR@1', unit: '%' },
    armToLoongArchSr1: { name: 'ARM to LoongArch SR@1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 3\.\s*Correctness Results Across Libraries and Architectures/, /^\s*Average\s+\d/m, 9000);
    const rows: LeaderboardRow[] = [];
    let harness = '';
    for (const line of sec.split(/\r?\n/)) {
      const hm = line.match(/^\s*(SWE-Agent|JoyCode|Openhands|TRAE)\s*\(/i);
      if (hm) {
        harness = hm[1].replace(/^Openhands$/i, 'OpenHands');
        continue;
      }
      const m = line.match(/^\s*\+\s*(.+?)\s+((?:\d+(?:\.\d+)?\s+){13}\d+(?:\.\d+)?)\s*$/);
      if (!m || !harness) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 14) continue;
      const model = cleanCell(m[1]).replace(/^qwen3-coder-480b$/i, 'Qwen3-Coder-480B-A35B-Instruct');
      rows.push({
        model: guardSnapshot(model),
        harness,
        score: nums[6],
        metrics: {
          crossLibSr3: nums[7],
          x86ToArmSr1: nums[8],
          armToRiscvSr1: nums[10],
          armToLoongArchSr1: nums[12],
        },
      });
    }
    return rows;
  },
};

export default board;
