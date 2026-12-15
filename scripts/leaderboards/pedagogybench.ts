import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.614.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL:8B': 'Qwen3-VL-8B',
  'Qwen2.5-VL:7B': 'Qwen2.5-VL-7B-Instruct',
  'InternVL3:8B': 'InternVL3-8B',
  'Gemma3:12B': 'Gemma 3 12B',
  'MiniCPM-V:8B': 'MiniCPM-V-2_6',
  'InternVL2.5:8B': 'InternVL2.5-8B',
  'GLM-4.1V-Thinking:9B': 'GLM-4.1V-9B-Thinking',
  'InternVL2:8B': 'InternVL2-8B',
  'LLaVA-NeXT:7B': 'LLaVA-NeXT-7B',
  'mPLUG-Owl3:7B': 'mPLUG-Owl3-7B',
};

const board: Leaderboard = {
  benchmark: 'pedagogybench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.614/',
  feed: FEED,
  terms: 'Table 3 from the PedagogyBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Cognitive Fidelity Score (CFS) across all 10 instructional subjects and four pedagogical cognitive levels.',
  parts: {
    math: { name: 'Math', unit: '%' },
    physics: { name: 'Physics', unit: '%' },
    chemistry: { name: 'Chemistry', unit: '%' },
    biology: { name: 'Biology', unit: '%' },
    geography: { name: 'Geography', unit: '%' },
    technology: { name: 'Technology', unit: '%' },
    history: { name: 'History', unit: '%' },
    english: { name: 'English', unit: '%' },
    chinese: { name: 'Chinese', unit: '%' },
    politics: { name: 'Politics', unit: '%' },
  },
  stats: {
    avgAcc: { name: 'Average Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Math\s+Phys\s+Chem\s+Bio\s+Geog\s+Tech\s+Hist\s+Eng\s+Chi\s+Pol/,
      /Table 3:\s*Main Results on PedagogyBench/,
      5000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}((?:\d+(?:\.\d+)?\s+){11}\d+(?:\.\d+)?)(?:\s*[↑↓–-])?\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 12) continue;
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: nums[11],
        metrics: {
          math: nums[0],
          physics: nums[1],
          chemistry: nums[2],
          biology: nums[3],
          geography: nums[4],
          technology: nums[5],
          history: nums[6],
          english: nums[7],
          chinese: nums[8],
          politics: nums[9],
          avgAcc: nums[10],
        },
      });
    }
    return rows;
  },
};

export default board;
