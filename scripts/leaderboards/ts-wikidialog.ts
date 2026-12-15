import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.979.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2403.05814';

export default {
  benchmark: 'ts-wikidialog',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TS-WikiDialog (EMNLP 2024, Table 3), licensed under CC BY 4.0.',
  stats: {
    accuracy: { name: 'Turn Accuracy', unit: 'score', better: 'higher' },
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
    em: { name: 'Dialogue Exact Match', unit: 'score', better: 'higher' },
  },
  headline:
    'Topic shift detection F1 score (0 to 1 scale) on TS-WikiDialog from Table 3 of the EMNLP 2024 paper, covering zero-shot and few-shot LLM baselines (gpt-3.5-turbo-0613 and gpt-4-0613 per Appendix B) alongside MP2D fine-tuned T5-base and FLAN-T5-base models. Higher is better.',
  aliases: {
    'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'gpt-4-0613': 'gpt-4-jun-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Zero-shot \(w\/o In-Context Learning\)/i,
      /Table 3:\s*The results of Topic Shift Detection Task/i,
      3000,
    );
    // Table 3 occupies the left half of the page; Table 4 is printed side-by-side on the right.
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5, maxLineWidth: 74 });
    if (parsed.length !== 8) throw new Error(`ts-wikidialog: expected 8 rows in Table 3, got ${parsed.length}`);

    const specs: { model: string; setting?: string }[] = [
      { model: 'gpt-3.5-turbo-0613', setting: 'Zero-shot' },
      { model: 'gpt-4-0613', setting: 'Zero-shot' },
      { model: 'gpt-3.5-turbo-0613', setting: 'Few-shot' },
      { model: 'gpt-4-0613', setting: 'Few-shot' },
      { model: 'T5-base +MP2D-Random' },
      { model: 'FLAN-T5-base +MP2D-Random' },
      { model: 'T5-base +MP2D-KG' },
      { model: 'FLAN-T5-base +MP2D-KG' },
    ];

    return parsed.map((r, i) => {
      const [accuracy, f1, precision, recall, em] = r.nums;
      const spec = specs[i];
      const row: LeaderboardRow = {
        model: spec.model,
        score: f1,
        metrics: { accuracy, precision, recall, em },
      };
      if (spec.setting) row.setting = spec.setting;
      return row;
    });
  },
} satisfies Leaderboard;
