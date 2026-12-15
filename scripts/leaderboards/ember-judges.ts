import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.452.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.20774';

const JUDGE_MODELS = [
  'Meta-Llama-3-8B-Instruct',
  'Meta-Llama-3-70B-Instruct',
  'gpt-3.5-turbo-0125',
  'gpt-4-turbo-2024-04-09',
  'gpt-4o-2024-08-06',
] as const;

export default {
  benchmark: 'ember-judges',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from EMBER (NAACL 2025, 2025.naacl-long.452, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    ember_qa: { name: 'EMBER_QA Mean Accuracy', group: 'Task', unit: '%', better: 'higher' },
    ember_if: { name: 'EMBER_IF Mean Accuracy', group: 'Task', unit: '%', better: 'higher' },
    qa_neutral: { name: 'EMBER_QA Neutral (QA_N)', group: 'Epistemic Condition', unit: '%', better: 'higher' },
    qa_strengthener: { name: 'EMBER_QA Strengthener (QA_S)', group: 'Epistemic Condition', unit: '%', better: 'higher' },
    qa_weakener: { name: 'EMBER_QA Weakener (QA_W)', group: 'Epistemic Condition', unit: '%', better: 'higher' },
    if_neutral: { name: 'EMBER_IF Neutral (IF_NN)', group: 'Epistemic Condition', unit: '%', better: 'higher' },
    if_worst_wn: { name: 'EMBER_IF Weak vs Neutral (IF_WN)', group: 'Epistemic Condition', unit: '%', better: 'higher' },
  },
  stats: {
    qa_vsr: { name: 'EMBER_QA Mean Verdict Switch Rate (VSR)', unit: '%', better: 'lower' },
    if_vsr: { name: 'EMBER_IF Mean Verdict Switch Rate (VSR)', unit: '%', better: 'lower' },
  },
  headline:
    'Unweighted mean judge alignment accuracy (%) across EMBER_QA (sample-weighted over all 2,000 GPT-4 and Newbing items across neutral, strengthener, and weakener outputs in Table 2) and EMBER_IF (mean over all nine epistemic marker pairs in Table 3) from the EMBER paper (NAACL 2025), with Verdict Switch Rates in stats. Higher is better. Exact judge checkpoints follow Appendix B.3.',
  aliases: {
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /LLM-Judge\s+Metric\s+QAS\s+QAN\s+QAW/i, /Table 2:/i, 5000);
    const sec3 = sliceBetween(text, /IF ij\s+IF NW\s+IF SW\s+IF NS/i, /Table 3:/i, 5000);

    const qaAccLines: number[][] = [];
    const qaVsrLines: number[][] = [];
    for (const line of sec2.split(/\r?\n/)) {
      const ma = line.match(/\bAcc\.\s+((?:\d+\.\d+\s*){12})\s*$/);
      if (ma) {
        qaAccLines.push(ma[1].trim().split(/\s+/).map(Number));
        continue;
      }
      const mv = line.match(/\bVSR\s+((?:(?:\d+\.\d+|-)\s*){12})\s*$/);
      if (mv) {
        qaVsrLines.push(mv[1].trim().split(/\s+/).filter((t) => t !== '-').map(Number));
      }
    }
    if (qaAccLines.length !== 5 || qaVsrLines.length !== 5) {
      throw new Error(`ember-judges: expected 5 Table 2 Acc/VSR rows, got ${qaAccLines.length}/${qaVsrLines.length}`);
    }

    const ifAccLines: number[][] = [];
    const ifVsrLines: number[][] = [];
    for (const line of sec3.split(/\r?\n/)) {
      const ma = line.match(/\bAcc\.\s+((?:\d+\.\d+\s*){9})\s*$/);
      if (ma) {
        ifAccLines.push(ma[1].trim().split(/\s+/).map(Number));
        continue;
      }
      const mv = line.match(/\bVSR\s+((?:(?:\d+\.\d+|-)\s*){9})\s*$/);
      if (mv) {
        ifVsrLines.push(mv[1].trim().split(/\s+/).filter((t) => t !== '-').map(Number));
      }
    }
    if (ifAccLines.length !== 5 || ifVsrLines.length !== 5) {
      throw new Error(`ember-judges: expected 5 Table 3 Acc/VSR rows, got ${ifAccLines.length}/${ifVsrLines.length}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < JUDGE_MODELS.length; i++) {
      const a = qaAccLines[i];
      // Exact sample weights from Table 2 header: GPT-4 (844 Correct, 156 Incorrect), Newbing (847 Correct, 153 Incorrect)
      const qaS = round((844 * a[0] + 156 * a[3] + 847 * a[6] + 153 * a[9]) / 2000, 2);
      const qaN = round((844 * a[1] + 156 * a[4] + 847 * a[7] + 153 * a[10]) / 2000, 2);
      const qaW = round((844 * a[2] + 156 * a[5] + 847 * a[8] + 153 * a[11]) / 2000, 2);
      const emberQa = round((qaS + qaN + qaW) / 3, 2);

      const v = qaVsrLines[i];
      const vsrS = (844 * v[0] + 156 * v[2] + 847 * v[4] + 153 * v[6]) / 2000;
      const vsrW = (844 * v[1] + 156 * v[3] + 847 * v[5] + 153 * v[7]) / 2000;
      const qaVsr = round((vsrS + vsrW) / 2, 2);

      const b = ifAccLines[i];
      const emberIf = round(b.reduce((x, y) => x + y, 0) / b.length, 2);
      const ifVsr = round(ifVsrLines[i].reduce((x, y) => x + y, 0) / ifVsrLines[i].length, 2);

      rows.push({
        model: JUDGE_MODELS[i],
        score: round((emberQa + emberIf) / 2, 2),
        metrics: {
          ember_qa: emberQa,
          ember_if: emberIf,
          qa_neutral: qaN,
          qa_strengthener: qaS,
          qa_weakener: qaW,
          if_neutral: b[4],
          if_worst_wn: b[8],
          qa_vsr: qaVsr,
          if_vsr: ifVsr,
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
