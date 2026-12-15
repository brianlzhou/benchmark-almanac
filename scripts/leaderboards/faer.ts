import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'faer',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.948/',
  feed: 'https://aclanthology.org/2026.findings-acl.948.pdf',
  terms: 'Table 3 from the FAER paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Average visual embodied failure reasoning accuracy (%) on the Image track across detection, categorization, description, and correction (Table 3), excluding ground-truth text controls and putting Video track averages in stats.',
  stats: {
    videoAvg: { name: 'Video Track Average Accuracy', unit: '%' },
    detectionAcc: { name: 'Failure Detection Accuracy', unit: '%' },
    categorizationAcc: { name: 'Failure Categorization Accuracy', unit: '%' },
    descriptionAcc: { name: 'Failure Description Accuracy', unit: '%' },
    correctionAcc: { name: 'Failure Correction Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Failure Detection\s+Failure Categorization\s+Failure Description\s+Failure Correction/, /Table 3:/, 12000);
    const imageRows: Array<{ model: string; nums: number[] }> = [];
    const videoByModel = new Map<string, number>();
    let modality: 'Image' | 'Video' | 'Text' = 'Image';
    for (const line of sec.split(/\r?\n/)) {
      const t = line.trim();
      if (t === 'Image' || t === 'Video' || t === 'Text') {
        modality = t;
        continue;
      }
      if (modality === 'Text') continue;
      const m = line.match(/^\s*(.{2,38}?)\s+((?:\d+(?:\.\d+)?\s+){16}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 17) continue;
      const model = guardSnapshot(name);
      if (modality === 'Image') imageRows.push({ model, nums });
      else if (modality === 'Video') videoByModel.set(model.toLowerCase(), nums[16]);
    }
    return imageRows.map(({ model, nums }) => {
      const vid = videoByModel.get(model.toLowerCase());
      return {
        model,
        score: nums[16],
        metrics: {
          ...(vid !== undefined ? { videoAvg: vid } : {}),
          detectionAcc: nums[0],
          categorizationAcc: nums[4],
          descriptionAcc: nums[8],
          correctionAcc: nums[12],
        },
      };
    });
  },
};

export default board;
