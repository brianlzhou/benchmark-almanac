// FinDVer evaluates entailment classification of financial report claims across information extraction, math, and knowledge reasoning.
// Reads Table 4 (testmini accuracy under RAG and Long-Context CoT settings) from the EMNLP 2024 ACL Anthology paper PDF.
// Open-source model aliases follow Table 8 in the paper appendix, which lists exact Hugging Face checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/2024.emnlp-main.818.pdf';

const board: Leaderboard = {
  benchmark: 'findver',
  static: 'paper',
  url: 'https://aclanthology.org/2024.emnlp-main.818/',
  feed: FEED,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2024.emnlp-main.818/.',
  parts: {
    fdvIe: { name: 'FDV-IE (Information Extraction)', unit: '%' },
    fdvMath: { name: 'FDV-MATH (Numerical Reasoning)', unit: '%' },
    fdvKnow: { name: 'FDV-KNOW (Knowledge Reasoning)', unit: '%' },
  },
  aliases: {
    'Gemma-7B': 'gemma-7b',
    'GLM-4-9b': 'glm-4-9b-chat',
    'Mistral-7B-v3': 'mistral-7b-instruct-v0-3',
    'Mixtral-8x22B': 'mixtral-8x22b',
    'Qwen2-72B': 'qwen2-72b',
    'Yi-1.5-34B': 'yi-1-5-34b',
    'Phi-3-medium-4k': 'phi-3-medium-14b',
    'Phi-3-medium-128k': 'phi-3-medium-128k-instruct',
    'Meta-Llama-3-8B': 'llama-3-8b',
    'Meta-Llama-3-70B': 'llama-3-70b',
    'C4AI Command R+': 'command-r-plus',
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 4: Accuracy of entailment classification')[0]?.split('Open-source LLMs').at(-1);
    if (!block?.includes('Claude-3.5-Sonnet') || !block.includes('InternLM2-Math-7b')) {
      throw new Error('FinDVer Table 4 missing');
    }
    const AMBIGUOUS = new Set(['GPT-4o', 'Gemini-1.5-Flash']);
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(?:(?:Math|MoE)\s+)?(\d+\.\d+|–)\s+(\d+\.\d+)\s+(\d+\.\d+|–)\s+(\d+\.\d+)\s+(\d+\.\d+|–)\s+(\d+\.\d+)\s+(\d+\.\d+|–)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawModel = m[1].trim();
      if (/^(?:Human|Random)/i.test(rawModel)) continue;
      const model = AMBIGUOUS.has(rawModel) ? `${rawModel} (snapshot unspecified)` : rawModel;
      // RAG setting (always present)
      rows.push({
        model,
        score: Number(m[9]),
        setting: 'RAG, CoT, testmini',
        metrics: {
          fdvIe: Number(m[3]),
          fdvMath: Number(m[5]),
          fdvKnow: Number(m[7]),
        },
      });
      // Long-context setting (when present)
      if (m[8] !== '–') {
        rows.push({
          model,
          score: Number(m[8]),
          setting: 'Long-context, CoT, testmini',
          metrics: {
            fdvIe: Number(m[2]),
            fdvMath: Number(m[4]),
            fdvKnow: Number(m[6]),
          },
        });
      }
    }
    return checked(rows, 24);
  },
};

export default board;
