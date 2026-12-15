import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.165.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.165/';

export default {
  benchmark: 'icr2',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ICR2 (ACL Anthology 2025.findings-acl.165, Table 2), licensed under CC BY 4.0.',
  headline:
    'Average ICR2 Exact Match accuracy (%) across NQ, HotpotQA, FEVER, and WoW under Vanilla RAG (full context with hard-negative confounders) from Table 2 (converted from 0 to 1 fractions to percentages), with Closed-book accuracy reported as a stat (Oracle RAG is excluded as a gold-passage upper bound). Undated GPT-4-turbo, inconsistent Mistral-7B version labels, Phi-3-7B-128K, and base-vs-instruct unspecified Qwen-2 models are kept guarded or unaliased.',
  parts: {
    nq: { name: 'Natural Questions', unit: '%', better: 'higher' },
    hotpotqa: { name: 'HotpotQA', unit: '%', better: 'higher' },
    fever: { name: 'FEVER', unit: '%', better: 'higher' },
    wow: { name: 'Wizard of Wikipedia', unit: '%', better: 'higher' },
  },
  stats: {
    closed_book: {
      name: 'Closed-Book Exact Match',
      unit: '%',
      better: 'higher',
      note: 'Average ICR2 Exact Match without retrieval context (Table 2 Closed-book block).',
    },
  },
  aliases: {
    'LLaMA-3-instruct-8B': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /LOFT\s+ICR2[\s\S]{0,400}Closed-book/i,
      /Table 2:\s*Performance evaluation of six LCLMs/i,
      4500,
    );
    const closedBook = new Map<string, number>();
    const rows: LeaderboardRow[] = [];
    let setting = '';

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Closed-book\s*$/i.test(line)) {
        setting = 'closed-book';
        continue;
      }
      if (/^\s*Vanilla RAG\s*$/i.test(line)) {
        setting = 'vanilla-rag';
        continue;
      }
      if (/^\s*Oracle RAG\s*$/i.test(line)) {
        setting = 'oracle-rag';
        continue;
      }
      if (!setting || setting === 'oracle-rag') continue;
      const m = line.match(
        /^\s*(Qwen-2-1\.5B-32K|Qwen-2-7B-32K|Mistral-2-7B-32K|Phi-3-7B-128K|LLaMA-3-instruct-8B|GPT-4-turbo)\s+((?:0\.\d{2}\s+){9}0\.\d{2})\s*$/,
      );
      if (!m) continue;
      const rawName = m[1];
      const nums = m[2].trim().split(/\s+/).map(Number);
      // ICR2 columns are indices 4..8: NQ, HotpotQA, FEVER, WoW, Avg
      if (setting === 'closed-book') {
        closedBook.set(rawName, round(nums[8] * 100, 1));
        continue;
      }
      const model =
        rawName === 'Mistral-2-7B-32K'
          ? 'Mistral-7B-Instruct (version unspecified)'
          : rawName === 'Qwen-2-1.5B-32K' || rawName === 'Qwen-2-7B-32K'
            ? `${rawName} (variant unspecified)`
            : guardSnapshot(rawName);
      const metrics: Record<string, number> = {
        nq: round(nums[4] * 100, 1),
        hotpotqa: round(nums[5] * 100, 1),
        fever: round(nums[6] * 100, 1),
        wow: round(nums[7] * 100, 1),
      };
      const cb = closedBook.get(rawName);
      if (cb !== undefined) metrics.closed_book = cb;
      rows.push({
        model,
        score: round(nums[8] * 100, 1),
        metrics,
      });
    }

    if (rows.length !== 6) {
      throw new Error(`icr2: expected 6 Vanilla RAG rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
