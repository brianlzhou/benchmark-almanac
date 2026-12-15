import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.771.pdf';

// Section 5.1 explicitly specifies base (pretrained) models for all CLMs and Flan-T5-220M/770M.
const MODEL_MAP: Record<string, string> = {
  'Flan-T5-220M': 'Flan-T5-base',
  'Flan-T5-770M': 'Flan-T5-large',
  'Llama-2-7b': 'Llama-2-7B',
  'Llama-3.1-8B': 'Llama-3.1-8B-Base',
  'Llama-3.2-1B': 'Llama-3.2-1B-Base',
  'Qwen-2.5-1.5B': 'Qwen2.5-1.5B-Base',
  'Qwen-2.5-7B': 'Qwen2.5-7B-Base',
  'Gemma-3-1B-pt': 'gemma-3-1b-pt',
};

const board: Leaderboard = {
  benchmark: 'wikidyk',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.771/',
  feed: FEED,
  terms: 'Table 3 from the WikiDYK ACL 2026 paper (2026.acl-long.771, ACL Anthology, CC BY 4.0).',
  headline: 'Mean substring match accuracy (%) across the four WikiDYK knowledge dimensions (Reliability, Generality, Paraphrase, Portability) for static base models and top-3 Wikipedia RAG from Table 3, with all five dimensions in parts and mean token F1 in stats.',
  parts: {
    reliability: 'Reliability',
    generality: 'Generality',
    paraphrase: 'Paraphrase',
    portability: 'Portability',
    locality: 'Locality',
  },
  stats: {
    avgF1: { name: 'Mean Token F1 (4 Knowledge Dimensions)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Reliability\s+Generality\s+Paraphrase\s+Portability\s+Locality/,
      /Table 3:\s*Performance comparison between static models and \+RAG/,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    let currentModel = '';

    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^([+A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)$/);
      if (!m) continue;
      const token = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10 || nums.some((n) => !Number.isFinite(n))) continue;
      const isRag = token === '+RAG';
      if (!isRag) currentModel = token;
      if (!currentModel) continue;

      const avgMatch = round((nums[0] + nums[2] + nums[4] + nums[6]) / 4, 2);
      const avgF1 = round((nums[1] + nums[3] + nums[5] + nums[7]) / 4, 2);
      rows.push({
        model: MODEL_MAP[currentModel] ?? currentModel,
        setting: isRag ? 'Top-3 Wikipedia RAG' : 'Static (no retrieval)',
        score: avgMatch,
        metrics: {
          reliability: nums[0],
          generality: nums[2],
          paraphrase: nums[4],
          portability: nums[6],
          locality: nums[8],
          avgF1,
        },
      });
    }
    if (rows.length < 13) throw new Error(`wikidyk: expected 13 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
