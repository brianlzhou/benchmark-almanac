import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.findings-emnlp.1010.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.findings-emnlp.1010/';

function mapRow(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^(?:Bayes|LR|XGBoost|GRU)$/i.test(s)) return { model: `${s} +DiQAD-FT` };
  if (/^(?:Transformer|BERT|MENGZI|ERNIE)$/i.test(s)) return { model: `${s} +DiQAD-FT` };
  if (/^ChatGLM-6B$/i.test(s)) return { model: 'ChatGLM-6B', setting: 'Zero-shot' };
  if (/^ChatGPT$/i.test(s)) return { model: 'gpt-3.5-turbo-0301', setting: 'Zero-shot' };
  if (/^ChatGPT \+ CoT$/i.test(s)) return { model: 'gpt-3.5-turbo-0301', setting: 'Zero-shot CoT' };
  return { model: s };
}

export default {
  benchmark: 'diqad',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DiQAD (Findings of EMNLP 2023, Table 3), licensed under CC BY 4.0.',
  stats: {
    pearson: { name: 'Pearson Correlation', unit: 'score', better: 'higher' },
    kappa: { name: "Cohen's Kappa", unit: 'score', better: 'higher' },
    acc: { name: 'Accuracy', unit: '%', better: 'higher' },
    uar: { name: 'Unweighted Average Recall (UAR)', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'Macro F1', unit: '%', better: 'higher' },
  },
  headline:
    'Spearman rank correlation (scaled 0 to 100) between predicted dialogue quality and human ratings in Table 3 of the DiQAD paper (Findings of EMNLP 2023), with Pearson correlation, Kappa, accuracy, UAR, precision, recall, and F1 in stats. ChatGPT uses gpt-3.5-turbo-0301 per Section 5.1, while supervised classifiers trained on DiQAD are kept separate with a +DiQAD-FT suffix. Higher is better.',
  aliases: {
    'ChatGLM-6B': 'chatglm-6b',
    'gpt-3.5-turbo-0301': 'gpt-3-5-turbo-mar-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Acc\s+UAR\s+Kappa\s+Spearman\s+Pearson\s+Precision\s+Recall\s+F1/i,
      /Table 3:\s*Comparison of benchmark models on DiQAD/i,
      3000,
    );
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    if (parsed.length !== 11) throw new Error(`diqad: expected 11 rows in Table 3, got ${parsed.length}`);

    return parsed.map((r) => {
      const [acc, uar, kappa, spearman, pearson, precision, recall, f1] = r.nums;
      const mapped = mapRow(r.label);
      const row: LeaderboardRow = {
        model: mapped.model,
        score: spearman,
        metrics: { pearson, kappa, acc, uar, precision, recall, f1 },
      };
      if (mapped.setting) row.setting = mapped.setting;
      return row;
    });
  },
} satisfies Leaderboard;
