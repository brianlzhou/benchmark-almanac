// LEDGAR evaluates multi-label legal contract provision classification over 846,274 provisions
// from SEC filings covering 12,608 labels. Table 4 of the LREC 2020 paper reports Macro and Micro
// Precision, Recall and F1 (converted to %) across the proto, freq100 and leaves subcorpora.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.lrec-1.155.pdf';

const pct = (s: string) => Number((Number(s) * 100).toFixed(1));

const board: Leaderboard = {
  benchmark: 'ledgar',
  static: 'paper',
  url: 'https://aclanthology.org/2020.lrec-1.155/',
  feed,
  terms: 'The ACL Anthology publishes the LREC 2020 paper at https://aclanthology.org/2020.lrec-1.155/.',
  notModels: /^Label name$/i,
  stats: {
    macroRec: { name: 'Macro recall', unit: '%', better: 'higher' },
    macroPrec: { name: 'Macro precision', unit: '%', better: 'higher' },
    microF1: { name: 'Micro F1', unit: '%', better: 'higher' },
    microRec: { name: 'Micro recall', unit: '%', better: 'higher' },
    microPrec: { name: 'Micro precision', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 4 shows the results') && p.includes('freq100'));
    if (!page) throw new Error('Missing LEDGAR Table 4');
    const block = page.split('Table 4 shows the results')[1]?.split('NDA provisions')[0];
    if (!block) throw new Error('Missing LEDGAR Table 4 slice');
    const rows: LeaderboardRow[] = [];
    let setting = '';
    for (const line of block.split('\n')) {
      const trimmed = line.trim();
      if (/^proto\b/.test(trimmed)) {
        setting = 'proto';
        continue;
      }
      if (/^freq100\b/.test(trimmed)) {
        setting = 'freq100';
        continue;
      }
      if (/^leaves\b/.test(trimmed)) {
        setting = 'leaves';
        continue;
      }
      if (!setting) continue;
      const m = trimmed.match(/^(Label name|LogReg|Bo[wW]\+MLP\+Attn|Bo[wW]\+MLP|DistilBERT)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)/);
      if (!m) continue;
      rows.push({
        model: m[1].replace(/^Bow\+/i, 'BoW+'),
        setting,
        score: pct(m[4]),
        metrics: {
          macroRec: pct(m[2]),
          macroPrec: pct(m[3]),
          microRec: pct(m[5]),
          microPrec: pct(m[6]),
          microF1: pct(m[7]),
        },
      });
    }
    return checked(rows, 15);
  },
};

export default board;
