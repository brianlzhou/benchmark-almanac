import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.860.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.860/';

function canonicalName(family: string, size: string, isIt: boolean): string {
  if (family === 'Qwen2.5') return isIt ? `Qwen2.5-${size}-Instruct` : `Qwen2.5-${size}-Base`;
  if (family === 'Llama3.3') return `Llama-3.3-${size}-Instruct`;
  if (family === 'Llama3.1') return `Llama-3.1-${size}-Instruct`;
  if (family === 'Llama2') return isIt ? `Llama-2-${size}-Chat` : `Llama-2-${size}-Base`;
  if (family === 'Mistralv0.1') return 'Mixtral-8x7B-Instruct-v0.1';
  if (family === 'Mistralv0.2') return 'Mistral-7B-Instruct-v0.2';
  return `${family}-${size}`;
}

export default {
  benchmark: 'charpeval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from CHARPEVAL (ACL Anthology 2025.findings-acl.860, Table 1), licensed under CC BY 4.0.',
  headline:
    'Mean zero-shot ground-truth response selection accuracy (%) across the hCHARP and eCHARP subsets (1,080 instances each) from Table 1 of the CHARPEVAL paper, with zero-shot and few-shot subset accuracies reported as parts. Base and instruction-tuned checkpoints are kept separate, and Section 3.1 cites Mixtral of Experts (arXiv:2401.04088) for the Mistralv0.1 52B row.',
  parts: {
    hcharp_zs: { name: 'hCHARP (Zero-Shot)', group: 'Zero-Shot', unit: '%', better: 'higher' },
    echarp_zs: { name: 'eCHARP (Zero-Shot)', group: 'Zero-Shot', unit: '%', better: 'higher' },
    hcharp_fs: { name: 'hCHARP (Few-Shot)', group: 'Few-Shot', unit: '%', better: 'higher' },
    echarp_fs: { name: 'eCHARP (Few-Shot)', group: 'Few-Shot', unit: '%', better: 'higher' },
  },
  aliases: {
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-7B-Base': 'llama-2-7b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /hCHARP\s+eCHARP\s*\n.*Model\s+#P\s+IT/i,
      /Table 1:\s*CHARP\s*EVAL benchmark accuracy/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(Qwen2\.5|Llama3\.3|Llama3\.1|Llama2|Mistralv0\.1|Mistralv0\.2)\s+(\d+B)\s+([✓✗])\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const model = canonicalName(m[1], m[2], m[3] === '✓');
      const hZs = Number(m[4]);
      const hFs = Number(m[5]);
      const eZs = Number(m[6]);
      const eFs = Number(m[7]);
      rows.push({
        model,
        score: round((hZs + eZs) / 2, 2),
        metrics: {
          hcharp_zs: hZs,
          echarp_zs: eZs,
          hcharp_fs: hFs,
          echarp_fs: eFs,
        },
      });
    }

    if (rows.length !== 13) {
      throw new Error(`charpeval: expected 13 model rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
