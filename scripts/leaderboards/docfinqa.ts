import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-short.42.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.acl-short.42/';

export default {
  benchmark: 'docfinqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DocFinQA (ACL Anthology 2024.acl-short.42, Table 3), licensed under CC BY 4.0.',
  parts: {
    colbert: { name: 'ColBERT', group: 'Retriever', unit: '%', better: 'higher' },
    sentbert: { name: 'Sentence-BERT', group: 'Retriever', unit: '%', better: 'higher' },
    ada: { name: 'OpenAI Ada', group: 'Retriever', unit: '%', better: 'higher' },
  },
  headline:
    'Execution accuracy (%) on the DocFinQA test set with the fine-tuned ColBERT retriever (FT ColB) in Table 3 of the DocFinQA paper (ACL Anthology 2024.acl-short.42), with zero-shot ColBERT, Sentence-BERT, and Ada retrievers in parts. Higher is better. Fine-tuned Llama 2/7B+SFT is kept separate, and undated Mistral-7B and GPT-3.5 are guarded.',
  aliases: {
    'Llama 2-7B': 'llama-2-7b',
    'Llama 2-13B': 'llama-2-13b',
    'MPT-7B': 'mpt-7b',
    'MPT-30B': 'mpt-30b',
    'Falcon-7B': 'falcon-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\/Size\s+ColB\s+SentB\s+ADA\s+FT ColB/i, /Table 3:\s*Performance on DocFinQA/i, 2000);
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*(Falcon\/7B|MPT\/7B|MPT\/30B|Llama 2\/7B\+SFT|Llama 2\/7B|Llama 2\/13B|CodeLlama\/7B|CodeLlama\/13B|Mistral\/7B|GPT-3\.5\/-)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/;
    for (const line of sec.split(/\r?\n/)) {
      const left = line.slice(0, 62);
      const m = left.match(rowRe);
      if (!m) continue;
      let raw = cleanCell(m[1]).replace(/\/-$/, '').replace('/', '-');
      if (/^GPT-3\.5$/i.test(raw)) raw = 'GPT-3.5-Turbo';
      const [colbert, sentbert, ada, ftColb] = m.slice(2, 6).map(Number);
      rows.push({
        model: guardSnapshot(raw),
        score: ftColb,
        metrics: { colbert, sentbert, ada },
      });
    }
    if (rows.length !== 10) throw new Error(`docfinqa: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
