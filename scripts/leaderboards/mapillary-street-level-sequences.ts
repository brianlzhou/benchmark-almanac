// Mapillary Street-level Sequences (MSLS) benchmarks lifelong visual place recognition across 30 cities.
// Table 3 reports test-set Recall@5 on six challenge conditions and overall Recall@1, Recall@5, and Recall@10
// across im2im, seq2seq, seq2im, and im2seq query-database modes. Paper fractions (0 to 1) are converted to
// percentages (0 to 100), with overall Recall@5 as the headline metric as stated in Section 4.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content_CVPR_2020/papers/Warburg_Mapillary_Street-Level_Sequences_A_Dataset_for_Lifelong_Place_Recognition_CVPR_2020_paper.pdf';

const pct = (s: string) => Number((Number(s) * 100).toFixed(1));

const board: Leaderboard = {
  benchmark: 'mapillary-street-level-sequences',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content_CVPR_2020/html/Warburg_Mapillary_Street-Level_Sequences_A_Dataset_for_Lifelong_Place_Recognition_CVPR_2020_paper.html',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2020.',
  headline: 'The headline is overall test Recall@5 (%), the primary evaluation metric in Table 3, scaled from 0 to 1 fractions.',
  parts: {
    suWi: { name: 'Summer/Winter', unit: '%' },
    wiSu: { name: 'Winter/Summer', unit: '%' },
    daNi: { name: 'Day/Night', unit: '%' },
    niDa: { name: 'Night/Day', unit: '%' },
    olNe: { name: 'Old/New', unit: '%' },
    neOl: { name: 'New/Old', unit: '%' },
  },
  stats: {
    r1: { name: 'Recall@1', unit: '%', better: 'higher' },
    r10: { name: 'Recall@10', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Evaluation of different im2im')[0]?.split('\f').at(-1);
    if (!section?.includes('All (@1/5/10)') || !section.includes('NetVLAD')) {
      throw new Error('Missing Mapillary SLS Table 3');
    }
    const modeNames: Record<number, string> = {};
    const lines = section.split('\n');
    const dataIdx: number[] = [];
    const rowRe = /^\s*(?:(im2im|seq2seq|seq2im|im2seq)\s+)?(Amos|Hybrid|NetVLAD(?:\s*\+\s*[A-Z]+)?|GeM(?:\s*\+\s*[A-Z]+)?)\s+(SPED|Pitts250k|SfM-120k|MSLS)\s+(CaffeNet|VGG16)\s+\d+x\d+\s+\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)\/(\d+\.\d+)\s*$/;
    // Table 3 has 5 im2im rows, 9 seq2seq rows, 6 seq2im rows, 3 im2seq rows in exact vertical order
    const modes = [
      ...Array(5).fill('im2im'),
      ...Array(9).fill('seq2seq'),
      ...Array(6).fill('seq2im'),
      ...Array(3).fill('im2seq'),
    ];
    const rows: LeaderboardRow[] = [];
    for (const line of lines) {
      const m = line.match(rowRe);
      if (!m) continue;
      const idx = rows.length;
      if (idx >= modes.length) throw new Error('Unexpected extra row in Mapillary SLS Table 3');
      const mode = modes[idx];
      const model = m[2].replace(/\s+/g, ' ').trim();
      const trainSet = m[3];
      const [suWi, wiSu, daNi, niDa, olNe, neOl, r1, score, r10] = m.slice(5).map(pct);
      rows.push({
        model,
        setting: `${mode}, trained on ${trainSet}`,
        score,
        metrics: { suWi, wiSu, daNi, niDa, olNe, neOl, r1, r10 },
      });
    }
    return checked(rows, 23);
  },
};

export default board;
