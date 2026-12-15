import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/^Qwen-2\.5-VL-/i, 'Qwen2.5-VL-')
    .replace(/^InternVL-3-/i, 'InternVL3-')
    .replace(/^Qwen-Omni-/i, 'Qwen2.5-Omni-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'omni-rewardbench-hkust',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.636/',
  feed: 'https://aclanthology.org/2026.acl-long.636.pdf',
  terms: 'Tables 1 and 2 from the Omni-RewardBench paper in ACL 2026 (CC BY 4.0).',
  headline: 'Average pairwise reward accuracy across original and shuffled evaluation orders.',
  stats: {
    pairwiseOrig: { name: 'Pairwise Original Accuracy', unit: '%' },
    pairwiseShuf: { name: 'Pairwise Shuffled Accuracy', unit: '%' },
    directScore: { name: 'Direct Accuracy Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec1 = sliceBetween(text, /Omni Model/, /Table 1:\s*Performance of omni-modal models/, 5000);
    const parsed1 = parsePdfRows(sec1, { minNums: 6, maxNums: 6 });
    const rows: LeaderboardRow[] = parsed1.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[2],
      metrics: {
        pairwiseOrig: r.nums[0],
        pairwiseShuf: r.nums[1],
        directScore: r.nums[4],
      },
    }));

    const sec2 = sliceBetween(text, /Modality Bridging \(AL Caption for VL Model\)/, /Table 2:\s*Performance of bi-modal models/, 6000);
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9._-]+)\s+(Qwen2-Audio-Instruct|QwenVL-2-2B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+[+-]?\d+\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const baseModel = normalizeModel(name);
      const bridger = normalizeModel(m[2]);
      rows.push({
        model: baseModel + ' + ' + bridger,
        models: [baseModel, bridger],
        score: Number(m[5]),
        metrics: {
          pairwiseOrig: Number(m[3]),
          pairwiseShuf: Number(m[4]),
          directScore: Number(m[7]),
        },
      });
    }
    return rows;
  },
};

export default board;
