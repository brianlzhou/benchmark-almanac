import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.1171.pdf';

// Exact model versions and checkpoints specified in Appendix B.1 Table 6.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-05-13',
  'GPT-4-Turbo': 'gpt-4-turbo-2024-04-09',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Mixtral-8x7B': 'Mixtral-8x7B-Instruct-v0.1',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.3',
  'Qwen2-72B': 'Qwen2-72B-Instruct',
  'Qwen2-7B': 'Qwen2-7B-Instruct',
  'DeepSeek-V2': 'DeepSeek-V2-Lite-Chat',
  'GLM-4': 'GLM-4-9B-Chat',
};

const board: Leaderboard = {
  benchmark: 'dyntom',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.17663',
  feed: FEED,
  terms: 'Table 3 from the DynToM ACL 2025 paper (2025.acl-long.1171, ACL Anthology, CC BY 4.0).',
  headline: 'Overall accuracy (%) under vanilla prompting across all 78,100 DynToM questions from Table 3, with Understanding (U) and Transformation (T) sub-scores across Belief, Emotion, Intention, and Action in parts and Chain-of-Thought overall accuracy in stats.',
  parts: {
    beliefU: { name: 'Belief Understanding', group: 'Understanding', unit: '%' },
    beliefT: { name: 'Belief Transformation', group: 'Transformation', unit: '%' },
    emotionU: { name: 'Emotion Understanding', group: 'Understanding', unit: '%' },
    emotionT: { name: 'Emotion Transformation', group: 'Transformation', unit: '%' },
    intentionU: { name: 'Intention Understanding', group: 'Understanding', unit: '%' },
    intentionT: { name: 'Intention Transformation', group: 'Transformation', unit: '%' },
    actionU: { name: 'Action Understanding', group: 'Understanding', unit: '%' },
    actionT: { name: 'Action Transformation', group: 'Transformation', unit: '%' },
  },
  stats: {
    cotAvg: { name: 'CoT Prompting Overall Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Belief\s+Emotion\s+Intention\s+Action/, /Table 3:\s*LLMs/i, 5000);
    const vanilla = new Map<string, number[]>();
    const cot = new Map<string, number>();

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-+ ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (/^(?:Human|LLM(?:\+CoT)?\s*AVG\.?)$/i.test(rawName)) continue;
      const nums = m.slice(2, 11).map(Number);
      if (/\+CoT$/i.test(rawName)) {
        const base = rawName.replace(/\+CoT$/i, '').trim();
        cot.set(base, nums[8]);
      } else {
        vanilla.set(rawName, nums);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawName, nums] of vanilla) {
      const mapped = MODEL_MAP[rawName] ?? rawName;
      const metrics: Record<string, number> = {
        beliefU: nums[0],
        beliefT: nums[1],
        emotionU: nums[2],
        emotionT: nums[3],
        intentionU: nums[4],
        intentionT: nums[5],
        actionU: nums[6],
        actionT: nums[7],
      };
      const cotScore = cot.get(rawName);
      if (cotScore !== undefined) metrics.cotAvg = cotScore;
      rows.push({
        model: guardSnapshot(mapped),
        score: nums[8],
        metrics,
      });
    }
    if (rows.length !== 10) throw new Error(`dyntom: expected 10 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
