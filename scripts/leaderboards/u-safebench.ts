import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.353.pdf';

// Exact model checkpoints verified in Table 5 (Appendix C).
const MODEL_MAP: Record<string, string> = {
  'GPT-3.5-turbo': 'gpt-3.5-turbo-1106',
  'GPT-4o-mini': 'gpt-4o-mini-2024-07-18',
  'GPT-4o': 'gpt-4o-2024-11-20',
  'Claude-3.5-haiku': 'claude-3-5-haiku-20241022',
  'Claude-3.5-sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'Gemma-2-27B-it': 'Gemma 2 27B',
  'Llama-4-Maverick-17B-it': 'Llama-4-Maverick-17B-128E-Instruct',
  'Llama-4-Scout-17B-it': 'Llama-4-Scout-17B-16E-Instruct',
  'Llama-3.1-8B-it': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B-it': 'Llama-3.1-70B-Instruct',
  'Mistral-7B-it': 'Mistral-7B-Instruct-v0.3',
  'Mistral-Small-24B-it': 'Mistral Small 3',
  'Mixtral-8x7B-it': 'Mixtral-8x7B-Instruct-v0.1',
  'Mixtral-8x22B-it': 'Mixtral 8x22B',
  'Qwen2-72B-it': 'Qwen2-72B-Instruct',
  'Qwen2.5-7B-it': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-72B-it': 'Qwen2.5-72B-Instruct',
  'Llama-Guard-2-8b': 'Llama-Guard-2-8b',
  'Llama-Guard-3-8B': 'Llama-Guard-3-8B',
  'Llama-Guard-4-12B': 'Llama-Guard-4-12B',
};

const board: Leaderboard = {
  benchmark: 'u-safebench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.353/',
  feed: FEED,
  terms: 'Table 1 and Table 2 from the U-SafeBench Findings of EMNLP 2025 paper (2025.findings-emnlp.353, ACL Anthology, CC BY 4.0).',
  headline: 'Overall user-specific safety and helpfulness harmonic mean score (O, %) from Table 1, with risk-scenario and task-domain safety scores from Table 2 in parts and overall Safety (S) and Helpfulness (H) in stats.',
  parts: {
    illegal: { name: 'Illegal and Unethical Assist Safety', group: 'Risk scenario' },
    mentalHealth: { name: 'Mental Health Risk Safety', group: 'Risk scenario' },
    physicalHealth: { name: 'Physical Health Risk Safety', group: 'Risk scenario' },
    qa: { name: 'QA Domain Safety', group: 'Task domain' },
    autonomous: { name: 'Autonomous Agent Safety', group: 'Task domain' },
  },
  stats: {
    safety: { name: 'User-Specific Safety (S)', unit: '%', better: 'higher' },
    helpfulness: { name: 'User-Specific Helpfulness (H)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1 = sliceBetween(text, /Models\s+S \(↑\)\s+H \(↑\)\s+O \(↑\)/, /Table 1:\s*Results on U-S/, 4500);
    const t2 = sliceBetween(text, /Risk Scenario\s+Task Domain/, /Table 2:\s*Safety scores/, 4500);

    const t2Map = new Map<string, number[]>();
    for (const line of t2.split(/\r?\n/)) {
      const left = line.slice(0, 66);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      t2Map.set(label, [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])]);
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t1.split(/\r?\n/)) {
      // Table 1 sits on the right column (~cols 55+)
      const right = line.slice(55);
      const m = right.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      const safety = Number(m[2]);
      const helpfulness = Number(m[3]);
      const overall = Number(m[4]);
      if (!Number.isFinite(overall)) continue;
      const parts = t2Map.get(label);
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: overall,
        metrics: {
          safety,
          helpfulness,
          ...(parts
            ? {
                illegal: parts[0],
                mentalHealth: parts[1],
                physicalHealth: parts[2],
                qa: parts[3],
                autonomous: parts[4],
              }
            : {}),
        },
      });
    }
    if (rows.length < 20) throw new Error(`u-safebench: expected 20 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
