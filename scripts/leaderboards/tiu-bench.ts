import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.1318.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.1318/';

const SFT_UNDER_40B = new Set([
  'Qwen2.5-VL-3B',
  'Qwen2.5-VL-7B',
  'Qwen2.5-VL-32B',
  'LLaVA-Next-8B',
  'LLaVA-OV-7B',
  'InternVL2.5-8B',
  'InternVL2.5-26B',
  'Dolphin-322M',
  'Pixtral-12B',
]);

export default {
  benchmark: 'tiu-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  harnesses: 'system',
  terms: 'Static paper results from TIU-Bench (ACL Anthology 2025.findings-emnlp.1318, Table 1), licensed under CC BY 4.0.',
  parts: {
    ocr_complete: { name: 'OCR Complete', group: 'Global-Eval', unit: '%', better: 'higher' },
    para_f1: { name: 'Paragraph F1', group: 'Local-Eval', unit: '%', better: 'higher' },
    qa_f1: { name: 'QA F1', group: 'QA-Eval', unit: '%', better: 'higher' },
  },
  stats: {
    para_recall: { name: 'Paragraph Recall', unit: '%', better: 'higher' },
    para_precision: { name: 'Paragraph Precision', unit: '%', better: 'higher' },
    avg_edit_distance: { name: 'Average Edit Distance', unit: 'score', better: 'lower' },
    qa_recall: { name: 'QA Recall', unit: '%', better: 'higher' },
    qa_precision: { name: 'QA Precision', unit: '%', better: 'higher' },
  },
  headline:
    'Mean of Global OCR-Complete, Local Paragraph F1, and QA F1 (harmonic mean of QA Recall and QA Precision) in percentages from Table 1 of the TIU-Bench paper (ACL Anthology 2025.findings-emnlp.1318). Per Section 6.1, open-source models under 40B are supervised fine-tuned on TIU-Bench and kept separate from catalog checkpoints. Qwen2.5-VL-72B-Instruct and undated GPT-4o and GPT-4o-mini (guarded) are evaluated few-shot.',
  aliases: {
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Global-Eval\s+Local-Eval\s+QA-Eval/i,
      /Table 1:\s*Evaluation of existing methods on Full Image Parsing/i,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawLabel = cleanCell(m[1]).replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '').trim();
      if (/^(?:Method|Open-source|Closed-source|LMM with)/i.test(rawLabel)) continue;
      const [ocr, pRec, pPrec, pF1, editDist, qRec, qPrec] = m.slice(2, 9).map(Number);
      const qF1 = qRec + qPrec > 0 ? round((2 * qRec * qPrec) / (qRec + qPrec), 2) : 0;
      const score = round((ocr + pF1 + qF1) / 3, 2);

      const isT2 = /\+T2TIU$/i.test(rawLabel);
      const baseName = rawLabel.replace(/\+T2TIU$/i, '').trim();
      let model: string;
      let setting: string;
      if (SFT_UNDER_40B.has(baseName)) {
        model = `${baseName} (TIU-Bench SFT)`;
        setting = 'TIU-Bench SFT';
      } else if (/^Qwen2\.5-VL-72B$/i.test(baseName)) {
        model = 'Qwen2.5-VL-72B-Instruct';
        setting = 'few-shot';
      } else {
        model = guardSnapshot(baseName);
        setting = 'few-shot';
      }
      rows.push({
        model,
        setting,
        ...(isT2 ? { harness: 'T2TIU' } : {}),
        score,
        metrics: {
          ocr_complete: ocr,
          para_f1: pF1,
          qa_f1: qF1,
          para_recall: pRec,
          para_precision: pPrec,
          avg_edit_distance: editDist,
          qa_recall: qRec,
          qa_precision: qPrec,
        },
      });
    }
    if (rows.length !== 18) throw new Error(`tiu-bench: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
