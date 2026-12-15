// PolEmo 2.0 evaluates Polish multi-domain consumer review sentiment classification across hotels, medicine, products, and school.
// Reads Table 8 (MDT-A whole-benchmark text-level F1 headline and per-domain parts) and Table 9 (MDS-A sentence-level F1)
// from the CoNLL 2019 ACL Anthology paper PDF.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/K19-1092.pdf';

const CLASSIFIERS: Record<string, string> = {
  '1': 'Logistic regression (fastText)',
  '2': 'BiLSTM',
  '3': 'BiLSTMd',
  '4': 'BERT-Base Multilingual',
};

const board: Leaderboard = {
  benchmark: 'polemo-2-0',
  static: 'paper',
  url: 'https://aclanthology.org/K19-1092/',
  feed: FEED,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/K19-1092/.',
  parts: {
    hotels: { name: 'Hotels (MDT-H)', unit: '%' },
    medicine: { name: 'Medicine (MDT-M)', unit: '%' },
    products: { name: 'Products (MDT-P)', unit: '%' },
    school: { name: 'School (MDT-S)', unit: '%' },
  },
  stats: {
    microAuc: { name: 'Micro AUC (MDT-A)', unit: '%', better: 'higher' },
    macroAuc: { name: 'Macro AUC (MDT-A)', unit: '%', better: 'higher' },
    sentenceF1: { name: 'Sentence-level F1 (MDS-A)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper
      .split('Table 8: F1-scores for text-oriented evaluation')[0]
      ?.split('T       C    SP     AMB')
      .at(-1);
    if (!block?.includes('MDT-A') || !block.includes('MDT-S')) {
      throw new Error('PolEmo 2.0 Table 8/9 missing');
    }
    const rowRe =
      /^\s*(\d)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    const data: Record<string, Record<string, { f1: number; micro: number; macro: number; sentF1: number }>> = {};
    const lines = block.split(/\r?\n/);
    // Each evaluation section has classifier 1 on the line BEFORE the section label (e.g. MDT-A), and 2, 3, 4 after.
    let pendingOne: { f1: number; micro: number; macro: number; sentF1: number } | null = null;
    let currentSection = '';
    for (const line of lines) {
      const secMatch = line.match(/^\s*((?:SDT|DOT|MDT)-[AHMPS])\b/);
      if (secMatch) {
        currentSection = secMatch[1];
        if (pendingOne) {
          (data[currentSection] ??= {})['1'] = pendingOne;
          pendingOne = null;
        }
        continue;
      }
      const m = line.match(rowRe);
      if (!m) continue;
      const cls = m[1];
      const rec = {
        f1: Number(m[6]),
        micro: Number(m[7]),
        macro: Number(m[8]),
        sentF1: Number(m[14]),
      };
      if (cls === '1') {
        pendingOne = rec;
      } else if (currentSection) {
        (data[currentSection] ??= {})[cls] = rec;
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [cls, model] of Object.entries(CLASSIFIERS)) {
      const all = data['MDT-A']?.[cls];
      if (!all) continue;
      const metrics: Record<string, number> = {
        microAuc: all.micro,
        macroAuc: all.macro,
        sentenceF1: all.sentF1,
      };
      if (data['MDT-H']?.[cls]) metrics.hotels = data['MDT-H'][cls].f1;
      if (data['MDT-M']?.[cls]) metrics.medicine = data['MDT-M'][cls].f1;
      if (data['MDT-P']?.[cls]) metrics.products = data['MDT-P'][cls].f1;
      if (data['MDT-S']?.[cls]) metrics.school = data['MDT-S'][cls].f1;
      rows.push({
        model,
        score: all.f1,
        setting: 'multi-domain text (MDT-A)',
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
