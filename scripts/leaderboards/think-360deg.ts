import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string, size: string): string {
  const s = cleanCell(raw);
  if (!size || size === '-') return guardSnapshot(s);
  if (/^Qwen2\.5-VL-Instruct$/i.test(s)) return 'Qwen2.5-VL-' + size + '-Instruct';
  if (/^GLM-4\.1V-Thinking$/i.test(s)) return 'GLM-4.1V-' + size + '-Thinking';
  if (/^Kimi-VL-/i.test(s)) return s;
  if (/^Llama-3\.2-Vision-Instruct$/i.test(s)) return 'Llama-3.2-' + size + '-Vision-Instruct';
  return s + '-' + size;
}

const board: Leaderboard = {
  benchmark: 'think-360deg',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Chen_Think_360deg_Beyond_Depth_Evaluating_the_Width-centric_Reasoning_Capability_of_CVPR_2026_paper.html',
  feed: 'https://openaccess.thecvf.com/content/CVPR2026/papers/Chen_Think_360deg_Beyond_Depth_Evaluating_the_Width-centric_Reasoning_Capability_of_CVPR_2026_paper.pdf',
  terms: 'Table 3 from the Think 360deg paper in CVPR 2026.',
  headline: 'Overall accuracy across five width-centric reasoning capabilities.',
  stats: {
    timeSec: { name: 'Average Response Time', unit: 'seconds', better: 'lower' },
    tokens: { name: 'Average Output Tokens', unit: 'tokens', better: 'lower' },
    perceiveAcc: { name: 'Perceive-and-Comprehend', unit: '%' },
    trialErrorAcc: { name: 'Trial-and-Error', unit: '%' },
    divideConquerAcc: { name: 'Divide-and-Conquer', unit: '%' },
    branchBoundAcc: { name: 'Branch-and-Bound', unit: '%' },
    hypothesizeTestAcc: { name: 'Hypothesize-and-Test', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 3\.\s*Reasoning performance evaluation with various closed-source/, /The depth score is computed/, 20000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*[♣♦]\s*(.+?)\s+(-|\d+(?:A\d+)?B)\s+((?:\d+(?:\.\d+)?\s+){17}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (!rawName || isRefRow(rawName)) continue;
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 18) continue;
      let model = normalizeModel(rawName, m[2]);
      let setting: string | undefined;
      if (/^Claude-4-Opus-20250514-Thinking$/i.test(model)) {
        model = 'Claude-4-Opus-20250514';
        setting = 'Thinking';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: nums[0],
        metrics: {
          timeSec: nums[1],
          tokens: nums[2],
          perceiveAcc: nums[3],
          trialErrorAcc: nums[6],
          divideConquerAcc: nums[9],
          branchBoundAcc: nums[12],
          hypothesizeTestAcc: nums[15],
        },
      });
    }
    return rows;
  },
};

export default board;
