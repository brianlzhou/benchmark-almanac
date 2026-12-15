import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.acl-long.546/';
const PDF_URL = 'https://aclanthology.org/2026.acl-long.546.pdf';

const board: Leaderboard = {
  benchmark: 'livefact',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 3 and 5 from ACL 2026 (ACL Anthology, CC BY 4.0).',
  parts: {
    classificationAvg: { name: 'Classification mode', group: 'Mode', note: 'Average of Classification accuracy and macro-F1 across temporal slices t=-3, 0, and +3 (Table 3).' },
    inferenceAvg: { name: 'Inference mode', group: 'Mode', note: 'Average of Inference accuracy and macro-F1 across temporal slices t=-3, 0, and +3 (Table 3).' },
  },
  stats: {
    clsAcc0: { name: 'Classification Acc (t=0)', unit: '%', better: 'higher', note: 'Classification mode accuracy at event time t=0 (Table 3).' },
    clsAccPlus3: { name: 'Classification Acc (t=+3)', unit: '%', better: 'higher', note: 'Classification mode accuracy at t=+3 days post-event (Table 3).' },
    infAcc0: { name: 'Inference Acc (t=0)', unit: '%', better: 'higher', note: 'Inference mode accuracy at event time t=0 (Table 3).' },
    infAccPlus3: { name: 'Inference Acc (t=+3)', unit: '%', better: 'higher', note: 'Inference mode accuracy at t=+3 days post-event (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Sec = sliceBetween(text, /Eval\.\s+Mode\s+Classification\s+Inference/i, /Table\s+3:\s+Performance comparison of 18 LLMs/i, 6000);

    const rows: LeaderboardRow[] = [];
    for (const line of t3Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+(?:[†⋆*])?)\s{2,}((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      const isBase = raw.includes('†');
      const isExtended = /[⋆*]/.test(raw);
      let model = raw.replace(/[†⋆*]/g, '').trim();
      if (isBase && !/-Base$/i.test(model)) {
        model = `${model}-Base`;
      }
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 13) continue;
      const clsAvg = round((nums[0] + nums[1] + nums[2] + nums[3] + nums[4] + nums[5]) / 6, 2);
      const infAvg = round((nums[6] + nums[7] + nums[8] + nums[9] + nums[10] + nums[11]) / 6, 2);
      rows.push({
        model,
        ...(isExtended ? { setting: '1024 max tokens' } : {}),
        score: nums[12],
        metrics: {
          classificationAvg: clsAvg,
          inferenceAvg: infAvg,
          clsAcc0: nums[1],
          clsAccPlus3: nums[2],
          infAcc0: nums[7],
          infAccPlus3: nums[8],
        },
      });
    }

    if (rows.length !== 18) {
      throw new Error(`livefact: expected 18 rows in Table 3, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
