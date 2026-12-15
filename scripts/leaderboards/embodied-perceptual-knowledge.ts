import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.920.pdf';

// Exact model checkpoints verified in Appendix C.2 (PerceptualQA Task).
// Mistral-7B and Vicuna-7B lack version tags, and Qwen-VL-Max-2024-08-09 / Qwen-VL-Max-2024-11-19
// are distinct snapshots not matching the 2024-01 Qwen-VL-Max record, so they remain unmatched.
const MODEL_MAP: Record<string, string> = {
  'Llama3.2-3B-Instruct': 'Llama-3.2-3B-Instruct',
  'Vicuna-7B': 'Vicuna-7B (version unspecified)',
  'LlaVa1.6-Vicuna-7B': 'llava-v1.6-vicuna-7b',
  'Mistral-7B': 'Mistral-7B (version unspecified)',
  'Llava1.6-Mistral-7B': 'llava-v1.6-mistral-7b',
  'Qwen2-7B': 'Qwen2-7B',
  'Qwen2-7B-Instruct': 'Qwen2-7B-Instruct',
  'Qwen2-VL-7B-Instruct': 'Qwen2-VL-7B-Instruct',
  'Llama3.1-8B': 'Llama-3.1-8B-Instruct',
  'Gemma2-9B': 'gemma-2-9b-it',
  'Gemma2-27B': 'Gemma 2 27B',
  'Llama3.1-70B': 'Llama-3.1-70B-Instruct',
  'Qwen2-72B-Instruct': 'Qwen2-72B-Instruct',
  'Qwen2-VL-72B-Instruct': 'Qwen-VL-Max (Aug 2024 snapshot)',
  'Llama3.1-405B': 'Llama 3.1-405B',
  'GPT-3.5': 'gpt-3.5-turbo-0125',
  'Qwen-Max': 'qwen-max-0919',
  'GPT-4o-Mini': 'gpt-4o-mini-2024-07-18',
  'Gemini1.5-Flash-8B': 'Gemini 1.5 Flash 8B',
  'Gemini1.5-Flash': 'gemini-1.5-flash-002',
  'GPT-4o': 'gpt-4o-2024-11-20',
  'Gemini1.5-Pro': 'gemini-1.5-pro-002',
  'Claude3.5-Sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'Qwen-VL-Max': 'Qwen-VL-Max (Nov 2024 snapshot)',
};

const board: Leaderboard = {
  benchmark: 'embodied-perceptual-knowledge',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.920/',
  feed: FEED,
  terms: 'Table 14 from the Embodied Perceptual Knowledge Findings of EMNLP 2025 paper (2025.findings-emnlp.920, ACL Anthology, CC BY 4.0).',
  headline: 'Overall All Sensory accuracy (%) on PerceptualQA across 24 models from Table 14, with visual and non-visual modality and subtask accuracies in parts.',
  parts: {
    visual: { name: 'Visual Overall', group: 'Modality' },
    nonVisual: { name: 'Non-Visual Overall', group: 'Modality' },
    vCa: { name: 'Visual Color Attributes (V-CA)', group: 'Subtask' },
    vCn: { name: 'Visual Colors in Nature (V-CN)', group: 'Subtask' },
    vGt: { name: 'Visual Geometry and Transformations (V-GT)', group: 'Subtask' },
    vS: { name: 'Visual Symbols (V-S)', group: 'Subtask' },
    vB: { name: 'Visual Body (V-B)', group: 'Subtask' },
    auditory: { name: 'Auditory (A)', group: 'Subtask' },
    tactile: { name: 'Tactile (T)', group: 'Subtask' },
    gustatory: { name: 'Gustatory (G)', group: 'Subtask' },
    olfactory: { name: 'Olfactory (O)', group: 'Subtask' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t14Idx = text.indexOf('Table 14: Detailed Results on PerceptualQA');
    if (t14Idx < 0) throw new Error('embodied-perceptual-knowledge: Table 14 not found');
    const hdrIdx = text.lastIndexOf('All Sensory', t14Idx);
    if (hdrIdx < 0) throw new Error('embodied-perceptual-knowledge: Table 14 header not found');
    const sec = text.slice(hdrIdx, t14Idx);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 12 || nums.some((n) => !Number.isFinite(n))) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: nums[0],
        metrics: {
          visual: nums[1],
          vCa: nums[2],
          vCn: nums[3],
          vGt: nums[4],
          vS: nums[5],
          vB: nums[6],
          nonVisual: nums[7],
          auditory: nums[8],
          tactile: nums[9],
          gustatory: nums[10],
          olfactory: nums[11],
        },
      });
    }
    if (rows.length < 24) throw new Error(`embodied-perceptual-knowledge: expected 24 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
