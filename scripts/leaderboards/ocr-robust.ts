import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const board: Leaderboard = {
  benchmark: 'ocr-robust',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.226/',
  feed: 'https://aclanthology.org/2026.emnlp-main.226.pdf',
  terms: 'Table 3 from the OCR-Robust paper at EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean Corruption Robustness Index (CRI, scaled 0 to 100%) across OCR1.0 (482 samples) and OCR2.0 (330 samples) from Table 3.',
  parts: {
    ocr1Cri: { name: 'OCR1.0 CRI', group: 'Suite' },
    ocr2Cri: { name: 'OCR2.0 CRI', group: 'Suite' },
  },
  stats: {
    ocr1Clean: { name: 'OCR1.0 Clean Accuracy', unit: '%', better: 'higher' },
    ocr2Clean: { name: 'OCR2.0 Clean Accuracy', unit: '%', better: 'higher' },
    ocr1Rcr: { name: 'OCR1.0 Relative Retention (RCR)', unit: '%', better: 'higher' },
    ocr2Rcr: { name: 'OCR2.0 Relative Retention (RCR)', unit: '%', better: 'higher' },
    ocr1Wcr: { name: 'OCR1.0 Worst-Case Retention (WCR)', unit: '%', better: 'higher' },
    ocr2Wcr: { name: 'OCR2.0 Worst-Case Retention (WCR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /OCR1\.0\s+OCR2\.0[\s\S]*?Model\s+Clean\s+RCR/, /Table\s+3:\s*Robustness evaluation/, 5000);
    const rows = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    const out: LeaderboardRow[] = [];
    for (const r of rows) {
      const [clean1, rcr1, wcr1, cri1, clean2, rcr2, wcr2, cri2] = r.nums;
      const metrics: Record<string, number> = {
        ocr1Cri: round(cri1 * 100, 1),
        ocr2Cri: round(cri2 * 100, 1),
        ocr1Clean: clean1,
        ocr2Clean: clean2,
        ocr1Rcr: round(rcr1 * 100, 1),
        ocr2Rcr: round(rcr2 * 100, 1),
        ocr1Wcr: round(wcr1 * 100, 1),
        ocr2Wcr: round(wcr2 * 100, 1),
      };
      const score = round(((cri1 + cri2) / 2) * 100, 2);

      if (r.label.startsWith('PaddleOCR-VL-1.5 + ')) {
        const rhs = r.label.replace(/^PaddleOCR-VL-1\.5 \+ /, '').trim();
        const llm = rhs === 'Gemini-3-Flash-T' ? 'Gemini-3-Flash-Thinking' : guardSnapshot(rhs);
        out.push({
          model: `PaddleOCR-VL-1.5 + ${llm}`,
          models: ['PaddleOCR-VL-1.5', llm],
          score,
          metrics,
        });
        continue;
      }

      const model = r.label === 'Llama-4-Scout-17B' ? 'Llama-4-Scout-17B-16E-Instruct' : guardSnapshot(r.label);
      out.push({ model, score, metrics });
    }
    if (out.length !== 18) throw new Error(`ocr-robust: expected 18 rows, got ${out.length}`);
    return out;
  },
};

export default board;
