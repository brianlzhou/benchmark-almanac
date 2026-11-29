// VitaminC evaluates fact verification sensitivity to subtle factual revisions using contrastive
// Wikipedia evidence pairs (488K claim-evidence pairs). Table 4 of the NAACL 2021 paper reports
// test accuracy on VitaminC Real (headline), VitaminC Synthetic and seven transfer benchmarks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.naacl-main.52.pdf';

const board: Leaderboard = {
  benchmark: 'vitaminc',
  static: 'paper',
  url: 'https://aclanthology.org/2021.naacl-main.52/',
  feed,
  terms: 'The ACL Anthology publishes the NAACL 2021 paper at https://aclanthology.org/2021.naacl-main.52/.',
  parts: {
    vitcSyn: { name: 'VitaminC synthetic', unit: '%' },
  },
  stats: {
    fever: { name: 'FEVER', unit: '%', better: 'higher' },
    mnli: { name: 'MNLI', unit: '%', better: 'higher' },
    adversarial: { name: 'FEVER adversarial', unit: '%', better: 'higher' },
    symmetric: { name: 'FEVER symmetric', unit: '%', better: 'higher' },
    triggers: { name: 'FEVER triggers', unit: '%', better: 'higher' },
    anli: { name: 'ANLI', unit: '%', better: 'higher' },
    contrast: { name: 'Contrast sensitivity', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 4: Test accuracy of fact verification'));
    if (!page) throw new Error('Missing VitaminC Table 4');
    const block = page.split('Table 4:')[0];
    const rows: LeaderboardRow[] = [];
    let current = 'ALBERT-base';
    for (const line of block.split('\n')) {
      if (line.includes('xlarge')) current = 'ALBERT-xlarge';
      const cleaned = line.replace(/ALBERT-?/g, '').replace(/\b(base|xlarge)\b/g, '').trim();
      const m = cleaned.match(/^(FEVER \+ MNLI|VitC \+ MNLI|VitC \+ FEVER|FEVER|MNLI|VitC)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      rows.push({
        model: current,
        setting: `Trained on ${m[1]}`,
        score: Number(m[2]),
        metrics: {
          vitcSyn: Number(m[3]),
          fever: Number(m[4]),
          mnli: Number(m[5]),
          adversarial: Number(m[6]),
          symmetric: Number(m[7]),
          triggers: Number(m[8]),
          anli: Number(m[9]),
          contrast: Number(m[10]),
        },
      });
    }
    // First 6 rows are ALBERT-base, next 6 are ALBERT-xlarge (pdf layout places label mid-group).
    rows.forEach((r, i) => {
      r.model = i < 6 ? 'ALBERT-base' : 'ALBERT-xlarge';
    });
    return checked(rows, 12);
  },
};

export default board;
