import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.698.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.emnlp-main.698/';

interface SlangRow {
  f1: number;
  rougeL: number;
  simcse: number;
  acc: number;
}

const MODEL_ORDER = [
  'GPT-3.5 (1106)',
  'GPT-4 (0613)',
  'Claude 3 Opus',
  'Claude 3 Sonnet',
  'Claude 3 Haiku',
  'Mistral-7B-Instruct-v0.1',
  'Llama-2-7B-Chat',
] as const;

const METHOD_MAP: Record<string, string> = {
  direct: 'Direct',
  cot: 'CoT',
  cauview: 'CauView',
  focus: 'FOCUS',
};

function parseSlangTable(sec: string): Map<string, SlangRow> {
  const out = new Map<string, SlangRow>();
  const rowRe =
    /(Direct|CoT|CauView|F\s*OCUS(?:\s*\(Ours\))?)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(\d+\.\d+)\s*$/i;
  const parsed: Array<{ method: string; row: SlangRow }> = [];
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(rowRe);
    if (!m) continue;
    const rawMethod = cleanCell(m[1]).replace(/\s*\(Ours\)/i, '').replace(/\s+/g, '').toLowerCase();
    const method = METHOD_MAP[rawMethod];
    if (!method) continue;
    parsed.push({
      method,
      row: {
        f1: round(Number(m[2]) * 100, 2),
        rougeL: round(Number(m[8]) * 100, 2),
        simcse: round(Number(m[10]) * 100, 2),
        acc: Number(m[11]),
      },
    });
  }
  if (parsed.length !== MODEL_ORDER.length * 4) {
    throw new Error(`slang-concept: expected ${MODEL_ORDER.length * 4} method rows, got ${parsed.length}`);
  }
  for (let i = 0; i < MODEL_ORDER.length; i++) {
    for (let j = 0; j < 4; j++) {
      const item = parsed[i * 4 + j];
      out.set(`${MODEL_ORDER[i]}\0${item.method}`, item.row);
    }
  }
  return out;
}

export default {
  benchmark: 'slang-concept',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SLANG (ACL Anthology 2024.emnlp-main.698, Tables 4 and 5), licensed under CC BY 4.0.',
  parts: {
    factualAcc: { name: 'Factual Accuracy', group: 'Dataset', unit: '%', better: 'higher' },
    counterfactualAcc: { name: 'Counterfactual Accuracy', group: 'Dataset', unit: '%', better: 'higher' },
  },
  stats: {
    factualF1: { name: 'Factual F1', unit: '%', better: 'higher' },
    counterfactualF1: { name: 'Counterfactual F1', unit: '%', better: 'higher' },
    factualRougeL: { name: 'Factual ROUGE-L', unit: '%', better: 'higher' },
    counterfactualRougeL: { name: 'Counterfactual ROUGE-L', unit: '%', better: 'higher' },
    factualSimCSE: { name: 'Factual SimCSE', unit: '%', better: 'higher' },
    counterfactualSimCSE: { name: 'Counterfactual SimCSE', unit: '%', better: 'higher' },
  },
  headline:
    'Mean accuracy (%) averaged across the Factual (Table 4) and Counterfactual (Table 5) SLANG datasets in Appendix C of the EMNLP 2024 paper, across Direct, CoT, CauView, and FOCUS prompting settings. Higher is better. Appendix A.1 specifies exact snapshots: gpt-3.5-turbo-1106, gpt-4-0613, claude-3-opus-20240229, claude-3-sonnet-20240229, claude-3-haiku-20240307, mistral-7b-instruct-v0.1, and llama-2-7b-chat.',
  aliases: {
    'GPT-3.5 (1106)': 'gpt-3-5-turbo-nov-2023',
    'GPT-4 (0613)': 'gpt-4-jun-2023',
    'Claude 3 Opus': 'claude-3-opus',
    'Claude 3 Sonnet': 'claude-3-sonnet',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t4 = sliceBetween(text, /Needle In A Haystack Test/i, /Table 4:\s*Performance results on the factual dataset/i, 12000);
    const t5 = sliceBetween(text, /Table 4:\s*Performance results on the factual dataset/i, /Table 5:\s*Performance results on the counterfactual dataset/i, 12000);

    const factual = parseSlangTable(t4);
    const counter = parseSlangTable(t5);

    const rows: LeaderboardRow[] = [];
    for (const [key, f] of factual) {
      const c = counter.get(key);
      if (!c) throw new Error(`slang-concept: missing counterfactual entry for ${key}`);
      const [model, setting] = key.split('\0');
      rows.push({
        model,
        setting,
        score: round((f.acc + c.acc) / 2, 2),
        metrics: {
          factualAcc: f.acc,
          counterfactualAcc: c.acc,
          factualF1: f.f1,
          counterfactualF1: c.f1,
          factualRougeL: f.rougeL,
          counterfactualRougeL: c.rougeL,
          factualSimCSE: f.simcse,
          counterfactualSimCSE: c.simcse,
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
