import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact HuggingFace checkpoints from Table 19 (Appendix)
const MODEL_MAP: Record<string, string> = {
  'Aya-32B': 'Aya Expanse 32B',
  'Aya-8B': 'Aya Expanse 8B',
  'Apertus-70B': 'Apertus-70B-Instruct-2509',
  'Apertus-8B': 'Apertus-8B-Instruct-2509',
  'Gemma-3-27B': 'Gemma-3-27B-IT',
  'Gemma-3-12B': 'Gemma-3-12B-IT',
  'ALIA-40B': 'ALIA-40b-instruct-2601',
  'Llama-3-70B': 'Llama-3.1-70B-Instruct',
  'Llama-3-8B': 'Llama-3.1-8B-Instruct',
  'Salamandra-7B': 'salamandra-7b-instruct',
  'Ministral-8B': 'Ministral 8B',
  'Velvet-14B': 'Velvet-14B',
  'EuroLLM-22B': 'EuroLLM-22B-Instruct-2512',
  'EuroLLM-9B': 'EuroLLM-9B-Instruct',
  'Qwen-3.5-27B': 'Qwen3.5-27B',
  'Qwen-3.5-9B': 'Qwen3.5-9B',
  'Granite-30B': 'Granite-4.1-30B',
  'Granite-8B': 'Granite-4.1-8B',
  'ALLaM-7B': 'ALLaM-7B-Instruct-preview',
  'YandexGPT-8B': 'YandexGPT-5-Lite-8B-instruct',
  'Gaperon-8B': 'Gaperon-1125-8B-SFT',
  'Gaperon-24B': 'Gaperon-1125-24B-SFT',
  'Lucie-7B': 'Lucie-7B-Instruct-v1.1',
  'TildeOpen-30B': 'TildeOpen-30b',
  'Sabia-7B': 'sabia-7b',
  'LLaMmlein-7B': 'LLaMmlein-7B',
  'Minerva-7B': 'Minerva-7B-instruct-v1.0',
  'Olmo-3.1-32B': 'Olmo-3.1-32B-Instruct',
  'LLM-JP-8B': 'llm-jp-4-8b-instruct',
  'Olmo-3-7B': 'Olmo-3-7B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'triviaroomqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2155/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.2155.pdf',
  terms: 'Tables 10 and 19 from the TriviaRoomQA paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean multiple-choice accuracy (%) across all six parallel European languages (English, French, Italian, German, Spanish, and Dutch) from Table 10.',
  parts: {
    english: { name: 'English', group: 'Language' },
    french: { name: 'French', group: 'Language' },
    italian: { name: 'Italian', group: 'Language' },
    german: { name: 'German', group: 'Language' },
    spanish: { name: 'Spanish', group: 'Language' },
    dutch: { name: 'Dutch', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /English\s+French\s+Italian\s+German\s+Spanish\s+Dutch/, /Table\s+10:\s*Accuracy and 95% bootstrap/, 8000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.-]+)\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const vals = [m[2], m[3], m[4], m[5], m[6], m[7]].map((v) => round(Number(v) * 100, 1));
      out.push({
        model,
        score: round(vals.reduce((a, b) => a + b, 0) / 6, 2),
        metrics: {
          english: vals[0],
          french: vals[1],
          italian: vals[2],
          german: vals[3],
          spanish: vals[4],
          dutch: vals[5],
        },
      });
    }
    if (out.length !== 30) throw new Error(`triviaroomqa: expected 30 rows, got ${out.length}`);
    return out;
  },
};

export default board;
