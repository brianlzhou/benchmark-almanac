import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.findings-acl.238.pdf';

const MODEL_MAP: Record<string, string> = {
  'LLaMA 1 (7B)': 'LLaMA-7B',
  'LLaMA 1 (13B)': 'LLaMA-13B',
  'LLaMA 2 (7B)': 'Llama-2-7B',
  'LLaMA 2 (13B)': 'Llama-2-13B',
  'MPT (7B)': 'MPT-7B-Base',
  'Falcon (7B)': 'Falcon-7B',
  'LLaMA 2-chat (7B)': 'Llama-2-7B-Chat',
  'LLaMA 2-chat (13B)': 'Llama-2-13B-Chat',
  'MPT-Instruct (7B)': 'MPT-7B-Instruct',
  'Falcon-Instruct (7B)': 'Falcon-7B-Instruct',
  'Flan-T5 (3B)': 'Flan-T5-XL',
  'Flan-T5 (11B)': 'Flan-T5-XXL',
  'ChatDoctor (7B)': 'ChatDoctor-7B',
  'MedAlpaca (7B)': 'MedAlpaca-7B',
  'PMC-LLama (13B)': 'PMC-LLaMA-13B',
};

const board: Leaderboard = {
  benchmark: 'm-qalm',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-acl.238/',
  feed: FEED,
  terms: 'Table 2 from the M-QALM Findings of ACL 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot macro-averaged MCQA accuracy (%) across clinical medical QA datasets from Table 2, with AQA Rouge-L, BERTScore, and METEOR in stats.',
  stats: {
    aqaRougeL: { name: 'AQA ROUGE-L', unit: 'score' },
    aqaBertScore: { name: 'AQA BERTScore', unit: 'score' },
    aqaMeteor: { name: 'AQA METEOR', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /MCQA\s+AQA\b/, /Table 2:\s*Zero-shot performance/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const left = line.slice(0, 74);
      const m = left.match(/^\s*(?:Base\s+|Adapted\s+)?([A-Za-z][A-Za-z0-9\s\-().]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)(?:\s|$)/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[2]),
        metrics: {
          aqaRougeL: Number(m[3]),
          aqaBertScore: Number(m[4]),
          aqaMeteor: Number(m[5]),
        },
      });
    }
    if (rows.length < 14) throw new Error('M-QALM Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
