import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.450.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.05793';

function f1(p: number, r: number): number {
  return p + r > 0 ? round((2 * p * r) / (p + r), 2) : 0;
}

export default {
  benchmark: 'refnli',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from RefNLI (NAACL 2025 Findings, 2025.findings-naacl.450, Table 3), licensed under CC BY 4.0.',
  parts: {
    contradiction_f1: { name: 'Contradiction F1', group: 'Class F1', unit: '%', better: 'higher' },
    neutral_f1: { name: 'Neutral F1', group: 'Class F1', unit: '%', better: 'higher' },
    entailment_f1: { name: 'Entailment F1', group: 'Class F1', unit: '%', better: 'higher' },
    macro_f1: { name: 'Macro F1', group: 'Summary', unit: '%', better: 'higher' },
  },
  stats: {
    contradiction_recall: { name: 'Contradiction Recall', unit: '%', better: 'higher' },
    neutral_recall: { name: 'Neutral Recall', unit: '%', better: 'higher' },
    entailment_recall: { name: 'Entailment Recall', unit: '%', better: 'higher' },
    macro_auroc: { name: 'Macro AUROC', unit: '%', better: 'higher' },
  },
  headline:
    'Overall 3-way inference classification accuracy (%) on the 1,008 determinate RefNLI examples (66 Contradiction, 905 Neutral, 37 Entailment), computed exactly as the class-count-weighted mean of per-label recalls from Table 3 (NAACL 2025 Findings), with per-class and macro F1 in parts. Higher is better. The 11 fine-tuned T5-Large NLI mixtures stay separated from base T5-Large.',
  aliases: {
    'Gemini 1.0 Ultra': 'gemini-1-0-ultra',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Training Data\s+Contradiction \(66\)/i, /Table 3:/i, 3500);
    const rowRe =
      /^\s*([A-Za-z0-9.() -]+?)\s{2,}(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+|-)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+|-)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+|-)\s*$/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = m[1].replace(/\s+/g, ' ').trim();
      const model = /^Gemini1\.0\s*-\s*Ultra$/i.test(rawName)
        ? 'Gemini 1.0 Ultra'
        : guardSnapshot(`T5-Large (${rawName})`);
      const cP = Number(m[2]);
      const cR = Number(m[3]);
      const cAuc = m[4] === '-' ? undefined : Number(m[4]);
      const nP = Number(m[5]);
      const nR = Number(m[6]);
      const nAuc = m[7] === '-' ? undefined : Number(m[7]);
      const eP = Number(m[8]);
      const eR = Number(m[9]);
      const eAuc = m[10] === '-' ? undefined : Number(m[10]);

      const acc = round((66 * cR + 905 * nR + 37 * eR) / 1008, 2);
      const cF1 = f1(cP, cR);
      const nF1 = f1(nP, nR);
      const eF1 = f1(eP, eR);
      const metrics: Record<string, number> = {
        contradiction_f1: cF1,
        neutral_f1: nF1,
        entailment_f1: eF1,
        macro_f1: round((cF1 + nF1 + eF1) / 3, 2),
        contradiction_recall: cR,
        neutral_recall: nR,
        entailment_recall: eR,
      };
      if (cAuc !== undefined && nAuc !== undefined && eAuc !== undefined) {
        metrics.macro_auroc = round((cAuc + nAuc + eAuc) / 3, 2);
      }
      rows.push({ model, score: acc, metrics });
    }
    if (rows.length !== 12) throw new Error(`refnli: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
