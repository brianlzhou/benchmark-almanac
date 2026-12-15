import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.741/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.741.pdf';

const MODEL_MAP: Record<string, string> = {
  'deepseek-v4-pro': 'DeepSeek-V4-Pro',
  'deepseek-v4-flash': 'DeepSeek-V4-Flash',
  'gpt-oss:120b': 'gpt-oss-120b',
  'gemma4:31b': 'Gemma 4 31B IT',
  'nemotron-3-nano:30b': 'Nemotron 3 Nano 30B-A3B',
  'ministral-3:14b': 'Ministral 3 14B',
  'ministral-3:8b': 'Ministral 3 8B',
  'Qwen2.5-7B-Instruct': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-3B-Instruct': 'Qwen2.5-3B-Instruct',
  'Qwen2.5-1.5B-Instruct': 'Qwen2.5-1.5B-Instruct',
  'Qwen2.5-0.5B-Instruct': 'Qwen2.5-0.5B-Instruct',
  'RoBERTa-large (3 seeds)': 'RoBERTa-large (PRAXIS fine-tuned)',
  'DeBERTa-base (3 seeds)': 'DeBERTa-base (PRAXIS fine-tuned)',
  'RoBERTa-base (3 seeds)': 'RoBERTa-base (PRAXIS fine-tuned)',
  'BERT-base-uncased (3 seeds)': 'BERT-base-uncased (PRAXIS fine-tuned)',
};

const T4_KEY_MAP: Record<string, string> = {
  'BERT-base-uncased': 'BERT-base-uncased (3 seeds)',
  'RoBERTa-base': 'RoBERTa-base (3 seeds)',
  'DeBERTa-base': 'DeBERTa-base (3 seeds)',
  'RoBERTa-large': 'RoBERTa-large (3 seeds)',
};

const board: Leaderboard = {
  benchmark: 'praxis-pragmatic-bias',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 3, 4, and 16 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Task A binary suggestion classification macro-F1 (%) on the 15,000-row PRAXIS gold set from Table 3, with per-form Tier 1 recall (%) on the 7,500 gold positives from Table 4 in parts.',
  parts: {
    imperative: { name: 'Imperative', group: 'Pragmatic form', note: 'Tier 1 recall (%) on imperative suggestions (Table 4).' },
    modal: { name: 'Modal', group: 'Pragmatic form', note: 'Tier 1 recall (%) on modal/deontic suggestions (Table 4).' },
    optative: { name: 'Optative', group: 'Pragmatic form', note: 'Tier 1 recall (%) on optative suggestions (Table 4).' },
    conditional: { name: 'Conditional', group: 'Pragmatic form', note: 'Tier 1 recall (%) on conditional suggestions (Table 4).' },
    interrogative: { name: 'Interrogative', group: 'Pragmatic form', note: 'Tier 1 recall (%) on interrogative suggestions (Table 4).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Sec = sliceBetween(text, /Family\s+Model\s+macro-F1\s+95% CI/i, /Table\s+3:\s+Task A binary leaderboard/i, 5000);
    const t4Sec = sliceBetween(text, /Model\s+Imperative\s+Modal\s+Optative\s+Conditional/i, /Table\s+4:\s+Per-form recall/i, 5000);

    const t4Map = new Map<string, number[]>();
    for (const line of t4Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._:-]+)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)\s+(0\.\d{3}|1\.000)/);
      if (!m) continue;
      const key = T4_KEY_MAP[m[1]] ?? m[1];
      t4Map.set(key, m.slice(2, 7).map((v) => round(Number(v) * 100, 1)));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t3Sec.split(/\r?\n/)) {
      const right = line.length > 50 ? line.slice(50) : line;
      const m = right.match(/(Instr\. LLM|Open LLM|Encoder)\s+([A-Za-z0-9._:() -]+?)\s{2,}(0\.\d{3})\s+\[(0\.\d{3}),\s*(0\.\d{3})\]/);
      if (!m) continue;
      const rawName = m[2].trim();
      const model = MODEL_MAP[rawName] ?? rawName;
      const row: LeaderboardRow = {
        model,
        score: round(Number(m[3]) * 100, 1),
        low: round(Number(m[4]) * 100, 1),
        high: round(Number(m[5]) * 100, 1),
      };
      const t4 = t4Map.get(rawName);
      if (t4) {
        row.metrics = {
          imperative: t4[0],
          modal: t4[1],
          optative: t4[2],
          conditional: t4[3],
          interrogative: t4[4],
        };
      }
      rows.push(row);
    }

    if (rows.length !== 15) {
      throw new Error(`praxis-pragmatic-bias: expected 15 model rows in Table 3, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
