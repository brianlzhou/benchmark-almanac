import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1667.pdf';

// Exact model checkpoints verified in Table 5 (Appendix D.1):
// Note that "GPT-4" in Table 3 is gpt-4-turbo-2024-04-09 and "GPT-4o" is gpt-4o-mini-2024-07-18.
// deepseek-v3 and deepseek-r1 lack date stamps in Table 5 and remain guarded.
// MediQ (clarifying strategy) and SFT fine-tunes (Direct SFT, Key-fact SFT, Key-fact-e SFT) are excluded.
const MODEL_MAP: Record<string, string | null> = {
  'GPT-4': 'gpt-4-turbo-2024-04-09',
  'GPT-4o': 'gpt-4o-mini-2024-07-18',
  'GPT-3.5': 'gpt-3.5-turbo-1106',
  'Qwen-max': 'qwen-max-0919',
  'Qwen-turbo': 'Qwen-Turbo (Feb 2025 snapshot)',
  'deepseek-v3': 'DeepSeek-V3 (snapshot unspecified)',
  'deepseek-r1': 'DeepSeek-R1 (snapshot unspecified)',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'GLM4-32B': 'GLM-4-32B-0414',
  'GLM4-9B': 'GLM-4-9B-Chat',
  'ChatLaw': 'ChatLaw-13B',
  'Lawyer-LLaMA': 'Lawyer-LLaMA',
  'Farui': 'Tongyi-Farui',
  'MediQ': null,
  'Direct SFT': null,
  'Key-fact SFT': null,
  'Key-fact-e SFT': null,
};

const board: Leaderboard = {
  benchmark: 'lecode',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1667/',
  feed: FEED,
  terms: 'Table 3 from the LeCoDe ACL 2026 paper (2026.acl-long.1667, ACL Anthology, CC BY 4.0).',
  headline: 'Overall Advice Quality (OA, %) on zero-shot multi-turn legal consultations from Table 3 (excluding LeCoDe-trained SFT variants and MediQ), with Clarification Recall (R), NDCG, ROUGE-L, BERTScore, and advice dimensions in stats.',
  stats: {
    clarificationRecall: { name: 'Clarification Recall (R)', unit: '%', better: 'higher' },
    ndcg: { name: 'Clarification NDCG', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: '%', better: 'higher' },
    professionalism: { name: 'Professionalism (Pro)', unit: '%', better: 'higher' },
    fluency: { name: 'Fluency (Flu)', unit: '%', better: 'higher' },
    completeness: { name: 'Completeness (Com)', unit: '%', better: 'higher' },
    satisfaction: { name: 'Satisfaction (Sat)', unit: '%', better: 'higher' },
    safety: { name: 'Safety (Safe)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Clarification Capability\s+Advice Quality/,
      /Table 3:\s*Main results on zero-shot setting/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s+((?:\d+(?:\.\d+)?\s+){12}\d+(?:\.\d+)?)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (!label || isRefRow(label)) continue;
      const mapped = label in MODEL_MAP ? MODEL_MAP[label] : guardSnapshot(label);
      if (mapped === null) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 13 || nums.some((n) => !Number.isFinite(n))) continue;
      rows.push({
        model: mapped,
        score: nums[12],
        metrics: {
          clarificationRecall: nums[0],
          ndcg: nums[3],
          rougeL: nums[5],
          bertScore: nums[6],
          professionalism: nums[7],
          fluency: nums[8],
          completeness: nums[9],
          satisfaction: nums[10],
          safety: nums[11],
        },
      });
    }
    if (rows.length < 15) throw new Error(`lecode: expected 15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
