import { parsePdfRows, pdfText } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.972.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.01630';

function normalizeHarness(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^SP$/i.test(s)) return 'Standard Prompting';
  if (/^Memochat \+ CoT$/i.test(s)) return 'MemoChat + CoT';
  return s;
}

export default {
  benchmark: 'tremu-temporal-dialogue',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from TReMu Temporal Dialogue Benchmark (ACL 2025 Findings, 2025.findings-acl.972, Tables 5 to 7), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    ta: { name: 'Temporal Anchoring (TA)', group: 'Question Type', unit: '%', better: 'higher' },
    tp: { name: 'Temporal Precedence (TP)', group: 'Question Type', unit: '%', better: 'higher' },
    ti: { name: 'Temporal Interval (TI)', group: 'Question Type', unit: '%', better: 'higher' },
  },
  stats: {
    unans_precision: { name: 'Unanswerable Precision', unit: '%', better: 'higher' },
    unans_recall: { name: 'Unanswerable Recall', unit: '%', better: 'higher' },
    unans_f1: { name: 'Unanswerable F1', unit: '%', better: 'higher' },
  },
  headline:
    'Overall temporal multiple-choice QA accuracy (%) across Temporal Anchoring (TA), Temporal Precedence (TP), and Temporal Interval (TI) questions from Tables 5, 6, and 7 of the TReMu paper (ACL 2025 Findings), with unanswerable-question precision, recall, and F1 in stats. Higher is better. Exact API snapshots follow Section 4.1 footnotes 1 to 3 (gpt-4o-2024-05-13, gpt-4o-mini-2024-07-18, gpt-3.5-turbo-0125), with Standard Prompting and CoT recorded as standalone settings and MemoChat, Timeline + CoT, and TReMu recorded as system harnesses.',
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const tables: { model: string; captionRe: RegExp }[] = [
      { model: 'gpt-4o-2024-05-13', captionRe: /Table 5:\s*Experimental results of various methods based on GPT-4o\./i },
      { model: 'gpt-4o-mini-2024-07-18', captionRe: /Table 6:\s*Experimental results of various methods based on GPT-4o-mini\./i },
      { model: 'gpt-3.5-turbo-0125', captionRe: /Table 7:\s*Experimental results of various methods based on GPT-3\.5-Turbo\./i },
    ];
    const rows: LeaderboardRow[] = [];
    for (const tb of tables) {
      const m = text.match(tb.captionRe);
      if (!m || m.index === undefined) throw new Error(`tremu-temporal-dialogue: missing caption for ${tb.model}`);
      const window = text.slice(Math.max(0, m.index - 1500), m.index);
      const start = window.lastIndexOf('Methods');
      if (start < 0) throw new Error(`tremu-temporal-dialogue: missing header for ${tb.model}`);
      const sec = window.slice(start);
      for (const r of parsePdfRows(sec, { minNums: 7, maxNums: 7 })) {
        const [ta, tp, ti, overall, unansPrec, unansRec, unansF1] = r.nums;
        const method = normalizeHarness(r.label);
        const isPrompt = method === 'Standard Prompting' || method === 'CoT';
        rows.push({
          model: tb.model,
          ...(isPrompt ? { setting: method } : { harness: method }),
          score: overall,
          metrics: {
            ta,
            tp,
            ti,
            unans_precision: unansPrec,
            unans_recall: unansRec,
            unans_f1: unansF1,
          },
        });
      }
    }
    if (rows.length !== 18) throw new Error(`tremu-temporal-dialogue: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
