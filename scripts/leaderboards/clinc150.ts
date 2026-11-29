// CLINC150 evaluates intent classification across 150 in-scope intents in 10 domains plus
// out-of-scope query detection (23.7K utterances). Table 2 of the EMNLP 2019 paper reports
// In-Scope Accuracy and Out-of-Scope Recall across Full, Small, Imbalanced and OOS+ splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/D19-1131.pdf';

const board: Leaderboard = {
  benchmark: 'clinc150',
  static: 'paper',
  url: 'https://aclanthology.org/D19-1131/',
  feed,
  terms: 'The ACL Anthology publishes the EMNLP 2019 paper at https://aclanthology.org/D19-1131/.',
  parts: {
    smallAcc: { name: 'Small in-scope accuracy', unit: '%' },
    imbalAcc: { name: 'Imbalanced in-scope accuracy', unit: '%' },
    oosPlusAcc: { name: 'OOS+ in-scope accuracy', unit: '%' },
  },
  stats: {
    oosRecallFull: { name: 'Out-of-scope recall (Full)', unit: '%', better: 'higher' },
    oosRecallSmall: { name: 'Out-of-scope recall (Small)', unit: '%', better: 'higher' },
    oosRecallImbal: { name: 'Out-of-scope recall (Imbalanced)', unit: '%', better: 'higher' },
    oosRecallPlus: { name: 'Out-of-scope recall (OOS+)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 2: Benchmark classifier results'));
    if (!page) throw new Error('Missing CLINC150 Table 2');
    const block = page.split('Table 2:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const cleaned = line.replace(/\boos-(?:train|threshold)\b/g, '').trim();
      const m = cleaned.match(/^(FastText|SVM|CNN|DialogFlow|Rasa|MLP|BERT)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|—)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|—)$/);
      if (!m) continue;
      const isThreshold = m[5] === '—';
      const metrics: Record<string, number> = {
        smallAcc: Number(m[3]),
        imbalAcc: Number(m[4]),
        oosRecallFull: Number(m[6]),
        oosRecallSmall: Number(m[7]),
        oosRecallImbal: Number(m[8]),
      };
      if (m[5] !== '—') metrics.oosPlusAcc = Number(m[5]);
      if (m[9] !== '—') metrics.oosRecallPlus = Number(m[9]);
      rows.push({
        model: m[1],
        setting: isThreshold ? 'oos-threshold' : 'oos-train',
        score: Number(m[2]),
        metrics,
      });
    }
    return checked(rows, 14);
  },
};

export default board;
