import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.findings-acl.808.pdf';

const MODEL_MAP: Record<string, string> = {
  ChatGPT: 'GPT-3.5-Turbo (snapshot unspecified)',
  'InternLm-7b': 'InternLM-7B',
  'Llama2-7b': 'Llama-2-7B',
  'Llama2-13b': 'Llama-2-13B',
  'Llama2-70b': 'Llama-2-70B',
  'CodeLlama-7b': 'CodeLlama-7B',
  'CodeLlama-13b': 'CodeLlama-13B',
  'CodeLlama-34b': 'CodeLlama-34B',
  'CodeLlama-7b-Python': 'CodeLlama-7B-Python',
  'CodeLlama-13b-Python': 'CodeLlama-13B-Python',
};

const board: Leaderboard = {
  benchmark: 'oop-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-acl.808/',
  feed: FEED,
  terms: 'Table 2 from the OOP Benchmark Findings of ACL 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot pass@1 under the OOP-aware pass@o metric across 431 object-oriented Python programming tasks (Table 2), with standard pass@1 and pass@100 in stats.',
  stats: {
    pass1K: { name: 'Standard pass@1 (pass@k)', unit: '%' },
    pass80O: { name: 'OOP pass@80 (pass@o)', unit: '%' },
    pass100O: { name: 'OOP pass@100 (pass@o)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+pass@k\s+pass@o\s+∆/, /Table 2:\s*Performance of 23/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const label = r.label.replace(/^(?:General|Specialized)\s+/i, '').trim();
      if (!label || isRefRow(label)) continue;
      const [p1k, p1o, , , p80o, , , p100o] = r.nums;
      if (!Number.isFinite(p1o)) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: p1o,
        metrics: {
          ...(Number.isFinite(p1k) ? { pass1K: p1k } : {}),
          ...(Number.isFinite(p80o) ? { pass80O: p80o } : {}),
          ...(Number.isFinite(p100o) ? { pass100O: p100o } : {}),
        },
      });
    }
    if (rows.length < 20) throw new Error('OOP Benchmark Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
