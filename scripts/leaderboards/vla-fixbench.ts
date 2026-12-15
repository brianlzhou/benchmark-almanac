import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/yan26r/yan26r.pdf';

const board: Leaderboard = {
  benchmark: 'vla-fixbench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/yan26r.html',
  feed: FEED,
  terms: 'Table 1 from the VLA-FixBench ICML 2026 paper (PMLR v306, CC BY 4.0).',
  headline: 'Macro-averaged static manipulation fault diagnosis accuracy (%) across Fault Type Classification (FTC), Sub-task Success Evaluation (SSE), and Fault Severity Rating (FSR) from Table 1.',
  parts: {
    ftc: { name: 'Fault Type Classification (FTC)', unit: '%' },
    sse: { name: 'Sub-task Success Evaluation (SSE)', unit: '%' },
    fsr: { name: 'Fault Severity Rating (FSR)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 1\.\s*Static Evaluation Results of Fault Type Classification/, /Table 2\./, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s*\([^)]+\)\s+((?:0\.\d{4}|1\.0000)(?:\s+(?:0\.\d{4}|1\.0000)){14})\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const ftc = round(((nums[0] + nums[1] + nums[2] + nums[3] + nums[4] + nums[5]) / 6) * 100, 2);
      const sse = round(((nums[6] + nums[7] + nums[8] + nums[9] + nums[10]) / 5) * 100, 2);
      const fsr = round(((nums[11] + nums[12] + nums[13] + nums[14]) / 4) * 100, 2);
      rows.push({
        model: guardSnapshot(raw),
        score: round((ftc + sse + fsr) / 3, 2),
        metrics: { ftc, sse, fsr },
      });
    }
    if (rows.length < 13) throw new Error('VLA-FixBench Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
