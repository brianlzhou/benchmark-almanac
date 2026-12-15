import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.703.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.09072';

function mapModel(raw: string): string {
  const compact = raw.replace(/\s+/g, '');
  if (/^GPT-3\.5-TURBO$/i.test(compact)) return 'gpt-3.5-turbo-0613';
  if (/^GPT-4$/i.test(compact)) return 'gpt-4-0613';
  if (/^LLAMA-(7|13|70)B$/i.test(compact)) return `Llama-2-${compact.match(/(7|13|70)B/i)![1]}B`;
  if (/^CODELLAMA-(7|13|34)B$/i.test(compact)) return `CodeLlama-${compact.match(/(7|13|34)B/i)![1]}B-Base`;
  if (/^WIZARDCODER-(7|13|34)B$/i.test(compact)) return `WizardCoder-${compact.match(/(7|13|34)B/i)![1]}B`;
  if (/^WIZARDMATH-(7|13|70)B$/i.test(compact)) return `WizardMath-${compact.match(/(7|13|70)B/i)![1]}B`;
  return raw.trim();
}

export default {
  benchmark: 'cotempqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CoTempQA (ACL 2024, Table 4 OBQA setting), licensed under CC BY 4.0.',
  parts: {
    equalAvg: { name: 'Equal (Avg)', group: 'Relation Type', unit: '%', better: 'higher' },
    overlapAvg: { name: 'Overlap (Avg)', group: 'Relation Type', unit: '%', better: 'higher' },
    duringAvg: { name: 'During (Avg)', group: 'Relation Type', unit: '%', better: 'higher' },
    mixAvg: { name: 'Mix (Avg)', group: 'Relation Type', unit: '%', better: 'higher' },
    equalAcc: { name: 'Equal (EM)', group: 'Exact Match', unit: '%', better: 'higher' },
    overlapAcc: { name: 'Overlap (EM)', group: 'Exact Match', unit: '%', better: 'higher' },
    duringAcc: { name: 'During (EM)', group: 'Exact Match', unit: '%', better: 'higher' },
    mixAcc: { name: 'Mix (EM)', group: 'Exact Match', unit: '%', better: 'higher' },
    equalF1: { name: 'Equal (F1)', group: 'Token F1', unit: '%', better: 'higher' },
    overlapF1: { name: 'Overlap (F1)', group: 'Token F1', unit: '%', better: 'higher' },
    duringF1: { name: 'During (F1)', group: 'Token F1', unit: '%', better: 'higher' },
    mixF1: { name: 'Mix (F1)', group: 'Token F1', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Open-Book QA (OBQA) score (%) across all four co-temporal relation categories (Equal, Overlap, During, and Mix) from Table 4 of the CoTempQA paper (ACL 2024), excluding the Human reference row. GPT-3.5-Turbo and GPT-4 use the 0613 snapshots per Section 3.2, and LLaMA-7B/13B/70B are Llama 2 foundation models. Higher is better.',
  aliases: {
    'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'gpt-4-0613': 'gpt-4-jun-2023',
    'Llama-2-7B': 'llama-2-7b',
    'Llama-2-13B': 'llama-2-13b',
    'Llama-2-70B': 'llama-2-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /The Open Book Question Answer \(OBQA\) setting/i,
      /Table 4:\s*Experimental results/i,
      4000,
    ).replace(/(\d+\.\d)\s+(\d)(?=\s)/g, '$1$2');

    const parsed = parsePdfRows(sec, {
      minNums: 13,
      maxNums: 13,
      skipRe: /^H\s*UMAN$/i,
    });
    if (parsed.length !== 14) throw new Error(`cotempqa: expected 14 OBQA rows, got ${parsed.length}`);

    return parsed.map((r) => {
      const [eqAcc, eqF1, eqAvg, ovAcc, ovF1, ovAvg, duAcc, duF1, duAvg, mxAcc, mxF1, mxAvg, overall] = r.nums;
      return {
        model: mapModel(r.label),
        score: overall,
        metrics: {
          equalAvg: eqAvg,
          overlapAvg: ovAvg,
          duringAvg: duAvg,
          mixAvg: mxAvg,
          equalAcc: eqAcc,
          overlapAcc: ovAcc,
          duringAcc: duAcc,
          mixAcc: mxAcc,
          equalF1: eqF1,
          overlapF1: ovF1,
          duringF1: duF1,
          mixF1: mxF1,
        },
      };
    });
  },
} satisfies Leaderboard;
