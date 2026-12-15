import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.798.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.798/';

export default {
  benchmark: 'intellicockpitbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from IntelliCockpitBench (ACL 2025 Findings, Table 3), licensed under CC BY 4.0.`,
  parts: {
    english: { name: 'Driving Questions (EN)', unit: 'score', better: 'higher' },
    chinese: { name: 'Driving Questions (CH)', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean overall score (1 to 10 scale) averaged across English and Chinese intelligent cockpit driving VQA splits from Table 3 of the IntelliCockpitBench paper (ACL 2025 Findings), evaluated by rule-calibrated GPT-4o-mini-2024-07-18 judge. Undated GPT-4o and Gemini-2.0-Flash checkpoints are guarded.',
  aliases: {
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'MiniCPM-V-2.0-2.8B': 'minicpm-v-2',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'InternVL-2.5-8B': 'internvl2-5-8b',
    'GLM-4V-9B': 'glm-4v-9b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 3:\s*Performance evaluation of various VLMs on the IntelliCockpitBench/i,
      /calibration evaluation method/i,
      5000,
    );
    const rows = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s*\([^)]+\)\s+(\d+(?:\.\d+)?B|-)\s+(?:open|closed)\s+(?:[\d,]+|-)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const baseName = m[1].trim();
      const size = m[2].trim();
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 12) continue;
      const fullName = size !== '-' && !baseName.endsWith(size) ? `${baseName}-${size}` : baseName;
      rows.push({
        model: guardSnapshot(fullName),
        score: round((nums[0] + nums[6]) / 2, 2),
        metrics: {
          english: nums[0],
          chinese: nums[6],
        },
      });
    }
    if (rows.length < 15) throw new Error(`intellicockpitbench: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
