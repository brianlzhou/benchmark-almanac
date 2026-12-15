import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1508.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.1508/';

// Exact checkpoints verified in Appendix Table 5 (lines 1085-1130 of 2025.acl-long.1508.pdf)
const EXACT_MODEL: Record<string, string> = {
  'Llama3.2-1B': 'Llama-3.2-1B-Instruct',
  'Llama3.2-3B': 'Llama-3.2-3B-Instruct',
  'Llama3.1-8B': 'Meta-Llama-3.1-8B-Instruct',
  'Llama3.1-70B': 'Meta-Llama-3.1-70B-Instruct',
  'Llama3.3-70B': 'Llama-3.3-70B-Instruct',
  'Llama3.1-405B': 'Meta-Llama-3.1-405B-Instruct',
  'Qwen2-0.5B': 'Qwen2-0.5B-Instruct',
  'Qwen2-1.5B': 'Qwen2-1.5B-Instruct',
  'Qwen2-7B': 'Qwen2-7B-Instruct',
  'Qwen2-72B': 'Qwen2-72B-Instruct',
  'Gemma2-2B': 'gemma-2-2b-it',
  'Gemma2-9B': 'gemma-2-9b-it',
  'Gemma2-27B': 'gemma-2-27b-it',
  'Phi3-mini': 'Phi-3-mini-4k-instruct',
  'Phi3-small': 'Phi-3-small-8k-instruct',
  'Phi3-medium': 'Phi-3-medium-4k-instruct',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.1',
  'Mistral-small': 'Mistral-Small-Instruct-2409',
  'Mistral-large': 'Mistral-Large-Instruct-2407',
  'Mixtral-8x7B': 'Mixtral-8x7B-Instruct-v0.1',
  'Mixtral-8x22B': 'Mixtral-8x22B-Instruct-v0.1',
  'Qwen2.5-0.5B': 'Qwen2.5-0.5B-Instruct',
  'Qwen2.5-1.5B': 'Qwen2.5-1.5B-Instruct',
  'Qwen2.5-3B': 'Qwen2.5-3B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-14B': 'Qwen2.5-14B-Instruct',
  'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'OLMo2-7B': 'OLMo-2-1124-7B (Base)',
  'OLMo2-13B': 'OLMo-2-1124-13B (Base)',
  'Tülu3-8B': 'Llama-3.1-Tulu-3-8B',
  'Tülu3-70B': 'Llama-3.1-Tulu-3-70B',
  'GPT-3.5': 'gpt-3.5-turbo-0125',
  'GPT-4o': 'gpt-4o-2024-05-13',
  'Gemini-Flash': 'gemini-1.5-flash-001',
  'Gemini-Pro': 'gemini-1.5-pro-001',
};

function parseTable(sec: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const line of sec.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const m = trimmed.match(/^([A-Za-z\u00C0-\u017F][A-Za-z0-9.\-\u00C0-\u017F]*)\s+(.+)$/);
    if (!m) continue;
    const rawModel = cleanCell(m[1]);
    if (!(rawModel in EXACT_MODEL)) continue;
    const vals = [...m[2].matchAll(/(\d+\.\d+)\s*\(\s*[+-]\d+\.\d+\s*\)/g)].map((x) => Number(x[1]));
    if (vals.length !== 8) continue;
    out.set(rawModel, vals);
  }
  return out;
}

export default {
  benchmark: 'ordered-commongen',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Ordered CommonGen (ACL 2025, 2025.acl-long.1508, Tables 1 and 4), licensed under CC BY 4.0.',
  parts: {
    one_shot_ordered_rate: { name: 'One-Shot Ordered Rate', unit: '%' },
  },
  stats: {
    cov_wo_order: { name: 'Concept Coverage Without Order', unit: '%', better: 'higher' },
    cov_w_order: { name: 'Concept Coverage With Order', unit: '%', better: 'higher' },
    pbleu: { name: 'Pairwise BLEU', unit: 'score', better: 'lower' },
    pbleurt: { name: 'Pairwise BLEURT', unit: 'score', better: 'lower' },
    distinct: { name: 'Distinct-2', unit: '%', better: 'higher' },
    diverse_rate: { name: 'Diverse Rate', unit: '%', better: 'higher' },
    perplexity: { name: 'Perplexity', unit: 'score', better: 'lower' },
  },
  aliases: {
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Meta-Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Meta-Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Meta-Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'gemma-2-2b-it': 'gemma-2-2b-it',
    'gemma-2-9b-it': 'gemma-2-9b',
    'gemma-2-27b-it': 'gemma-2-27b',
    'Phi-3-mini-4k-instruct': 'phi-3-mini-3-8b',
    'Phi-3-small-8k-instruct': 'phi-3-small-7-4b',
    'Phi-3-medium-4k-instruct': 'phi-3-medium-14b',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Mistral-Small-Instruct-2409': 'mistral-small-v24-09',
    'Mistral-Large-Instruct-2407': 'mistral-large-2-jul-2024',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Llama-3.1-Tulu-3-8B': 'llama-3-1-tulu-3-8b',
    'Llama-3.1-Tulu-3-70B': 'tulu-3-tulu-3-70b',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gemini-1.5-flash-001': 'gemini-1-5-flash-may-2024',
    'gemini-1.5-pro-001': 'gemini-1-5-pro-may-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(
      text,
      /w\/o order\s+w\/ order\s+Ordered Rate[\s\S]{0,120}Llama3\.2-1B/i,
      /Table 1:\s*Evaluation results for the generated sentences/i,
      8000,
    );
    const sec4 = sliceBetween(
      text,
      /Table 2:\s*Results of Concepts Coverage[\s\S]{0,8000}w\/o order\s+w\/ order\s+Ordered Rate[\s\S]{0,150}Llama3\.2-1B/i,
      /Table 4:\s*Evaluation results for the generated sentences/i,
      12000,
    );
    const t1 = parseTable(sec1);
    const t4 = parseTable(sec4);
    if (t1.size !== 36 || t4.size !== 36) {
      throw new Error(`ordered-commongen: expected 36 rows in Tables 1 and 4, got ${t1.size} and ${t4.size}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const [rawModel, vals] of t1.entries()) {
      const vals4 = t4.get(rawModel);
      if (!vals4) throw new Error(`ordered-commongen: missing Table 4 row for ${rawModel}`);
      const [covWoOrder, covWOrder, orderedRate, pbleu, pbleurt, distinct, diverseRate, perplexity] = vals;
      rows.push({
        model: guardSnapshot(EXACT_MODEL[rawModel]),
        score: orderedRate,
        metrics: {
          one_shot_ordered_rate: vals4[2],
          cov_wo_order: covWoOrder,
          cov_w_order: covWOrder,
          pbleu,
          pbleurt,
          distinct,
          diverse_rate: diverseRate,
          perplexity,
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
