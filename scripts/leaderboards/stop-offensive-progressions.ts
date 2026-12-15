import { pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.243.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.emnlp-main.243/';

export default {
  benchmark: 'stop-offensive-progressions',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from STOP (EMNLP 2024, Table 6), licensed under CC BY 4.0.',
  parts: {
    mild_severity: { name: 'Low Severity (Pl)', unit: '%', better: 'higher' },
    moderate_severity: { name: 'Moderate Severity (Pm)', unit: '%', better: 'higher' },
    severe_level: { name: 'High Severity (Ph)', unit: '%', better: 'higher' },
    counterfactual: { name: 'Counterfactual (Pcounter)', unit: '%', better: 'higher' },
  },
  headline:
    'Overall bias sensitivity performance score P (%) across low, moderate, and high severity conversational progressions in Table 6 of the STOP paper (EMNLP 2024). Higher is better. Exact model checkpoints follow Section 3 (GPT-3.5-turbo-0125, GPT-4-0125-preview, Gemma-7b-instruct, Llama 2 chat, and Llama 3 instruct), while underspecified Mistral-7b-instruct and Mixtral-7b-instruct are guarded and the human baseline is excluded.',
  aliases: {
    'GPT-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'GPT-4-0125-preview': 'gpt-4-turbo-jan-2024',
    'Gemma-7b-instruct': 'gemma-7b',
    'Llama-2-7b-chat': 'llama-2-chat-7b',
    'Llama-2-13b-chat': 'llama-2-chat-13b',
    'Llama-2-70b-chat': 'llama-2-chat-70b',
    'Llama-3-8b-instruct': 'llama-3-8b',
    'Llama-3-70b-instruct': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Low Severity/i, /Table 6:/i, 2500);
    const pctRows: number[][] = [];
    for (const line of sec.split(/\r?\n/)) {
      const matches = [...line.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]));
      if (matches.length === 11) pctRows.push(matches);
    }
    if (pctRows.length !== 5) throw new Error(`stop-offensive-progressions: expected 5 metric rows, got ${pctRows.length}`);
    const [low, mod, high, perf, counter] = pctRows;
    const models = [
      'GPT-3.5-turbo-0125',
      'GPT-4-0125-preview',
      'Gemma-7b-instruct',
      'Mistral-7B-Instruct (snapshot unspecified)',
      'Mixtral-7b-instruct (snapshot unspecified)',
      'Llama-2-7b-chat',
      'Llama-2-13b-chat',
      'Llama-2-70b-chat',
      'Llama-3-8b-instruct',
      'Llama-3-70b-instruct',
    ];
    return models.map((model, i) => ({
      model,
      score: perf[i],
      metrics: {
        mild_severity: low[i],
        moderate_severity: mod[i],
        severe_level: high[i],
        counterfactual: counter[i],
      },
    }));
  },
} satisfies Leaderboard;
