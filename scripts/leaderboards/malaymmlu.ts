import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.36.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-emnlp.36/';

const ORG_PREFIX_RE =
  /^(?:OpenAI|Meta|Qwen \(Alibaba\)|Zhipu|Google|SAIL \(Sea\)|Cohere for AI|OpenGVLab|Damo \(Alibaba\)|01\.AI|Baichuan|Mesolitica|Yellow\.ai)\s+/i;

function normKey(s: string): string {
  return s
    .replace(/[†‡]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\bQwen\s+2\.5\b/i, 'Qwen-2.5')
    .trim()
    .toLowerCase();
}

export default {
  benchmark: 'malaymmlu',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MalayMMLU (EMNLP 2024 Findings, 2024.findings-emnlp.36, Tables 4 and 17), licensed under CC BY 4.0.',
  parts: {
    language: { name: 'Language', group: 'Topic', unit: '%', better: 'higher' },
    humanities: { name: 'Humanities', group: 'Topic', unit: '%', better: 'higher' },
    stem: { name: 'STEM', group: 'Topic', unit: '%', better: 'higher' },
    social_science: { name: 'Social Science', group: 'Topic', unit: '%', better: 'higher' },
    others: { name: 'Others', group: 'Topic', unit: '%', better: 'higher' },
  },
  headline:
    'Zero-shot first-token average accuracy (%) across all 24,213 MalayMMLU questions from Table 4 (EMNLP 2024 Findings), with topic accuracies in parts. Higher is better. Exact Hugging Face and API model sources follow Table 17. Gemma-2 (9B) stays unaliased because Table 4 and Section 5.2 state 9B while Table 17 lists google/gemma-2-27b-it.',
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'meta-llama/Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'meta-llama/Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'meta-llama/Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'meta-llama/Llama-2-13b-chat-hf': 'llama-2-chat-13b',
    'meta-llama/Llama-2-7b-chat-hf': 'llama-2-chat-7b',
    'meta-llama/Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'meta-llama/Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Qwen/Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen/Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen/Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen/Qwen2-VL-2B-Instruct': 'qwen2-vl-2b-instruct',
    'Qwen/Qwen1.5-14B-Chat': 'qwen1-5-14b-chat',
    'Qwen/Qwen1.5-7B-Chat': 'qwen1-5-7b-chat',
    'Qwen/Qwen1.5-4B-Chat': 'qwen1-5-4b-chat',
    'glm-4-plus': 'glm-4-plus',
    'glm-4': 'glm-4',
    'THUDM/glm-4-9b-chat': 'glm-4-9b-chat',
    'google/gemma-7b-it': 'gemma-7b',
    'google/gemma-2b-it': 'gemma-2b',
    'CohereForAI/c4ai-command-r-08-2024': 'c4ai-command-r-08-2024',
    'OpenGVLab/InternVL2-40B': 'internvl2-40b',
    'mistral-community/pixtral-12b': 'pixtral-12b',
    'mistralai/Mistral-Small-Instruct-2409': 'mistral-small-v24-09',
    'mistralai/Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'microsoft/Phi-3-medium-4k-instruct': 'phi-3-medium-14b',
    'microsoft/Phi-3-mini-4k-instruct': 'phi-3-mini-3-8b',
    '01-ai/Yi-1.5-9B-Chat': 'yi-1-5-9b-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec17 = sliceBetween(text, /Models \(#params\)\s+Source/i, /Table 17:/i, 5000);
    const sourceMap = new Map<string, string>();
    for (const line of sec17.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}(\S+)\s*$/);
      if (!m) continue;
      if (/^Models\b/i.test(m[1])) continue;
      sourceMap.set(normKey(m[1]), m[2].trim());
    }

    const sec4 = sliceBetween(text, /Organization\s+Model\s+Vision/i, /Table 4:/i, 8000);
    const parsed = parsePdfRows(sec4, {
      minNums: 6,
      maxNums: 6,
      skipRe: /^Random\b/i,
    });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const cleanLabel = r.label.replace(ORG_PREFIX_RE, '').trim();
      if (/^Random$/i.test(cleanLabel)) continue;

      let model: string;
      if (/^Gemma-2\s*\(9B\)$/i.test(cleanLabel)) {
        // Table 4 and Section 5.2 report Gemma-2 (9B), whereas Table 17 lists google/gemma-2-27b-it.
        model = 'Gemma-2 (9B, Table 17 lists 27B)';
      } else {
        const src = sourceMap.get(normKey(cleanLabel));
        if (!src) throw new Error(`malaymmlu: missing Table 17 source for "${cleanLabel}"`);
        model = /komodo-7b-base/i.test(src) ? 'Komodo-7B-Base' : guardSnapshot(src);
      }

      const [language, humanities, stem, socialScience, others, avg] = r.nums;
      rows.push({
        model,
        score: avg,
        metrics: {
          language,
          humanities,
          stem,
          social_science: socialScience,
          others,
        },
      });
    }
    if (rows.length !== 44) throw new Error(`malaymmlu: expected 44 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
